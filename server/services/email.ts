// Gmail integration via Replit connector
import { google } from 'googleapis';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-mail',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Gmail not connected');
  }
  return accessToken;
}

async function getUncachableGmailClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.gmail({ version: 'v1', auth: oauth2Client });
}

interface EmailParams {
  to: string;
  from?: string;
  subject: string;
  text?: string;
  html?: string;
}

interface AnalysisCompletionData {
  analysisId: number;
  productTitle: string;
  asin: string;
  userEmail: string;
  completedAt: Date;
  dashboardUrl: string;
}

interface TeamInvitationData {
  inviterEmail: string;
  inviterName?: string;
  invitedEmail: string;
  invitationId: number;
  appUrl: string;
}

// Global completion email tracker - prevents ALL duplicate emails
const completionEmailSent = new Set<number>();

/**
 * Create a raw email message for Gmail API
 */
function createRawEmail(params: EmailParams): string {
  const fromEmail = params.from || 'support@keplo.com';
  const boundary = `boundary_${Date.now()}`;
  
  const textContent = params.text || params.html?.replace(/<[^>]*>/g, '') || 'Email content';
  const htmlContent = params.html || params.text || 'Email content';
  
  const messageParts = [
    `From: ${fromEmail}`,
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    ``,
    textContent,
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset="UTF-8"`,
    ``,
    htmlContent,
    ``,
    `--${boundary}--`
  ];
  
  const message = messageParts.join('\r\n');
  
  // Base64url encode the message
  return Buffer.from(message)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Basic email sending function with notification preference check
 */
export async function sendEmail(params: EmailParams, checkPreferences = true): Promise<boolean> {
  try {
    // Check user notification preferences if enabled
    if (checkPreferences) {
      const { storage } = await import('../storage');
      const user = await storage.getUserByEmail(params.to);
      
      if (user && user.emailNotifications === false) {
        console.log(`🔕 Email notifications disabled for ${params.to} - skipping email`);
        return true; // Return success to avoid breaking workflow
      }
    }

    const gmail = await getUncachableGmailClient();
    const raw = createRawEmail(params);
    
    await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: raw
      }
    });
    
    console.log(`✅ Email sent successfully to ${params.to}`);
    return true;
  } catch (error: any) {
    console.error('❌ Gmail email error:', error);
    console.error('📧 Gmail error details:', {
      message: error.message,
      code: error.code,
      errors: error.errors
    });
    return false;
  }
}

/**
 * Send analysis completion email to the user
 */
export async function sendAnalysisCompletionEmail(data: AnalysisCompletionData): Promise<boolean> {
  // Check if we've already sent an email for this analysis
  if (completionEmailSent.has(data.analysisId)) {
    console.log(`📧 Completion email already sent for analysis ${data.analysisId} - skipping`);
    return true;
  }

  console.log(`📧 Sending analysis completion email for analysis ${data.analysisId} to ${data.userEmail}`);
  
  const emailSent = await sendEmail({
    to: data.userEmail,
    subject: `Your Amazon Product Analysis is Ready - ${data.productTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .product-info { background: #f7fafc; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Your Analysis is Complete! 🎉</h1>
            </div>
            <div class="content">
              <p>Great news! Your Amazon product analysis has been completed successfully.</p>
              
              <div class="product-info">
                <h3>Product Details:</h3>
                <p><strong>Product:</strong> ${data.productTitle}</p>
                <p><strong>ASIN:</strong> ${data.asin}</p>
                <p><strong>Completed:</strong> ${new Date(data.completedAt).toLocaleString()}</p>
              </div>
              
              <p>Your comprehensive analysis includes:</p>
              <ul>
                <li>✅ Review Analysis with sentiment breakdown</li>
                <li>✅ Priority Actions for listing optimization</li>
                <li>✅ Deep Research insights</li>
                <li>✅ Content Plan recommendations</li>
                <li>✅ Customer Demographics analysis</li>
                <li>✅ Rufus AI Analysis</li>
                <li>✅ Raw Reviews data</li>
              </ul>
              
              <center>
                <a href="${data.dashboardUrl}" class="button">View Your Analysis</a>
              </center>
              
              <p>You can also access your analysis anytime from your dashboard.</p>
            </div>
            <div class="footer">
              <p>© 2025 Keplo - Amazon Product Analysis Platform</p>
              <p>This is an automated notification. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Your Amazon Product Analysis is Complete!

Product: ${data.productTitle}
ASIN: ${data.asin}
Completed: ${new Date(data.completedAt).toLocaleString()}

Your comprehensive analysis is now ready and includes:
- Review Analysis with sentiment breakdown
- Priority Actions for listing optimization
- Deep Research insights
- Content Plan recommendations
- Customer Demographics analysis
- Rufus AI Analysis
- Raw Reviews data

View your analysis: ${data.dashboardUrl}

You can also access your analysis anytime from your dashboard.

© 2025 Keplo - Amazon Product Analysis Platform
    `
  });

  if (emailSent) {
    // Mark this analysis as having sent a completion email
    completionEmailSent.add(data.analysisId);
    console.log(`✅ Analysis completion email sent successfully for analysis ${data.analysisId}`);
  } else {
    console.log(`❌ Failed to send analysis completion email for analysis ${data.analysisId}`);
  }

  return emailSent;
}

/**
 * Send team invitation email to the invited user
 */
export async function sendTeamInvitationEmail(data: TeamInvitationData): Promise<boolean> {
  console.log(`📧 Sending team invitation email to ${data.invitedEmail} from ${data.inviterEmail}`);
  
  const inviterDisplay = data.inviterName || data.inviterEmail;
  const acceptUrl = `${data.appUrl}/team/accept/${data.invitationId}`;
  
  const emailSent = await sendEmail({
    to: data.invitedEmail,
    subject: `${inviterDisplay} has invited you to join their team on Keplo`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .button:hover { background: #5a67d8; }
            .invitation-info { background: #f7fafc; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .instructions { margin: 20px 0; padding: 20px; border-left: 4px solid #667eea; background: #f8f9fa; }
            .footer { text-align: center; padding: 20px; color: #718096; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>You've Been Invited to Join a Team! 🎉</h1>
            </div>
            <div class="content">
              <p>Hi there!</p>
              
              <p><strong>${inviterDisplay}</strong> has invited you to join their team on Keplo, the Amazon Product Analysis Platform.</p>
              
              <div class="invitation-info">
                <h3>Invitation Details:</h3>
                <p><strong>Invited by:</strong> ${inviterDisplay}</p>
                <p><strong>Your email:</strong> ${data.invitedEmail}</p>
                <p><strong>Platform:</strong> Keplo - Amazon Product Analysis</p>
              </div>
              
              <div class="instructions">
                <h3>How to Accept Your Invitation:</h3>
                <ol>
                  <li>Click the "Accept Invitation" button below</li>
                  <li>Sign in or create your Keplo account using this email address (${data.invitedEmail})</li>
                  <li>You'll automatically be added to the team</li>
                  <li>Access all team analyses and resources immediately</li>
                </ol>
              </div>
              
              <center>
                <a href="${acceptUrl}" class="button">Accept Invitation</a>
              </center>
              
              <p><strong>What happens next?</strong></p>
              <ul>
                <li>✅ Full access to all team analyses and insights</li>
                <li>✅ Collaborate on Amazon product research</li>
                <li>✅ Share findings and strategies with your team</li>
                <li>✅ Use team tokens for product analyses</li>
              </ul>
              
              <p style="color: #718096; font-style: italic;">
                Note: This invitation is specifically for ${data.invitedEmail}. Please sign in with this email address to accept the invitation.
              </p>
            </div>
            <div class="footer">
              <p>© 2025 Keplo - Amazon Product Analysis Platform</p>
              <p>If you received this email in error or have questions, please contact support.</p>
              <p style="margin-top: 10px;">
                <a href="${data.appUrl}" style="color: #667eea;">Visit Keplo</a>
              </p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
You've Been Invited to Join a Team on Keplo!

Hi there!

${inviterDisplay} has invited you to join their team on Keplo, the Amazon Product Analysis Platform.

Invitation Details:
- Invited by: ${inviterDisplay}
- Your email: ${data.invitedEmail}
- Platform: Keplo - Amazon Product Analysis

How to Accept Your Invitation:
1. Visit: ${acceptUrl}
2. Sign in or create your Keplo account using this email address (${data.invitedEmail})
3. You'll automatically be added to the team
4. Access all team analyses and resources immediately

What happens next?
- Full access to all team analyses and insights
- Collaborate on Amazon product research
- Share findings and strategies with your team
- Use team tokens for product analyses

Note: This invitation is specifically for ${data.invitedEmail}. Please sign in with this email address to accept the invitation.

© 2025 Keplo - Amazon Product Analysis Platform

If you received this email in error or have questions, please contact support.
    `
  }, false); // Don't check preferences for invitations
  
  if (emailSent) {
    console.log(`✅ Team invitation email sent successfully to ${data.invitedEmail}`);
  } else {
    console.log(`❌ Failed to send team invitation email to ${data.invitedEmail}`);
  }
  
  return emailSent;
}
/**
 * Challenge verification timeout reminder email
 */
interface ChallengeReminderData {
  email: string;
  verifyUrl: string;
  joinUrl: string;
  reminderNumber: 1 | 2;
}

export async function sendChallengeReminderEmail(data: ChallengeReminderData): Promise<boolean> {
  console.log(`📧 Sending challenge reminder #${data.reminderNumber} to ${data.email}`);
  
  const subject = data.reminderNumber === 1 
    ? "Did something go wrong?"
    : "Still want in?";
  
  const html = data.reminderNumber === 1 ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          .button-secondary { display: inline-block; padding: 14px 28px; background: transparent; color: #F5BE01; text-decoration: none; border-radius: 8px; margin: 10px 0; font-weight: bold; border: 2px solid #F5BE01; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">Double Your Conversion Challenge</h1>
          </div>
          <div class="content">
            <p>Hey,</p>
            
            <p>You started signing up for the <strong>Double Your Conversion Challenge</strong> but we couldn't confirm your Conversion Club membership.</p>
            
            <p>If you completed payment, sometimes it takes a few minutes to sync.</p>
            
            <p style="text-align: center;">
              <a href="${data.verifyUrl}" class="button">Verify my membership →</a>
            </p>
            
            <p>If you didn't complete signup, no worries. Here's the link when you're ready:</p>
            
            <p style="text-align: center;">
              <a href="${data.joinUrl}" class="button-secondary">Join Conversion Club →</a>
            </p>
            
            <p>The challenge starts January 1st. Don't miss Main Image month.</p>
            
            <p>Dorian</p>
          </div>
          <div class="footer">
            <p>Keplo - Amazon Product Analysis Platform</p>
          </div>
        </div>
      </body>
    </html>
  ` : `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">Double Your Conversion Challenge</h1>
          </div>
          <div class="content">
            <p>Hey,</p>
            
            <p>Just checking in. You started the <strong>Double Your Conversion Challenge</strong> signup yesterday but didn't complete it.</p>
            
            <p>The challenge kicks off January 1st with <strong>Main Image month</strong> - the single biggest CTR lever most brands get wrong.</p>
            
            <p>If you're still interested:</p>
            
            <p style="text-align: center;">
              <a href="${data.joinUrl}" class="button">Join Conversion Club →</a>
            </p>
            
            <p>Dorian</p>
          </div>
          <div class="footer">
            <p>Keplo - Amazon Product Analysis Platform</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: data.email, subject, html }, false);
}

