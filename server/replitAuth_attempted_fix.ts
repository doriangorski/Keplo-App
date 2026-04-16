import type { Express, RequestHandler } from "express";
import session from "express-session";
import passport from "passport";
import { Strategy, type VerifyFunction } from "passport-openidconnect";
import * as client from "openid-client";
import ConnectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";
import { AI_CLUB_EMAILS } from "./aiClubList";
import { addToMailchimpList } from "./services/mailchimp";

// Session configuration with PostgreSQL store
const PgSession = ConnectPgSimple(session);

export function getSession() {
  return session({
    store: new PgSession({
      pool: pool,
      tableName: "sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || "keplo-content-planner-secret",
    resave: true,
    saveUninitialized: true,
    rolling: true,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax'
    },
    name: "connect.sid",
  });
}

async function getOidcConfig() {
  return await client.discover(
    "https://auth.replit.com/.well-known/openid-configuration",
  );
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = tokens.expires_at;
}

async function upsertUser(
  replitId: string,
  claims: Record<string, any>,
  isNewUser: boolean
) {
  const userEmail = claims.email;
  
  console.log(`Processing user: ${userEmail} (${isNewUser ? 'new' : 'existing'})`);
  
  // Special user handling
  const isSpecialUser = userEmail === "aryojj@gmail.com";
  const isAiClubMember = AI_CLUB_EMAILS.includes(userEmail.toLowerCase());
  const isAdmin = userEmail === "dorian@keplo.com";

  const user = await storage.upsertUser({
    id: replitId,
    email: userEmail,
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
    tokens: isSpecialUser ? 100 : (isAiClubMember ? 100 : 1),
    aiClubVerified: isSpecialUser ? true : isAiClubMember,
    isAdmin: isAdmin,
    specialUser: isSpecialUser
  });

  // Add new signups to Mailchimp list
  if (isNewUser && userEmail) {
    console.log(`New user signup detected: ${userEmail}`);
    
    setImmediate(async () => {
      try {
        const tags = ['Keplo User'];
        if (isAiClubMember) {
          tags.push('AI Club Member');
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

  for (const domain of process.env.REPLIT_DOMAINS!.split(",")) {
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
  }

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    console.log("Login request received");
    console.log("User-Agent:", req.headers['user-agent']);
    console.log("Session ID:", req.sessionID);
    console.log("Session exists:", !!req.session);
    console.log("Hostname:", req.hostname);
    console.log("Host header:", req.get('host'));
    
    // Allow email specification via query parameter for multi-user support
    const targetEmail = req.query.email as string;
    if (targetEmail) {
      (req.session as any).targetEmail = targetEmail;
    }
    
    // Use the first domain from REPLIT_DOMAINS if hostname doesn't match
    const domains = process.env.REPLIT_DOMAINS?.split(",") || [];
    const hostname = req.hostname || req.get('host')?.split(':')[0] || domains[0];
    const strategyName = `replitauth:${hostname}`;
    
    console.log("Using strategy:", strategyName);
    console.log("Available domains:", domains);
    
    passport.authenticate(strategyName, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    console.log("Callback request received");
    console.log("Session ID:", req.sessionID);
    console.log("Session exists:", !!req.session);
    console.log("Query params:", req.query);
    console.log("Callback hostname:", req.hostname);
    console.log("Callback host header:", req.get('host'));
    
    // Use same domain resolution logic as login
    const domains = process.env.REPLIT_DOMAINS?.split(",") || [];
    const hostname = req.hostname || req.get('host')?.split(':')[0] || domains[0];
    const strategyName = `replitauth:${hostname}`;
    
    console.log("Callback using strategy:", strategyName);
    
    passport.authenticate(strategyName, (err: any, user: any, info: any) => {
      if (err) {
        console.error('Authentication error:', err);
        console.error('Error details:', JSON.stringify(err, null, 2));
        return res.redirect("/?error=auth_error&message=" + encodeURIComponent("Authentication error occurred. Please try again."));
      }
      
      if (!user) {
        console.error('Authentication failed:', info);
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
        
        console.log('Session login successful');
        console.log('Final session ID:', req.sessionID);
        console.log('User in session:', !!req.user);
        return res.redirect("/");
      });
    })(req, res, next);
  });

  app.get("/api/logout", (req: any, res) => {
    console.log('Logout request received, session ID:', req.sessionID);
    console.log('Current user:', req.user ? 'authenticated' : 'not authenticated');
    
    req.logout((err: any) => {
      if (err) {
        console.error('Logout error:', err);
      }
      
      req.session.destroy((destroyErr: any) => {
        if (destroyErr) {
          console.error('Session destroy error:', destroyErr);
        }
        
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
        
        console.log('Session destroyed and cookies cleared');
        res.json({ success: true, message: "Logged out successfully" });
      });
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  // Check if session exists and is valid
  if (!req.session || !req.sessionID) {
    console.log("No session found, user not authenticated");
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = req.user as any;

  if (!req.isAuthenticated() || !user || !user.expires_at) {
    console.log("User not authenticated or missing data");
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check if token is expired
  const now = Date.now() / 1000;
  if (user.expires_at <= now) {
    console.log("User token expired");
    return res.status(401).json({ message: "Token expired" });
  }

  next();
};