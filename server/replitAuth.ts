import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler, Request, Response, NextFunction } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { addToMailchimpList } from "./services/mailchimp";
import { AI_CLUB_EMAILS } from "./aiClubList";

if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

// Export session store for WebSocket authentication
let sessionStoreInstance: any = null;

export function getSessionStore() {
  if (!sessionStoreInstance) {
    const pgStore = connectPg(session);
    sessionStoreInstance = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: 7 * 24 * 60 * 60, // 1 week in seconds (connect-pg-simple expects seconds)
      tableName: "sessions",
    });
    
    // Add session store event logging
    sessionStoreInstance.on('connect', () => {
      console.log('📦 SESSION_STORE: Connected to PostgreSQL session store');
    });
    
    sessionStoreInstance.on('disconnect', () => {
      console.log('⚠️ SESSION_STORE: Disconnected from PostgreSQL session store');
    });
    
    sessionStoreInstance.on('error', (error: Error) => {
      console.error('❌ SESSION_STORE: Error:', error.message);
    });
    
    console.log('📦 SESSION_STORE: Initialized with PostgreSQL backend');
  }
  return sessionStoreInstance;
}

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const sessionStore = getSessionStore();

  // Use REPLIT_DEPLOYMENT to detect production environment
  // REPLIT_DEPLOYMENT is set when the app is deployed (published)
  const isProduction = !!process.env.REPLIT_DEPLOYMENT;
  const isDevelopment = !isProduction;

  console.log("Session configuration:", {
    isDevelopment,
    isProduction,
    nodeEnv: process.env.NODE_ENV,
    replitDeployment: process.env.REPLIT_DEPLOYMENT,
    databaseUrl: process.env.DATABASE_URL?.includes('neon.tech') ? 'production-db' : 'dev-db'
  });

  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false, // Don't force session save for better OAuth compatibility
    saveUninitialized: false, // Don't create empty sessions for better OAuth flow
    rolling: false, // Disable rolling for OAuth state preservation
    name: 'connect.sid', // Use standard session name for compatibility
    cookie: {
      httpOnly: true, // Secure cookie for OAuth flow
      secure: isProduction, // Use secure cookies in production (HTTPS), allow HTTP in dev
      sameSite: 'lax', // Use lax for OAuth compatibility
      maxAge: sessionTtl,
      path: '/', // Ensure cookie is available site-wide
      domain: undefined, // Let browser handle domain automatically
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  const userEmail = claims["email"];
  const isAiClubMember = AI_CLUB_EMAILS.includes(userEmail.toLowerCase());

  // Use email-based identification to prevent ID conflicts
  const existingUser = await storage.getUserByEmail(userEmail);
  const isNewUser = !existingUser;

  // Create unique user ID based on email to handle multiple emails per Replit account
  const userId = existingUser ? existingUser.id : `user_${userEmail.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;

  // Check for special users
  const isSpecialUser = userEmail === "aryojj@gmail.com";
  const isAdmin = userEmail === "dorian@keplo.com" || isSpecialUser;
  
  // Clear Ads special accounts - 300 monthly credits
  const CLEAR_ADS_EMAILS = ["maxim@clearads.co", "alex@clearads.co"];
  const isClearAdsUser = CLEAR_ADS_EMAILS.includes(userEmail.toLowerCase());
  
  // Determine token allocation: Clear Ads gets 300, special/AI Club get 100, others get 1
  const tokenAllocation = isClearAdsUser ? 300 : (isSpecialUser ? 100 : (isAiClubMember ? 100 : 1));

  // All new users start active with their allocated credits
  const shouldBeActive = true;

  await storage.upsertUser({
    id: userId,
    email: userEmail,
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
    tokens: tokenAllocation,
    aiClubVerified: isSpecialUser ? true : (isClearAdsUser ? true : isAiClubMember),
    isAdmin: isAdmin,
    specialUser: isSpecialUser || isClearAdsUser,
    isActive: shouldBeActive
  });

  // Add new signups to Mailchimp list
  if (isNewUser && userEmail) {
    console.log(`New user signup detected: ${userEmail}`);

    // Add to Mailchimp list asynchronously (don't block login)
    setImmediate(async () => {
      try {
        const tags = ['Keplo User'];
        if (isAiClubMember) {
          tags.push('Conversion Club Member');
        }

        const success = await addToMailchimpList(
          userEmail,
          claims["first_name"] || undefined,
          claims["last_name"] || undefined,
          tags
        );

        if (success) {
          console.log(`Successfully added ${userEmail} to Mailchimp list`);
        } else {
          console.log(`Failed to add ${userEmail} to Mailchimp list (signup still successful)`);
        }
      } catch (error) {
        console.error(`Error adding ${userEmail} to Mailchimp:`, error);
      }
    });
  }
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);

    // Email-only auth - do NOT create users automatically
    // Users will be created only in /api/auth/user endpoint
    console.log("Auth callback - not creating user automatically");

    verified(null, user);
  };

  // Get configured domains and add production domain if not present
  const configuredDomains = process.env.REPLIT_DOMAINS?.split(",") || [];
  const productionDomain = "keploscraper.com";

  // Ensure production domain is always included
  const allDomains = [...new Set([productionDomain, ...configuredDomains])];

  console.log("Setting up authentication strategies for domains:", allDomains);

  for (const domain of allDomains) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`,
      },
      verify,
    );
    passport.use(strategy);
    console.log(`✅ Auth strategy configured for domain: ${domain}`);
  }

  passport.serializeUser((user: Express.User, cb) => {
    const u = user as any;
    console.log('🔐 SESSION_SERIALIZE: Serializing user:', u?.claims?.email || 'unknown');
    cb(null, user);
  });
  
  passport.deserializeUser((user: Express.User, cb) => {
    const u = user as any;
    console.log('🔓 SESSION_DESERIALIZE: Deserializing user:', u?.claims?.email || 'unknown');
    cb(null, user);
  });

  // Session debugging middleware - logs session state on API requests
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    // Skip logging for high-frequency endpoints
    const skipPaths = ['/api/ws', '/api/health', '/api/logs'];
    if (skipPaths.some(p => req.path.startsWith(p))) {
      return next();
    }
    
    const sessionInfo = {
      path: req.path,
      method: req.method,
      sessionID: req.sessionID?.substring(0, 8) + '...',
      hasSession: !!req.session,
      hasUser: !!req.user,
      userEmail: (req.user as any)?.claims?.email || null,
      cookiePresent: !!req.headers.cookie?.includes('connect.sid'),
      timestamp: new Date().toISOString()
    };
    
    // Only log detailed info for auth-related paths or when there's no user
    if (req.path.includes('auth') || req.path.includes('login') || req.path.includes('logout') || req.path.includes('callback')) {
      console.log('🔍 SESSION_DEBUG:', JSON.stringify(sessionInfo));
    } else if (!req.user && req.path !== '/api/login') {
      // Log when a user-requiring endpoint has no user (potential logout issue)
      console.log('⚠️ SESSION_NO_USER:', sessionInfo.path, sessionInfo.sessionID);
    }
    
    next();
  });

  app.get("/api/login", (req, res, next) => {
    console.log("Login request received");
    console.log("User-Agent:", req.headers['user-agent']);
    console.log("Session ID:", req.sessionID);
    console.log("Session exists:", !!req.session);
    console.log("Hostname:", req.hostname);
    console.log("Host header:", req.get('host'));

    // Special debugging for f.leoni@polonordadeste.com
    const userAgent = req.headers['user-agent'] || '';
    if (userAgent.includes('Chrome') || userAgent.includes('Firefox') || userAgent.includes('Safari')) {
      console.log("🔍 LEONI DEBUG: Browser login attempt detected", {
        userAgent: userAgent.substring(0, 100),
        referer: req.headers.referer,
        origin: req.headers.origin,
        cookies: req.headers.cookie ? 'Present' : 'Missing',
        sessionCookie: req.cookies?.['keplo.sid'] ? 'Present' : 'Missing'
      });
    }

    // Check for force new account parameter
    const forceNewAccount = req.query.force_new === 'true';
    const targetEmail = req.query.email as string;

    if (forceNewAccount) {
      console.log("🔄 Force new account requested - clearing session first");
      // Clear existing session if forcing new account
      req.logout((err) => {
        if (err) console.error('Logout error:', err);
        req.session.destroy((destroyErr) => {
          if (destroyErr) console.error('Session destroy error:', destroyErr);
          // Proceed with authentication after clearing session
          proceedWithAuth();
        });
      });
      return;
    }

    if (targetEmail) {
      (req.session as any).targetEmail = targetEmail;
    }

    const returnTo = req.query.returnTo as string;
    if (returnTo && returnTo.startsWith('/')) {
      (req.session as any).returnTo = returnTo;
    }

    proceedWithAuth();

    function proceedWithAuth() {
      // Enhanced domain resolution with production domain support
      const configuredDomains = process.env.REPLIT_DOMAINS?.split(",") || [];
      const productionDomain = "keploscraper.com";
      const allDomains = [...new Set([productionDomain, ...configuredDomains])];

      // Get the actual hostname from various sources
      const xForwardedHost = req.get('x-forwarded-host');
      const hostHeader = req.get('host');
      const rawHostname = req.hostname || hostHeader?.split(':')[0] || xForwardedHost;

      console.log("Domain resolution debug:", {
        rawHostname,
        xForwardedHost,
        hostHeader,
        reqHostname: req.hostname,
        allDomains,
        configuredDomains,
        replitDomains: process.env.REPLIT_DOMAINS
      });

      // Try to find matching domain - prefer current domain over production
      let targetDomain = rawHostname || productionDomain; // Start with current hostname or default to production

      // If current hostname is not in our configured domains, check if it's a Replit domain
      if (!allDomains.includes(targetDomain)) {
        // Check if we're in Replit dev environment
        if (process.env.REPLIT_CLUSTER && process.env.REPLIT_DOMAINS) {
          // Use the first Replit domain from environment
          targetDomain = process.env.REPLIT_DOMAINS.split(",")[0];
          console.log("Using Replit dev domain:", targetDomain);
        } else {
          // Fall back to production domain only if not in Replit
          targetDomain = productionDomain;
          console.log("Falling back to production domain:", targetDomain);
        }
      }

      const strategyName = `replitauth:${targetDomain}`;
      console.log("Selected authentication strategy:", strategyName);

      // Enhanced error handling for authentication
      const authenticateWithFallback = () => {
        try {
          const authOptions: any = {
            scope: ["openid", "email", "profile", "offline_access"],
          };

          // Force consent prompt if new account requested
          if (forceNewAccount) {
            authOptions.prompt = "consent select_account";
          } else {
            authOptions.prompt = "login consent";
          }

          return passport.authenticate(strategyName, authOptions);
        } catch (strategyError) {
          console.error("Strategy error:", strategyError);
          // If strategy fails, try with production domain
          const fallbackStrategy = `replitauth:${productionDomain}`;
          console.log("Falling back to strategy:", fallbackStrategy);
          return passport.authenticate(fallbackStrategy, {
            prompt: forceNewAccount ? "consent select_account" : "login consent",
            scope: ["openid", "email", "profile", "offline_access"],
          });
        }
      };

      authenticateWithFallback()(req, res, next);
    }
  });

  app.get("/api/callback", (req, res, next) => {
    console.log("=== Auth Callback Route Hit ===");
    console.log("Session ID:", req.sessionID);
    console.log("Session exists:", !!req.session);
    console.log("Query params:", req.query);

    // Check for errors from the authentication provider
    if (req.query.error) {
      console.error("❌ Authentication provider error:", req.query.error);
      console.error("Error description:", req.query.error_description);

      // Handle specific error types
      const errorType = req.query.error as string;
      let userMessage = "Authentication failed. Please try again.";

      if (errorType === 'invalid_request') {
        userMessage = "Authentication configuration error. The callback URL may not be properly configured.";
        console.error("💡 Invalid request - likely callback URL mismatch. Expected domain:", process.env.REPLIT_DOMAINS || "keploscraper.com");
      } else if (errorType === 'access_denied') {
        userMessage = "Access was denied. Please authorize the application to continue.";
      } else if (errorType === 'unauthorized_client') {
        userMessage = "This application is not authorized. Please contact support.";
      }

      return res.status(400).send(`
        <html>
          <head>
            <title>Authentication Error</title>
            <style>
              body { font-family: Arial, sans-serif; background: #0F1419; color: white; padding: 20px; margin: 0; }
              .container { max-width: 600px; margin: 50px auto; padding: 30px; background: #1a1f2e; border-radius: 8px; }
              h2 { color: #F5BE01; }
              .error-box { background: rgba(255,0,0,0.1); border: 1px solid rgba(255,0,0,0.3); padding: 15px; border-radius: 4px; margin: 20px 0; }
              .btn { display: inline-block; background: #F5BE01; color: #0F1419; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; margin-top: 20px; }
              .btn:hover { background: #d4a400; }
            </style>
          </head>
          <body>
            <div class="container">
              <h2>Authentication Error</h2>
              <div class="error-box">
                <p><strong>Error:</strong> ${req.query.error}</p>
                <p>${userMessage}</p>
                ${req.query.error_description ? `<p><small>Details: ${req.query.error_description}</small></p>` : ''}
              </div>
              <a href="/" class="btn">Return to Home</a>
            </div>
          </body>
        </html>
      `);
    }

    // Enhanced debugging for authentication callback issues
    console.log("🔍 CALLBACK DEBUG:", {
      method: req.method,
      url: req.url,
      query: req.query,
      headers: {
        host: req.get('host'),
        xForwardedHost: req.get('x-forwarded-host'),
        referer: req.headers.referer
      },
      session: {
        id: req.sessionID,
        exists: !!req.session,
        targetEmail: (req.session as any)?.targetEmail
      }
    });

    // Use enhanced domain resolution logic matching the login route
    const configuredDomains = process.env.REPLIT_DOMAINS?.split(",") || [];
    const productionDomain = "keploscraper.com";
    const allDomains = [...new Set([productionDomain, ...configuredDomains])];

    // Get the actual hostname from various sources
    const xForwardedHost = req.get('x-forwarded-host');
    const hostHeader = req.get('host');
    const rawHostname = req.hostname || hostHeader?.split(':')[0] || xForwardedHost;

    console.log("Callback domain resolution:", {
      rawHostname,
      xForwardedHost,
      hostHeader,
      allDomains,
      replitDomains: process.env.REPLIT_DOMAINS
    });

    // Match the domain resolution logic from login
    let targetDomain = rawHostname || productionDomain;

    if (!allDomains.includes(targetDomain)) {
      if (process.env.REPLIT_CLUSTER && process.env.REPLIT_DOMAINS) {
        targetDomain = process.env.REPLIT_DOMAINS.split(",")[0];
        console.log("Callback using Replit dev domain:", targetDomain);
      } else {
        targetDomain = productionDomain;
        console.log("Callback using production domain:", targetDomain);
      }
    }

    const strategyName = `replitauth:${targetDomain}`;
    console.log("Callback selected strategy:", strategyName);

    passport.authenticate(strategyName, (err: any, user: any, info: any) => {
      if (err) {
        console.error('Authentication error:', err);
        console.error('Error details:', JSON.stringify(err, null, 2));

        // Special debugging for known problematic users
        const userEmail = err?.claims?.email || 'unknown';
        if (userEmail.includes('polonordadeste') || userEmail.includes('leoni')) {
          console.log("🚨 LEONI AUTH ERROR: Specific debugging for f.leoni@polonordadeste.com", {
            error: err,
            errorMessage: err?.message,
            errorCode: err?.code,
            strategyName: strategyName,
            targetDomain: targetDomain
          });
        }

        return res.redirect("/?error=auth_error&message=" + encodeURIComponent("Authentication error occurred. Please try again."));
      }

      if (!user) {
        console.error('Authentication failed:', info);

        // Check if this relates to the problematic user
        if (info && (info.message?.includes('polonordadeste') || info.message?.includes('leoni'))) {
          console.log("🚨 LEONI AUTH FAIL: Authentication failed for f.leoni@polonordadeste.com", {
            info: info,
            strategyName: strategyName,
            targetDomain: targetDomain,
            query: req.query
          });
        }
        console.error('Info details:', JSON.stringify(info, null, 2));
        return res.redirect("/?error=auth_failed&message=" + encodeURIComponent("Authentication failed. Please verify your credentials and try again."));
      }

      console.log('User authenticated:', user.claims?.email);

      req.logIn(user, (err) => {
        if (err) {
          console.error('Login error:', err);
          console.error('Login error details:', JSON.stringify(err, null, 2));
          return res.redirect("/?error=authentication_failed&message=" + encodeURIComponent("Authentication failed. Please try again."));
        }

        // Enhanced session logging for debugging production issues
        console.log('✅ SESSION_LOGIN_SUCCESS:', {
          sessionID: req.sessionID,
          userEmail: user.claims?.email,
          hasUser: !!req.user,
          sessionCookie: req.session?.cookie ? {
            maxAge: req.session.cookie.maxAge,
            secure: req.session.cookie.secure,
            httpOnly: req.session.cookie.httpOnly,
            sameSite: req.session.cookie.sameSite,
            expires: req.session.cookie.expires
          } : null,
          isProduction: !!process.env.REPLIT_DEPLOYMENT,
          timestamp: new Date().toISOString()
        });
        
        // Force session save to ensure it persists
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error('❌ SESSION_SAVE_ERROR:', saveErr);
          } else {
            console.log('💾 SESSION_SAVED: Session saved to store for', user.claims?.email);
          }
          const returnTo = (req.session as any)?.returnTo;
          if (returnTo) {
            delete (req.session as any).returnTo;
            return res.redirect(returnTo);
          }
          return res.redirect("/");
        });
      });
    })(req, res, next);
  });

  app.get("/api/logout", (req, res) => {
    console.log('Logout request received, session ID:', req.sessionID);
    console.log('Current user:', req.user ? 'authenticated' : 'not authenticated');

    req.logout((err) => {
      if (err) {
        console.error('Logout error:', err);
      }

      // Destroy the session completely
      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          console.error('Session destroy error:', destroyErr);
        }

        // Clear session cookie with multiple approaches
        // Clear default session cookie name
        res.clearCookie('connect.sid', {
          path: '/',
          httpOnly: true,
          secure: true
        });

        res.clearCookie('connect.sid', {
          path: '/',
          httpOnly: true,
          secure: false
        });

        res.clearCookie('connect.sid', {
          path: '/'
        });

        res.clearCookie('connect.sid');

        // Clear our custom session cookie name 'keplo.sid'
        res.clearCookie('keplo.sid', {
          path: '/',
          httpOnly: false,
          secure: false,
          sameSite: 'lax'
        });

        res.clearCookie('keplo.sid', {
          path: '/',
          httpOnly: false,
          secure: true,
          sameSite: 'lax'
        });

        res.clearCookie('keplo.sid', {
          path: '/'
        });

        res.clearCookie('keplo.sid');

        console.log('Session destroyed and cookies cleared');

        // Return simple success response
        res.json({ success: true, message: "Logged out successfully" });
      });
    });
  });
}

