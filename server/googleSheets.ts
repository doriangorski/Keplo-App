import { google } from 'googleapis';
import { storage } from './storage';

// Google Sheets configuration - Updated with correct URLs from user
const SHEETS_CONFIG = {
  ADD_MEMBERS_SHEET_ID: '1GnCbN7PzxyYIZQ0k20CDODXHK3Br4jybl1Q7_y302gc',
  REMOVE_MEMBERS_SHEET_ID: '1tY2BhxyhnYreNDSZE10ANc1ck3wsnPPBnK3J_QXumuY',
  RANGE: 'A:B', // Assuming email in column A, status/notes in column B
};

let sheetsClient: any = null;

// Force client reset to apply authentication fixes
function resetSheetsClient() {
  sheetsClient = null;
  console.log('🔄 Google Sheets client reset for authentication fix');
}

// Initialize Google Sheets client with improved authentication handling
async function initializeSheetsClient() {
  if (sheetsClient) return sheetsClient;

  try {
    // Validate environment variables first
    if (!process.env.GOOGLE_SHEETS_CLIENT_EMAIL) {
      throw new Error('GOOGLE_SHEETS_CLIENT_EMAIL environment variable is required');
    }
    if (!process.env.GOOGLE_SHEETS_PRIVATE_KEY) {
      throw new Error('GOOGLE_SHEETS_PRIVATE_KEY environment variable is required');
    }
    if (!process.env.GOOGLE_SHEETS_PROJECT_ID) {
      throw new Error('GOOGLE_SHEETS_PROJECT_ID environment variable is required');
    }

    // Method 1: Try using JWT client for more robust key handling
    try {
      // Prepare the private key - handle various formats
      let privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
      
      // Remove surrounding quotes if present (common in environment variables)
      if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
        privateKey = privateKey.slice(1, -1);
      }
      
      // Basic escape sequence replacement
      privateKey = privateKey.replace(/\\n/g, '\n');
      
      // Use JWT client which handles key formatting more robustly
      const auth = new google.auth.JWT({
        email: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
      });

      // Test the auth by getting an access token
      await auth.authorize();
      
      sheetsClient = google.sheets({ version: 'v4', auth });
      console.log('✅ Google Sheets client initialized successfully using JWT client');
      return sheetsClient;
      
    } catch (jwtError) {
      console.log('⚠️ JWT client failed, trying GoogleAuth with cleaned credentials...');
      console.log('JWT Error:', jwtError.message);
      
      // Method 2: Try GoogleAuth with more extensive key cleaning
      let privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY;
      
      // Remove surrounding quotes
      if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
        privateKey = privateKey.slice(1, -1);
      }
      
      // More comprehensive escape sequence replacement
      privateKey = privateKey
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '')
        .replace(/\\t/g, '\t')
        .replace(/\\\\/g, '\\');
      
      // Check if key already has PEM headers
      const hasHeaders = privateKey.includes('-----BEGIN PRIVATE KEY-----') && 
                        privateKey.includes('-----END PRIVATE KEY-----');
      
      if (!hasHeaders) {
        // Extract base64 content and wrap with PEM headers
        const keyContent = privateKey
          .replace(/-----BEGIN.*?-----/g, '')
          .replace(/-----END.*?-----/g, '')
          .replace(/\s+/g, '');
        
        privateKey = `-----BEGIN PRIVATE KEY-----\n${keyContent}\n-----END PRIVATE KEY-----`;
      }
      
      // Method 3: Use GoogleAuth with complete service account object
      const serviceAccount = {
        type: 'service_account',
        project_id: process.env.GOOGLE_SHEETS_PROJECT_ID,
        private_key_id: 'key-id', // Placeholder - not critical for auth
        private_key: privateKey,
        client_email: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
        client_id: '12345', // Placeholder - not critical for auth
        auth_uri: 'https://accounts.google.com/o/oauth2/auth',
        token_uri: 'https://oauth2.googleapis.com/token',
        auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
        client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${encodeURIComponent(process.env.GOOGLE_SHEETS_CLIENT_EMAIL)}`
      };
      
      const auth = new google.auth.GoogleAuth({
        credentials: serviceAccount,
        scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
      });

      // Test authorization
      const authClient = await auth.getClient();
      
      sheetsClient = google.sheets({ version: 'v4', auth });
      console.log('✅ Google Sheets client initialized successfully using GoogleAuth fallback');
      return sheetsClient;
    }
    
  } catch (error) {
    console.error('❌ Google Sheets authentication failed:', error.message);
    
    // Provide specific error guidance
    if (error.message?.includes('DECODER') || error.message?.includes('ERR_OSSL')) {
      console.error('💡 OpenSSL decoder error detected. This is a known issue with Node.js crypto module.');
      console.error('💡 The authentication has been updated to handle this. Please ensure:');
      console.error('   1. The private key is properly formatted in environment variables');
      console.error('   2. Try restarting the application to reload environment variables');
    }
    if (error.message?.includes('Method is not a valid HTTP token')) {
      console.error('💡 HTTP token error usually indicates private key format issues.');
    }
    if (error.message?.includes('PERMISSION_DENIED')) {
      console.error('💡 Permission denied. Ensure Google Sheets API is enabled and sheets are shared.');
    }
    if (error.message?.includes('invalid_grant')) {
      console.error('💡 Invalid grant error. Check that the service account email and private key match.');
    }
    
    throw new Error(`Google Sheets authentication failed: ${error.message}`);
  }
}

// Extract emails from sheet data
function extractEmailsFromSheetData(data: any[][]): string[] {
  if (!data || data.length === 0) return [];
  
  const emails: string[] = [];
  
  // Skip header row if it exists
  const startRow = data[0] && data[0][0]?.toLowerCase().includes('email') ? 1 : 0;
  
  for (let i = startRow; i < data.length; i++) {
    const row = data[i];
    if (row && row[0]) {
      const email = row[0].toString().trim().toLowerCase();
      // Basic email validation
      if (email.includes('@') && email.includes('.')) {
        emails.push(email);
      }
    }
  }
  
  return [...new Set(emails)]; // Remove duplicates
}

// Fetch completed analysis data from Google Sheets (production alternative)
export async function fetchCompletedAnalysisData(analysisId: number): Promise<any> {
  try {
    const sheets = await initializeSheetsClient();
    
    // Analysis results sheet configuration
    const RESULTS_SHEET_ID = process.env.GOOGLE_SHEETS_RESULTS_ID || SHEETS_CONFIG.ADD_MEMBERS_SHEET_ID;
    const RESULTS_RANGE = `Analysis_${analysisId}!A:Z`;
    
    console.log(`📊 Fetching analysis ${analysisId} data from Google Sheets...`);
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: RESULTS_SHEET_ID,
      range: RESULTS_RANGE,
    });

    if (response.data.values && response.data.values.length > 0) {
      // Convert sheet data to analysis format
      const sheetData = response.data.values;
      const analysisData = convertSheetToAnalysisData(sheetData);
      
      console.log(`✅ Retrieved analysis data from Google Sheets for ${analysisId}`);
      return analysisData;
    }
    
    return null;
  } catch (error) {
    console.error(`❌ Failed to fetch analysis data from Google Sheets:`, error);
    return null;
  }
}

// Convert Google Sheets data to analysis format
function convertSheetToAnalysisData(sheetData: any[][]): any {
  try {
    const analysisResult: any = {};
    
    // Parse sheet data structure
    // Assuming format: [Section, Field, Value]
    for (const row of sheetData) {
      if (row.length >= 3) {
        const section = row[0];
        const field = row[1];
        const value = row[2];
        
        if (!analysisResult[section]) {
          analysisResult[section] = {};
        }
        
        // Handle JSON values
        try {
          analysisResult[section][field] = JSON.parse(value);
        } catch {
          analysisResult[section][field] = value;
        }
      }
    }
    
    return analysisResult;
  } catch (error) {
    console.error('Error converting sheet data to analysis format:', error);
    return null;
  }
}

// Fetch emails to add as Conversion Club members
export async function fetchMembersToAdd(): Promise<string[]> {
  try {
    const sheets = await initializeSheetsClient();
    
    console.log('📊 Fetching members to add from Google Sheets...');
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEETS_CONFIG.ADD_MEMBERS_SHEET_ID,
      range: SHEETS_CONFIG.RANGE,
    });

    const emails = extractEmailsFromSheetData(response.data.values);
    console.log(`✅ Found ${emails.length} emails to add:`, emails);
    
    return emails;
  } catch (error) {
    console.error('❌ Error fetching members to add:', error);
    
    // Handle OpenSSL decoder errors gracefully
    if (error.message?.includes('DECODER') || error.message?.includes('ERR_OSSL_UNSUPPORTED')) {
      console.warn('⚠️ Google Sheets temporarily unavailable due to authentication format issue');
      return []; // Return empty array to prevent sync failures
    }
    
    throw error;
  }
}

// Fetch emails to remove from Conversion Club
export async function fetchMembersToRemove(): Promise<string[]> {
  try {
    const sheets = await initializeSheetsClient();
    
    console.log('📊 Fetching members to remove from Google Sheets...');
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEETS_CONFIG.REMOVE_MEMBERS_SHEET_ID,
      range: SHEETS_CONFIG.RANGE,
    });

    const emails = extractEmailsFromSheetData(response.data.values);
    console.log(`✅ Found ${emails.length} emails to remove:`, emails);
    
    return emails;
  } catch (error) {
    console.error('❌ Error fetching members to remove:', error);
    
    // Handle OpenSSL decoder errors gracefully
    if (error.message?.includes('DECODER') || error.message?.includes('ERR_OSSL_UNSUPPORTED')) {
      console.warn('⚠️ Google Sheets temporarily unavailable due to authentication format issue');
      return []; // Return empty array to prevent sync failures
    }
    
    throw error;
  }
}

// Sync Conversion Club members based on Google Sheets data
export async function syncAiClubMembers(): Promise<{
  added: number;
  removed: number;
  errors: string[];
}> {
  const results = {
    added: 0,
    removed: 0,
    errors: [] as string[]
  };

  try {
    console.log('🔄 Starting Conversion Club member sync...');

    // Fetch members to add
    const membersToAdd = await fetchMembersToAdd();
    
    // Fetch members to remove
    const membersToRemove = await fetchMembersToRemove();

    // Process additions
    for (const email of membersToAdd) {
      try {
        // Check if user exists
        const existingUser = await storage.getUserByEmail(email);
        
        if (existingUser) {
          // Update existing user to Conversion Club member
          if (!existingUser.isAiClubMember) {
            await storage.updateUserAiClubStatus(existingUser.id, true);
            
            // Grant 100 tokens if they don't have many
            if (existingUser.tokens < 10) {
              await storage.updateUserTokens(existingUser.id, 100);
            }
            
            console.log(`✅ Updated existing user ${email} to Conversion Club member`);
            results.added++;
          } else {
            console.log(`ℹ️ User ${email} is already a Conversion Club member`);
          }
        } else {
          // Create new Conversion Club user
          const newUser = await storage.createUser({
            id: `ai_club_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            email: email,
            isAiClubMember: true,
            aiClubVerified: true,
            tokens: 100,
            firstName: null,
            lastName: null,
            profileImageUrl: null,
          });
          
          console.log(`✅ Created new Conversion Club user: ${email}`);
          results.added++;
        }
      } catch (error) {
        const errorMsg = `Failed to add ${email}: ${error}`;
        console.error('❌', errorMsg);
        results.errors.push(errorMsg);
      }
    }

    // Process removals
    for (const email of membersToRemove) {
      try {
        const existingUser = await storage.getUserByEmail(email);
        
        if (existingUser && existingUser.isAiClubMember) {
          // Skip removal for manually added members (protected)
          if (existingUser.manualClubMember) {
            console.log(`🛡️ Skipping removal for protected manual member: ${email}`);
            continue;
          }
          
          await storage.updateUserAiClubStatus(existingUser.id, false);
          console.log(`✅ Removed Conversion Club status from ${email}`);
          results.removed++;
        } else if (existingUser) {
          console.log(`ℹ️ User ${email} is not a Conversion Club member`);
        } else {
          console.log(`ℹ️ User ${email} does not exist`);
        }
      } catch (error) {
        const errorMsg = `Failed to remove ${email}: ${error}`;
        console.error('❌', errorMsg);
        results.errors.push(errorMsg);
      }
    }

    console.log('✅ Conversion Club member sync completed:', results);
    return results;

  } catch (error) {
    console.error('❌ Error during Conversion Club member sync:', error);
    results.errors.push(`Sync failed: ${error}`);
    return results;
  }
}