/**
 * Challenge confirmation email for verified CC members
 */
interface ChallengeConfirmationData {
  email: string;
  firstName: string;
  lastName: string;
  dashboardUrl: string;
}

export async function sendChallengeConfirmationEmail(data: ChallengeConfirmationData): Promise<boolean> {
  console.log(`📧 Sending challenge confirmation email to ${data.email}`);
  
  const subject = "You're In! Double Your Conversion Challenge";
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          .month-card { background: #2a2f34; padding: 15px; border-radius: 8px; margin: 10px 0; border-left: 4px solid #F5BE01; }
          .month-title { color: #F5BE01; font-weight: bold; margin-bottom: 5px; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">🎉 You're In!</h1>
            <p style="margin: 10px 0 0; font-size: 16px;">Double Your Conversion Challenge</p>
          </div>
          <div class="content">
            <p>Hey ${data.firstName}!</p>
            
            <p>Welcome to the <strong>Double Your Conversion Challenge</strong>! You're officially registered and ready to transform your Amazon listings.</p>
            
            <p><strong>📅 Challenge Start Date:</strong> January 29, 2025</p>
            
            <p><strong>Here's what's coming:</strong></p>
            
            <div class="month-card">
              <div class="month-title">January - Main Image</div>
              <div>Optimize your hero image for maximum clicks</div>
            </div>
            
            <div class="month-card">
              <div class="month-title">February - Title Optimization</div>
              <div>Craft titles that convert browsers to buyers</div>
            </div>
            
            <div class="month-card">
              <div class="month-title">March - Listing Images</div>
              <div>Create scroll-stopping gallery images</div>
            </div>
            
            <div class="month-card">
              <div class="month-title">April - A+ Content</div>
              <div>Build premium brand content that sells</div>
            </div>
            
            <p><strong>Next Step:</strong> Complete your setup by selecting your ASIN.</p>
            
            <p style="text-align: center;">
              <a href="${data.dashboardUrl}" class="button">Go to Challenge Dashboard →</a>
            </p>
            
            <p>Let's double your conversions together!</p>
            
            <p>Dorian</p>
          </div>
          <div class="footer">
            <p>Keplo - Amazon Product Analysis Platform</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
Hey ${data.firstName}!

Welcome to the Double Your Conversion Challenge! You're officially registered and ready to transform your Amazon listings.

📅 Challenge Start Date: January 29, 2025

Here's what's coming:

- January - Main Image: Optimize your hero image for maximum clicks
- February - Title Optimization: Craft titles that convert browsers to buyers  
- March - Listing Images: Create scroll-stopping gallery images
- April - A+ Content: Build premium brand content that sells

Next Step: Complete your setup by selecting your ASIN.

Go to Challenge Dashboard: ${data.dashboardUrl}

Let's double your conversions together!

Dorian

Keplo - Amazon Product Analysis Platform
  `;

  return sendEmail({ to: data.email, subject, html, text }, false);
}

interface AdminAnalysisFailureData {
  analysisId: number;
  asin: string;
  marketplace?: string;
  userEmail?: string;
  userName?: string;
  status: 'failed' | 'timeout' | 'incomplete';
  errorMessage?: string;
  reviewAmount?: number;
}

export async function sendAdminAnalysisFailureEmail(data: AdminAnalysisFailureData): Promise<boolean> {
  const statusLabel = data.status === 'timeout' ? 'Timed Out' : data.status === 'incomplete' ? 'Incomplete Data' : 'Failed';
  const statusColor = data.status === 'timeout' ? '#f97316' : data.status === 'incomplete' ? '#eab308' : '#ef4444';

  const subject = `⚠️ Analysis #${data.analysisId} ${statusLabel} — ${data.asin} (${data.marketplace || 'US'})`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#0F1419;font-family:Inter,Arial,sans-serif;">
        <div style="max-width:600px;margin:0 auto;padding:20px;">
          <div style="background-color:#1a1f2e;border-radius:12px;padding:24px;border:1px solid ${statusColor}40;">
            <div style="text-align:center;margin-bottom:20px;">
              <span style="font-size:32px;">⚠️</span>
              <h1 style="color:${statusColor};font-size:20px;margin:8px 0 0;">Analysis ${statusLabel}</h1>
            </div>

            <table style="width:100%;border-collapse:collapse;margin:16px 0;">
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">Analysis ID</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;font-weight:600;border-bottom:1px solid #334155;">#${data.analysisId}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">ASIN</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;font-weight:600;border-bottom:1px solid #334155;">${data.asin}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">Marketplace</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;border-bottom:1px solid #334155;">${data.marketplace || 'US'}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">Reviews</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;border-bottom:1px solid #334155;">${data.reviewAmount || 100}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">User</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;border-bottom:1px solid #334155;">${data.userName || 'Unknown'} (${data.userEmail || 'No email'})</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">Status</td>
                <td style="padding:8px 12px;font-size:13px;font-weight:600;border-bottom:1px solid #334155;color:${statusColor};">${statusLabel}</td>
              </tr>
              <tr>
                <td style="padding:8px 12px;color:#94a3b8;font-size:13px;border-bottom:1px solid #334155;">Time</td>
                <td style="padding:8px 12px;color:#fff;font-size:13px;border-bottom:1px solid #334155;">${new Date().toISOString()}</td>
              </tr>
            </table>

            ${data.errorMessage ? `
            <div style="background-color:#1e1215;border:1px solid ${statusColor}30;border-radius:8px;padding:12px;margin:16px 0;">
              <p style="color:#94a3b8;font-size:12px;margin:0 0 4px;">Error Details:</p>
              <p style="color:#fca5a5;font-size:13px;margin:0;word-break:break-word;">${data.errorMessage}</p>
            </div>
            ` : ''}

            <p style="color:#64748b;font-size:11px;text-align:center;margin-top:20px;">Keplo Admin Alert • Automated notification</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: 'dorian@keplo.com', subject, html }, false);
}