// Middleware to remap Zapier session IDs to database user IDs
export const remapZapierSession: RequestHandler = async (req, res, next) => {
  // Log every time the middleware is hit
  console.log("🔄 remapZapierSession middleware triggered for:", req.path);
  
  // Check if user is authenticated
  if (!req.user) {
    console.log("❌ remapZapierSession: No user in request, skipping");
    return next();
  }

  const user = req.user as any;
  const userId = user.id || user.claims?.sub || '';
  const userEmail = user.email || user.claims?.email || '';

  // Check if this is a Zapier session ID (starts with 'zapier_'), a numeric legacy ID, OR if already flagged as Zapier user
  const isNumericId = /^\d{13,}$/.test(userId.toString()); // 13+ digit numeric IDs are likely legacy Zapier IDs
  if ((userId && userId.toString().toLowerCase().startsWith('zapier_')) || isNumericId || user.isZapierUser) {
    // IMPORTANT: Check if this 13-digit ID is actually the user's primary ID
    if (isNumericId) {
      const primaryUser = await storage.getUser(userId);
      if (primaryUser && primaryUser.id === userId) {
        console.log("✅ 13-DIGIT ID IS PRIMARY DATABASE ID (not legacy):", {
          userId: userId,
          email: primaryUser.email,
          isZapierUser: primaryUser.isZapierUser,
          note: "This is the user's actual ID, no remapping needed"
        });
        // Mark as Zapier user if they are one, but don't remap
        if (primaryUser.isZapierUser) {
          user.isZapierUser = true;
          user.dbId = userId; // Use their actual ID as dbId
        }
        return next();
      }
    }
    
    // If already flagged as Zapier user but ID doesn't start with 'zapier_', just preserve the flag
    if (user.isZapierUser && !userId.toString().toLowerCase().startsWith('zapier_')) {
      console.log("✅ USER ALREADY FLAGGED AS ZAPIER USER:", {
        userId: userId,
        dbId: user.dbId || userId,
        email: userEmail,
        isZapierUser: true,
        preservingFlag: true
      });
      // Ensure the flag is preserved
      user.isZapierUser = true;
      return next();
    }
    
    console.log("🔍 ZAPIER SESSION DETECTED on route:", req.path, {
      originalId: userId,
      sessionId: req.sessionID,
      userEmail: user.email || user.claims?.email || 'unknown',
      alreadyFlagged: user.isZapierUser || false
    });

    try {
      // Get all database users for searching (needed for both matching and logging)
      const dbUsers = await storage.getAllUsers();
      
      // STEP 1: Check for exact match using legacyZapierId (backwards compatibility)
      console.log("📌 STEP 1: Checking for exact match using legacyZapierId field...");
      let matchingUser = await storage.getUserByLegacyZapierId(userId);

      if (matchingUser) {
        console.log("✅ EXACT MATCH FOUND via legacyZapierId:", {
          originalId: userId,
          remappedToId: matchingUser.id,
          userEmail: matchingUser.email,
          matchMethod: 'legacy_zapier_id_exact_match'
        });
      } else {
        // STEP 2: Extract email prefix and search by prefix pattern
        console.log("📌 STEP 2: No exact match found, attempting prefix matching...");
        
        // Extract the email prefix (everything before the last underscore and timestamp)
        const lastUnderscoreIndex = userId.lastIndexOf('_');
        if (lastUnderscoreIndex > 0) {
          const emailPrefix = userId.substring(0, lastUnderscoreIndex);
          console.log("🔎 Extracted email prefix:", emailPrefix);
          
          // Search for users whose ID starts with the same email prefix
          const prefixMatches = dbUsers.filter(u => {
            // Check if the user ID starts with the same email prefix pattern
            if (!u.id.toLowerCase().startsWith(emailPrefix.toLowerCase())) {
              return false;
            }
            
            // Verify the ID has the same structure (prefix + underscore + timestamp)
            const userLastUnderscore = u.id.lastIndexOf('_');
            if (userLastUnderscore <= 0) {
              return false;
            }
            
            const userPrefix = u.id.substring(0, userLastUnderscore);
            return userPrefix.toLowerCase() === emailPrefix.toLowerCase();
          });
          
          console.log("🔍 PREFIX MATCHING RESULTS:", {
            searchedPrefix: emailPrefix,
            matchesFound: prefixMatches.length,
            matchedUsers: prefixMatches.map(u => ({
              id: u.id,
              email: u.email,
              legacyZapierId: u.legacyZapierId || 'none'
            }))
          });
          
          if (prefixMatches.length === 1) {
            // Single match - use it
            matchingUser = prefixMatches[0];
            console.log("✅ SINGLE PREFIX MATCH FOUND:", {
              originalId: userId,
              remappedToId: matchingUser.id,
              userEmail: matchingUser.email,
              matchMethod: 'prefix_single_match'
            });
          } else if (prefixMatches.length > 1) {
            // Multiple matches - use the most recent one (highest timestamp)
            console.log("⚠️ MULTIPLE PREFIX MATCHES FOUND, selecting most recent...");
            
            matchingUser = prefixMatches.reduce((mostRecent, current) => {
              // Extract timestamps from IDs
              const mostRecentTimestamp = parseInt(mostRecent.id.split('_').pop() || '0');
              const currentTimestamp = parseInt(current.id.split('_').pop() || '0');
              
              return currentTimestamp > mostRecentTimestamp ? current : mostRecent;
            });
            
            console.log("✅ SELECTED MOST RECENT PREFIX MATCH:", {
              originalId: userId,
              remappedToId: matchingUser.id,
              userEmail: matchingUser.email,
              matchMethod: 'prefix_multiple_match_most_recent',
              allMatches: prefixMatches.map(u => u.id)
            });
          } else {
            console.log("❌ NO PREFIX MATCHES FOUND:", {
              originalId: userId,
              searchedPrefix: emailPrefix,
              totalUsersChecked: dbUsers.length
            });
          }
        } else {
          console.log("⚠️ UNABLE TO EXTRACT PREFIX from Zapier ID:", {
            originalId: userId,
            reason: 'No underscore found or invalid format'
          });
        }
      }

      // Apply the remapping if a match was found
      if (matchingUser) {
        console.log("✅ ZAPIER SESSION SUCCESSFULLY REMAPPED:", {
          originalId: userId,
          remappedToId: matchingUser.id,
          userEmail: matchingUser.email,
          hasAnalyses: await storage.getAnalysesByUser(matchingUser.id).then(analyses => analyses.length)
        });

        // Add the database user's ID to req.user as dbId
        // Keep the original ID for reference
        user.dbId = matchingUser.id;
        user.originalZapierId = userId;
        user.isZapierUser = true;
        
        // Also update the email if available
        if (matchingUser.email && !user.email) {
          user.email = matchingUser.email;
        }

        console.log("📊 ZAPIER USER CONTEXT APPLIED:", {
          dbId: user.dbId,
          originalId: user.originalZapierId,
          email: user.email || user.claims?.email,
          isZapierUser: user.isZapierUser
        });
      } else {
        console.log("❌ ZAPIER SESSION REMAPPING FAILED:", {
          originalId: userId,
          reason: 'No matching user found in database',
          checkedMethods: ['legacy_zapier_id_exact', 'prefix_matching']
        });

        // Log additional debug info for troubleshooting
        const zapierUsers = dbUsers.filter(u => u.legacyZapierId || u.id.toLowerCase().includes('zapier'));
        console.log("📊 ZAPIER-RELATED USERS IN DATABASE:", {
          withLegacyId: dbUsers.filter(u => u.legacyZapierId).length,
          withZapierInId: dbUsers.filter(u => u.id.toLowerCase().includes('zapier')).length,
          samples: zapierUsers.slice(0, 5).map(u => ({
            id: u.id,
            legacyZapierId: u.legacyZapierId || 'none',
            email: u.email
          }))
        });
      }
    } catch (error) {
      console.error("❌ ERROR DURING ZAPIER SESSION REMAPPING:", error);
      // Continue without remapping on error
    }
  } else if (userId) {
    // Log non-Zapier authentication for comparison
    console.log("🔐 STANDARD AUTHENTICATION:", {
      userId: userId,
      userEmail: user.email || user.claims?.email || 'unknown',
      isZapierUser: false
    });
  }

  next();
};

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  // Comprehensive authentication logging with context
  const authContext = {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    sessionId: req.sessionID,
    hasSession: !!req.session,
    hasUser: !!req.user,
    isAuthenticated: req.isAuthenticated?.(),
    userAgent: req.headers['user-agent']?.substring(0, 150),
    referer: req.headers.referer,
    origin: req.headers.origin,
    ip: req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for']
  };
  
  console.log("🔐 AUTH CHECK:", authContext);

  // Enhanced mobile browser compatibility
  if (!req.session || !req.sessionID) {
    console.log("❌ AUTH FAILURE: No session found", {
      ...authContext,
      failure: "NO_SESSION",
      cookies: req.headers.cookie ? "Present" : "Missing",
      sessionCookie: req.cookies?.['connect.sid'] ? 'Present' : 'Missing'
    });
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Try multiple authentication methods for mobile compatibility
  let user = req.user as any;

  // First: Standard Passport authentication
  if (req.isAuthenticated() && user) {
    console.log("✅ Standard authentication successful");
    
    // Check if the authenticated user's ID starts with 'zapier_'
    const userId = user.id || user.claims?.sub || '';
    const userEmail = user.email || user.claims?.email;
    
    // FIRST: Check if the user ID itself indicates a Zapier user
    if (userId && userId.toString().toLowerCase().startsWith('zapier_')) {
      console.log("✨ ZAPIER USER DETECTED BY ID PATTERN (Standard Auth):", {
        userId: userId,
        email: userEmail,
        authMethod: "Standard Passport Authentication - ID Pattern"
      });
      
      // Update req.user with Zapier user information
      req.user = {
        ...user,
        dbId: userId, // Use the Zapier ID as the database ID
        isZapierUser: true,
        originalReplitId: user.id || user.claims?.sub,
        email: userEmail,
        claims: user.claims || {
          sub: userId,
          email: userEmail
        }
      };
      
      console.log("🎯 ZAPIER FLAG SET (by ID pattern): req.user.isZapierUser = true for", userEmail);
      
      // Update user variable to match req.user
      user = req.user;
    }
    // SECOND: Check if this Replit-authenticated user has a corresponding user in the database with a different ID
    else if (userEmail) {
      console.log("🔍 Checking if authenticated user has existing database account:", userEmail);
      const dbUser = await storage.getUserByEmail(userEmail);
      
      // Check if database user exists and has a different ID than the session
      const sessionId = user.id || user.claims?.sub || '';
      const isZapierUser = dbUser && (dbUser.id.startsWith('zapier_') || dbUser.isZapierUser);
      const isLegacyTimestampId = dbUser && /^\d{10,}$/.test(dbUser.id); // Timestamp-based IDs (10+ digit numeric)
      const hasIdMismatch = dbUser && dbUser.id !== sessionId;
      
      if (isZapierUser) {
        console.log("✨ ZAPIER USER DETECTED (Standard Auth - DB Lookup):", {
          replitId: sessionId,
          zapierId: dbUser.id,
          email: userEmail,
          authMethod: "Standard Passport Authentication - DB Lookup"
        });
        
        // SIMPLIFIED: Set id and claims.sub directly to database ID
        req.user = {
          ...user,
          id: dbUser.id, // SET ID TO DATABASE USER ID
          dbId: dbUser.id, // Keep for backwards compatibility
          isZapierUser: true,
          originalReplitId: sessionId, // Keep track of original Replit ID
          email: userEmail,
          claims: {
            ...(user.claims || {}),
            sub: dbUser.id, // SET CLAIMS.SUB TO DATABASE USER ID
            email: userEmail
          }
        };
        
        console.log("🎯 ZAPIER FLAG SET (by DB lookup): id & claims.sub set to", dbUser.id, "for", userEmail);
        
        // Update user variable to match req.user
        user = req.user;
      } else if (isLegacyTimestampId && hasIdMismatch) {
        // Handle legacy timestamp-based IDs (users created before migration system)
        console.log("🔗 LEGACY USER DETECTED (Standard Auth - ID Mismatch):", {
          sessionId: sessionId,
          dbUserId: dbUser.id,
          email: userEmail,
          authMethod: "Standard Passport Authentication - Legacy ID"
        });
        
        // SIMPLIFIED: Set id and claims.sub directly to database ID
        // This ensures ALL endpoints using req.user.id or req.user.claims.sub get the correct ID
        req.user = {
          ...user,
          id: dbUser.id, // SET ID TO DATABASE USER ID
          dbId: dbUser.id, // Keep for backwards compatibility
          originalReplitId: sessionId, // Keep track of original session ID
          email: userEmail,
          claims: {
            ...(user.claims || {}),
            sub: dbUser.id, // SET CLAIMS.SUB TO DATABASE USER ID
            email: userEmail
          }
        };
        
        console.log("🔗 LEGACY ID MAPPED: id & claims.sub set to", dbUser.id, "for", userEmail);
        
        // Update user variable to match req.user
        user = req.user;
      } else if (dbUser && dbUser.id.startsWith('invited_') && hasIdMismatch) {
        console.log("🔗 INVITED USER DETECTED (Standard Auth - ID Mismatch):", {
          sessionId: sessionId,
          dbUserId: dbUser.id,
          email: userEmail,
          authMethod: "Standard Passport Authentication - Invited User"
        });
        
        req.user = {
          ...user,
          id: dbUser.id,
          dbId: dbUser.id,
          originalReplitId: sessionId,
          email: userEmail,
          claims: {
            ...(user.claims || {}),
            sub: dbUser.id,
            email: userEmail
          }
        };
        
        console.log("🔗 INVITED ID MAPPED: id & claims.sub set to", dbUser.id, "for", userEmail);
        
        user = req.user;
      }
    }
    
    return handleTokenValidation(user, req, res, next);
  }

  // Second: Session recovery for mobile browsers
  const sessionPassport = (req.session as any)?.passport;
  if (sessionPassport?.user) {
    console.log("🔄 Attempting session recovery for mobile browser");
    user = sessionPassport.user;
    req.user = user;

    if (user) {
      console.log("✅ Session recovery successful");
      
      // Check if the session user's ID starts with 'zapier_'
      const userId = user.id || user.claims?.sub || '';
      const userEmail = user.email || user.claims?.email;
      
      // FIRST: Check if the user ID itself indicates a Zapier user
      if (userId && userId.toString().toLowerCase().startsWith('zapier_')) {
        console.log("✨ ZAPIER USER DETECTED BY ID PATTERN (Session Recovery):", {
          userId: userId,
          email: userEmail,
          authMethod: "Session Recovery - ID Pattern"
        });
        
        // SIMPLIFIED: Set id and claims.sub directly to database ID
        req.user = {
          ...user,
          id: userId, // SET ID TO DATABASE USER ID
          dbId: userId, // Keep for backwards compatibility
          isZapierUser: true,
          originalReplitId: user.id || user.claims?.sub,
          email: userEmail,
          claims: {
            ...(user.claims || {}),
            sub: userId, // SET CLAIMS.SUB TO DATABASE USER ID
            email: userEmail
          }
        };
        
        console.log("🎯 ZAPIER FLAG SET (by ID pattern): id & claims.sub set to", userId, "for", userEmail);
        
        // Update user variable to match req.user
        user = req.user;
      }
      // SECOND: Check if this session user has an existing account in the database (by email)
      else if (userEmail) {
        console.log("🔍 Checking if session user has existing account:", userEmail);
        const dbUser = await storage.getUserByEmail(userEmail);
        
        if (dbUser) {
          console.log("✅ EXISTING USER FOUND (Session Recovery - Email Match):", {
            replitId: user.id || user.claims?.sub,
            dbId: dbUser.id,
            email: userEmail,
            authMethod: "Session Recovery - Email Match"
          });
          
          // SIMPLIFIED: Set id and claims.sub directly to database ID
          req.user = {
            ...user,
            id: dbUser.id, // SET ID TO DATABASE USER ID
            dbId: dbUser.id, // Keep for backwards compatibility
            originalReplitId: user.id || user.claims?.sub, // Keep track of original Replit ID
            email: userEmail,
            claims: {
              ...(user.claims || {}),
              sub: dbUser.id, // SET CLAIMS.SUB TO DATABASE USER ID
              email: userEmail
            }
          };
          
          console.log("🔗 ACCOUNT LINKED (by email): id & claims.sub set to", dbUser.id, "for", userEmail);
          
          // Update user variable to match req.user
          user = req.user;
        }
      }
      
      return handleTokenValidation(user, req, res, next);
    }
  }

  // Third: Try to find user by session from database for consistency
  try {
    if (req.sessionID) {
      console.log("🔄 Attempting database session lookup");
      // For now, allow the request to proceed if we have a session
      // This is a temporary fix for the session inconsistency
      const sessionStore = req.sessionStore;
      if (sessionStore) {
        console.log("✅ Session store exists, allowing access");
        
        // Set a minimal req.user object with claims to prevent downstream errors
        // When we don't have full user data from standard auth flow
        if (!req.user) {
          // Try to extract user info from session if available
          const sessionData = (req.session as any);
          let userId = sessionData?.userId || sessionData?.passport?.user?.id || sessionData?.passport?.user;
          let userEmail = sessionData?.userEmail || sessionData?.passport?.user?.email || '';
          
          // If we have passport user data as an object, extract the email and ID
          // For Replit Auth users, the data is in user.claims
          if (sessionData?.passport?.user && typeof sessionData.passport.user === 'object') {
            const passportUser = sessionData.passport.user;
            // Check for Replit Auth structure (user.claims) first
            if (passportUser.claims) {
              userId = passportUser.claims.sub || passportUser.id || userId;
              userEmail = passportUser.claims.email || passportUser.email || userEmail;
            } else {
              // Fall back to direct properties for other auth methods
              userId = passportUser.id || passportUser.sub || userId;
              userEmail = passportUser.email || userEmail;
            }
          }
          
          console.log("Extracted session data", { userId, userEmail, sessionData: sessionData?.passport?.user });
          
          // FIRST: Check if the userId itself indicates a Zapier user
          if (userId && userId.toString().toLowerCase().startsWith('zapier_')) {
            console.log("✨ ZAPIER USER DETECTED BY ID PATTERN (Database Session):", {
              userId: userId,
              email: userEmail,
              authMethod: "Database Session Lookup - ID Pattern"
            });
            
            // Set up req.user with Zapier user information
            req.user = {
              id: userId,
              dbId: userId, // Use the Zapier ID as the database ID
              isZapierUser: true,
              originalReplitId: sessionData?.passport?.user?.id || sessionData?.passport?.user?.sub,
              email: userEmail,
              claims: {
                sub: userId,
                email: userEmail
              }
            };
            
            console.log("🎯 ZAPIER FLAG SET (by ID pattern): req.user.isZapierUser = true for", userEmail);
            
            return next();
          }
          
          // SECOND: Look up user by email to link to existing account
          if (userEmail) {
            console.log("📧 Looking up user by email:", userEmail);
            const dbUser = await storage.getUserByEmail(userEmail);
            if (dbUser) {
              console.log("✅ EXISTING USER FOUND (Email Match):", {
                dbId: dbUser.id,
                email: userEmail,
                authMethod: "Database Session Lookup - Email Match"
              });
              
              userId = dbUser.id;
              // Store the userId in session for future requests
              sessionData.userId = userId;
              
              // Set up req.user to link to existing account
              req.user = {
                id: userId,
                dbId: dbUser.id, // Use the existing database user ID
                originalReplitId: sessionData?.passport?.user?.id || sessionData?.passport?.user?.sub,
                email: userEmail,
                claims: {
                  sub: userId,
                  email: userEmail
                }
              };
              
              console.log("🔗 ACCOUNT LINKED (by email): dbId =", dbUser.id, "for", userEmail);
              
              return next();
            } else {
              console.log("❌ User not found in database for email:", userEmail);
            }
          }
          
          if (!userId && !userEmail) {
            console.log("⚠️ Session exists but no user data found - session expired, requiring re-authentication");
            return res.status(401).json({ message: "Session expired. Please log out and log back in." });
          }
          
          console.log("Setting req.user for session-based auth", { userId, userEmail });
          
          req.user = {
            id: userId || '',
            email: userEmail,
            claims: {
              sub: userId || '',
              email: userEmail
            }
          };
        }
        
        return next();
      }
    }
  } catch (error) {
    console.log("Database session lookup failed:", error);
  }

  console.log("❌ AUTH FAILURE: All authentication methods failed", {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    sessionId: req.sessionID,
    userAgent: req.headers['user-agent']?.substring(0, 150),
    referer: req.headers.referer,
    origin: req.headers.origin,
    ip: req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for'],
    failureReason: "NO_VALID_AUTH_METHOD"
  });
  return res.status(401).json({ message: "Unauthorized" });
};

