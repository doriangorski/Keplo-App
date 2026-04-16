/**
 * Standalone Webhook Server for External Access
 * Runs on port 3001 to bypass Vite development server routing issues
 */

import express from 'express';
import { storage } from './server/storage.js';

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: false }));

// CORS for external access
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'Webhook Server'
  });
});

// Main AI Club webhook endpoint
app.post('/ai-club-webhook', async (req, res) => {
  try {
    console.log('WEBHOOK SERVER: AI Club request received:', req.body);
    
    const { email, first_name, last_name } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    
    console.log(`WEBHOOK SERVER: Processing AI Club membership for: ${email}`);
    
    // Check if user already exists
    let user = await storage.getUserByEmail(email);
    
    if (user) {
      // Update existing user to AI Club member
      console.log(`WEBHOOK SERVER: Updating existing user ${email} to AI Club member`);
      await storage.updateUserAiClubStatus(user.id, true);
      
      // Add 100 tokens if they don't already have AI Club benefits
      if (!user.isAiClubMember) {
        const currentTokens = user.tokens || 0;
        await storage.updateUserTokens(user.id, currentTokens + 100);
        console.log(`WEBHOOK SERVER: Added 100 tokens to existing user ${email}`);
      }
    } else {
      // Create new AI Club user
      console.log(`WEBHOOK SERVER: Creating new AI Club user: ${email}`);
      const userData = {
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        tokens: 100,
        stripeCustomerId: null
      };
      
      user = await storage.createUser(userData);
      console.log(`WEBHOOK SERVER: Created new AI Club user with ID: ${user.id}`);
    }
    
    res.json({ 
      success: true, 
      message: 'AI Club membership processed successfully',
      userId: user.id,
      email: user.email,
      tokens: user.tokens,
      server: 'webhook-server'
    });
    
  } catch (error) {
    console.error('WEBHOOK SERVER: Error processing AI Club membership:', error);
    res.status(500).json({ message: 'Failed to process AI Club membership' });
  }
});

// Alternative endpoints for different webhook providers
app.post('/webhook', async (req, res) => {
  // Forward to main AI Club handler
  req.url = '/ai-club-webhook';
  app._router.handle(req, res);
});

app.post('/zapier', async (req, res) => {
  // Forward to main AI Club handler
  req.url = '/ai-club-webhook';
  app._router.handle(req, res);
});

// Start webhook server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Webhook Server running on port ${PORT}`);
  console.log(`External URL: https://keplo-analytics.replit.app:${PORT}/ai-club-webhook`);
});

export default app;