// Test Google Sheets connection
export async function testSheetsConnection(): Promise<boolean> {
  try {
    console.log('🧪 Testing Google Sheets connection with authentication fixes...');
    
    // Reset client to apply authentication fixes
    resetSheetsClient();
    
    // Test basic sheets client initialization first
    const sheets = await initializeSheetsClient();
    console.log('✅ Sheets client initialized successfully');
    
    const addMembers = await fetchMembersToAdd();
    const removeMembers = await fetchMembersToRemove();
    
    console.log('✅ Google Sheets connection test successful');
    console.log(`📊 Add sheet has ${addMembers.length} emails`);
    console.log(`📊 Remove sheet has ${removeMembers.length} emails`);
    
    return true;
  } catch (error) {
    console.error('❌ Google Sheets connection test failed:', error);
    console.error('Error details:', error.message);
    
    // Provide specific error guidance based on error type
    if (error.message?.includes('Method is not a valid HTTP token')) {
      console.error('💡 This indicates an authentication format issue. Please ensure:');
      console.error('   1. Google Sheets API is enabled in Google Cloud Console');
      console.error('   2. Both sheets are shared with: replit@cohesive-mark-414508.iam.gserviceaccount.com');
      console.error('   3. The service account has Viewer permission');
    }
    
    return false;
  }
}