// Token authentication middleware for Zapier/N8N users
export const tokenAuthentication: RequestHandler = async (req, res, next) => {
  // Extract token from Authorization header or query parameter
  let authToken: string | undefined;
  
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    authToken = authHeader.substring(7);
  } else if (req.query.authToken && typeof req.query.authToken === 'string') {
    authToken = req.query.authToken;
  }
  
  // If no token, skip to next middleware (allow session-based auth to handle)
  if (!authToken) {
    return next();
  }
  
  const tokenContext = {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    tokenPrefix: authToken.substring(0, 15) + '...',
    source: authHeader ? 'Authorization header' : 'Query parameter',
    userAgent: req.headers['user-agent']?.substring(0, 150),
    referer: req.headers.referer,
    origin: req.headers.origin,
    ip: req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for']
  };
  
  console.log("🔑 TOKEN AUTH ATTEMPT:", tokenContext);
  
  // Validate the token
  const validation = await storage.validateAuthToken(authToken);
  
  if (!validation.valid || !validation.user) {
    console.log("❌ TOKEN AUTH FAILURE: Invalid or expired token", {
      ...tokenContext,
      failureReason: "INVALID_OR_EXPIRED_TOKEN",
      validationResult: validation.valid ? "Valid but no user" : "Invalid token"
    });
    // Don't fail here - allow session-based auth to try
    return next();
  }
  
  const user = validation.user;
  console.log("✅ Token authentication successful for user:", {
    userId: user.id,
    email: user.email,
    isZapierUser: true
  });
  
  // Attach user to request in the expected format
  req.user = {
    id: user.id,
    dbId: user.id, // For getUserId compatibility
    email: user.email,
    isZapierUser: true,
    isTokenAuthenticated: true,
    claims: {
      sub: user.id,
      email: user.email
    }
  };
  
  // Mark as authenticated
  (req as any).isAuthenticated = () => true;
  
  return next();
};