interface CcReportReadyData {
  userEmail: string;
  reportId: number;
  asin: string;
  marketplace: string;
  reportUrl: string;
}

export async function sendCcReportReadyEmail(data: CcReportReadyData): Promise<boolean> {
  console.log(`📧 Sending CC report ready email for report ${data.reportId} to ${data.userEmail}`);

  const emailSent = await sendEmail({
    to: data.userEmail,
    subject: `Your Conversion Club ASIN Report is Ready - ${data.asin}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
            .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
            .product-info { background: #0F1419; padding: 15px; border-radius: 5px; margin: 20px 0; border: 1px solid #333; }
            .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
            p { line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 style="margin: 0; font-size: 24px;">Your Monthly Report is Ready</h1>
            </div>
            <div class="content">
              <p>Hey,</p>
              <p>Your Conversion Club ASIN report has been completed and is ready for review.</p>
              <div class="product-info">
                <p><strong>ASIN:</strong> ${data.asin}</p>
                <p><strong>Marketplace:</strong> ${data.marketplace.toUpperCase()}</p>
              </div>
              <p>Your report includes:</p>
              <ul>
                <li>Keplo Analysis Link</li>
                <li>Design Brief</li>
                <li>Loom Walkthrough Video</li>
                <li>Actionable Insights & Notes</li>
              </ul>
              <p style="text-align: center;">
                <a href="${data.reportUrl}" class="button">View Your Report</a>
              </p>
              <p>You can also access all your reports from your CC Dashboard.</p>
            </div>
            <div class="footer">
              <p>Keplo - Conversion Club</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `Your Conversion Club ASIN Report is Ready!\n\nASIN: ${data.asin}\nMarketplace: ${data.marketplace.toUpperCase()}\n\nView your report: ${data.reportUrl}\n\nKeplo - Conversion Club`
  });

  if (emailSent) {
    console.log(`✅ CC report ready email sent for report ${data.reportId}`);
  } else {
    console.log(`❌ Failed to send CC report ready email for report ${data.reportId}`);
  }

  return emailSent;
}

interface CcApplicationApprovalData {
  email: string;
  name: string;
  signupUrl: string;
  expiresAt: Date;
}

export async function sendCcApplicationApprovalEmail(data: CcApplicationApprovalData): Promise<boolean> {
  console.log(`📧 Sending CC application approval email to ${data.email}`);
  
  const expiryStr = new Date(data.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          .expiry-notice { background: #2a2f34; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #F5BE01; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">Welcome to Conversion Club!</h1>
          </div>
          <div class="content">
            <p>Hey ${data.name},</p>
            
            <p>Great news — your application to <strong>Conversion Club</strong> has been approved!</p>
            
            <p>Click below to claim your spot and set up your account:</p>
            
            <p style="text-align: center;">
              <a href="${data.signupUrl}" class="button">Claim Your Spot</a>
            </p>
            
            <div class="expiry-notice">
              <strong>Important:</strong> This invite link expires on ${expiryStr}. After that, your spot will be released.
            </div>
            
            <p>We're excited to have you on board.</p>
            
            <p>— The Conversion Club Team</p>
          </div>
          <div class="footer">
            <p>Keplo - Conversion Club</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: data.email, subject: 'Your Conversion Club Application Has Been Approved!', html }, false);
}

interface CcApplicationRejectionData {
  email: string;
  name: string;
}

export async function sendCcApplicationRejectionEmail(data: CcApplicationRejectionData): Promise<boolean> {
  console.log(`📧 Sending CC application rejection email to ${data.email}`);
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #1a1f24; color: #ffffff; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; border: 1px solid #333; border-bottom: none; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">Conversion Club Application Update</h1>
          </div>
          <div class="content">
            <p>Hey ${data.name},</p>
            
            <p>Thank you for your interest in Conversion Club. After reviewing your application, we've decided not to move forward at this time.</p>
            
            <p>This doesn't mean the door is closed forever — we'd love for you to reapply in the future as your business grows.</p>
            
            <p>Wishing you the best with your Amazon business!</p>
            
            <p>— The Conversion Club Team</p>
          </div>
          <div class="footer">
            <p>Keplo - Conversion Club</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: data.email, subject: 'Update on Your Conversion Club Application', html }, false);
}

interface CcApplicationWaitlistData {
  email: string;
  name: string;
  position: number;
}

export async function sendCcApplicationWaitlistEmail(data: CcApplicationWaitlistData): Promise<boolean> {
  console.log(`📧 Sending CC waitlist email to ${data.email} (position ${data.position})`);
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .position-badge { background: #2a2f34; padding: 20px; border-radius: 8px; margin: 15px 0; text-align: center; border: 1px solid #F5BE01; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">You're on the Waitlist!</h1>
          </div>
          <div class="content">
            <p>Hey ${data.name},</p>
            
            <p>Thanks for applying to <strong>Conversion Club</strong>. We love your application, but we're currently at capacity.</p>
            
            <p>You've been added to our waitlist:</p>
            
            <div class="position-badge">
              <p style="color: #F5BE01; font-size: 14px; margin: 0;">Your Position</p>
              <p style="color: #ffffff; font-size: 36px; font-weight: bold; margin: 5px 0;">#${data.position}</p>
            </div>
            
            <p>When a spot opens up, you'll be the first to know. We'll send you an invite link with 72 hours to claim it.</p>
            
            <p>Hang tight — your turn is coming!</p>
            
            <p>— The Conversion Club Team</p>
          </div>
          <div class="footer">
            <p>Keplo - Conversion Club</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: data.email, subject: "You're on the Conversion Club Waitlist!", html }, false);
}

interface CcWaitlistInviteData {
  email: string;
  name: string;
  signupUrl: string;
  expiresAt: Date;
}

export async function sendCcWaitlistInviteEmail(data: CcWaitlistInviteData): Promise<boolean> {
  console.log(`📧 Sending CC waitlist invite to ${data.email}`);
  
  const expiryStr = new Date(data.expiresAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0F1419; color: #ffffff; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F5BE01; color: #000000; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #1a1f24; padding: 30px; border: 1px solid #333; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 14px 28px; background: #F5BE01; color: #000000; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: bold; }
          .expiry-notice { background: #2a2f34; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #ef4444; }
          .footer { text-align: center; padding: 20px; color: #888; font-size: 14px; }
          p { line-height: 1.6; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">A Spot Just Opened Up!</h1>
          </div>
          <div class="content">
            <p>Hey ${data.name},</p>
            
            <p>A spot has opened up in <strong>Conversion Club</strong> and it's yours if you want it!</p>
            
            <p style="text-align: center;">
              <a href="${data.signupUrl}" class="button">Claim Your Spot Now</a>
            </p>
            
            <div class="expiry-notice">
              <strong>Act fast:</strong> This invite expires on ${expiryStr}. If you don't claim it, the spot will go to the next person on the waitlist.
            </div>
            
            <p>Don't miss out!</p>
            
            <p>— The Conversion Club Team</p>
          </div>
          <div class="footer">
            <p>Keplo - Conversion Club</p>
          </div>
        </div>
      </body>
    </html>
  `;

  return sendEmail({ to: data.email, subject: 'A Spot Just Opened Up in Conversion Club!', html }, false);
}