// Combined authentication middleware that tries token auth first, then session auth
export const authenticateWithToken: RequestHandler = async (req, res, next) => {
  // First try token authentication
  await tokenAuthentication(req, res, async (err) => {
    if (err) {
      return next(err);
    }
    
    // If token auth specifically succeeded (isTokenAuthenticated flag set), remap and proceed
    // IMPORTANT: We check isTokenAuthenticated, NOT just req.user, because Passport session
    // deserialization may have already set req.user from the session cookie. If we only checked
    // req.user, we'd skip isAuthenticated when the token is expired but a session exists,
    // missing the critical DB lookup and ID remapping that isAuthenticated performs.
    if ((req.user as any)?.isTokenAuthenticated) {
      // Call remapZapierSession to map external Zapier IDs to internal database IDs
      await remapZapierSession(req, res, (remapErr) => {
        if (remapErr) {
          return next(remapErr);
        }
        return next();
      });
      return;
    }
    
    // Otherwise, fall back to session authentication (handles DB lookup + ID remapping)
    isAuthenticated(req, res, async (authErr) => {
      if (authErr) {
        return next(authErr);
      }
      
      // If session auth succeeded (user is set), also remap Zapier session if needed
      // This ensures Zapier users are properly identified regardless of auth method
      if (req.user) {
        await remapZapierSession(req, res, (remapErr) => {
          if (remapErr) {
            return next(remapErr);
          }
          return next();
        });
      } else {
        // No user authenticated
        return next();
      }
    });
  });
};

// Helper function to handle token validation and refresh
async function handleTokenValidation(user: any, req: any, res: any, next: any) {
  if (!user.expires_at) {
    console.log("⚠️ No expiration time, allowing access");
    return next();
  }

  const now = Math.floor(Date.now() / 1000);
  if (now <= user.expires_at) {
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    console.log("⚠️ No refresh token but session exists - allowing access based on session");
    return next();
  }

  try {
    console.log("🔄 Refreshing expired token");
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    console.log("✅ Token refresh successful");
    return next();
  } catch (error: any) {
    console.error('⚠️ Token refresh failed, continuing with session-based auth:', error?.message || error);
    console.log('🔄 Session still valid - allowing access without fresh OIDC token');
    return next();
  }
}
// ============================================================
// HELPER: Extract email from any session/request format
// ============================================================
export function extractUserEmail(req: any): string | null {
  // Try multiple locations where email might be stored
  const locations = [
    req.user?.email,
    req.user?.claims?.email,
    (req.session as any)?.passport?.user?.email,
    (req.session as any)?.passport?.user?.claims?.email,
    req.user?.originalEmail, // Preserved from remapping
    (req.session as any)?.userEmail,
  ];
  
  for (const email of locations) {
    if (email && typeof email === 'string' && email.includes('@')) {
      console.log(`📧 extractUserEmail: Found email at location: ${email}`);
      return email;
    }
  }
  
  console.log('⚠️ extractUserEmail: No email found in any session location');
  return null;
}

// ============================================================
// HELPER: Extract user ID from any session/request format  
// ============================================================
export function extractUserId(req: any): string | null {
  const locations = [
    req.user?.claims?.sub,
    req.user?.id,
    req.user?.dbId, // Set by remapZapierSession
    (req.session as any)?.passport?.user?.claims?.sub,
    (req.session as any)?.passport?.user?.id,
    (req.session as any)?.passport?.user?.dbId,
    typeof req.user === 'string' ? req.user : null,
  ];
  
  for (const id of locations) {
    if (id) {
      console.log(`🔑 extractUserId: Found ID: ${id}`);
      return id.toString();
    }
  }
  
  console.log('⚠️ extractUserId: No user ID found in any session location');
  return null;
}

// ============================================================
// HELPER: Find user by ID with email fallback for Zapier users
// ============================================================
export async function findUserByIdOrEmail(req: any): Promise<{ user: any | null, userId: string | null }> {
  const userId = extractUserId(req);
  const userEmail = extractUserEmail(req);
  
  console.log(`🔍 findUserByIdOrEmail: Looking up user - ID: ${userId}, Email: ${userEmail}`);
  
  // First try by ID
  if (userId) {
    const user = await storage.getUser(userId);
    if (user) {
      console.log(`✅ findUserByIdOrEmail: Found user by ID ${userId} (DB ID: ${user.id})`);
      return { user, userId: user.id };
    }
    console.log(`❌ findUserByIdOrEmail: User not found by ID ${userId}`);
  }
  
  // Fallback: Try by email for Zapier users
  if (userEmail) {
    console.log(`🔍 findUserByIdOrEmail: Attempting email fallback for ${userEmail}`);
    const user = await storage.getUserByEmail(userEmail);
    if (user) {
      console.log(`✅ findUserByIdOrEmail: Found Zapier user by email ${userEmail} (DB ID: ${user.id})`);
      return { user, userId: user.id };
    }
    console.log(`❌ findUserByIdOrEmail: User not found by email ${userEmail}`);
  }
  
  console.log(`❌ findUserByIdOrEmail: User not found by ID or email`);
  return { user: null, userId: null };
}
