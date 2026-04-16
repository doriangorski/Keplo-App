#!/usr/bin/env node

/**
 * Standalone Webhook Server for External Access
 * Runs independently on port 8080 to handle Zapier requests
 * Bypasses Vite development server completely
 */

const express = require('express');
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');

// Configure Neon
neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL environment variable is required');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS for external access
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Simple user storage functions
async function getUserByEmail(email) {
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Database error getting user:', error);
    return null;
  }
}

async function createUser(userData) {
  try {
    const { email, firstName, lastName, isAiClubMember, tokens } = userData;
    const id = Date.now().toString();
    
    await pool.query(
      'INSERT INTO users (id, email, "firstName", "lastName", "isAiClubMember", tokens, "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [id, email, firstName || '', lastName || '', isAiClubMember || false, tokens || 0, new Date()]
    );
    
    return {
      id,
      email,
      firstName: firstName || '',
      lastName: lastName || '',
      isAiClubMember: isAiClubMember || false,
      tokens: tokens || 0
    };
  } catch (error) {
    console.error('Database error creating user:', error);
    throw error;
  }
}

async function updateUserAiClubStatus(userId, status) {
  try {
    await pool.query('UPDATE users SET "isAiClubMember" = $1 WHERE id = $2', [status, userId]);
  } catch (error) {
    console.error('Database error updating AI Club status:', error);
  }
}

async function updateUserTokens(userId, tokens) {
  try {
    await pool.query('UPDATE users SET tokens = $1 WHERE id = $2', [tokens, userId]);
  } catch (error) {
    console.error('Database error updating tokens:', error);
  }
}

// Main webhook endpoint
app.post('/ai-club-webhook', async (req, res) => {
  try {
    console.log('🎯 STANDALONE WEBHOOK RECEIVED');
    console.log('Body:', req.body);
    console.log('Headers:', req.headers);
    
    const { email, first_name, last_name } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }
    
    console.log(`Processing AI Club membership for: ${email}`);
    
    let user = await getUserByEmail(email);
    
    if (user) {
      console.log(`Updating existing user: ${email}`);
      await updateUserAiClubStatus(user.id, true);
      
      if (!user.isAiClubMember) {
        const currentTokens = user.tokens || 0;
        await updateUserTokens(user.id, currentTokens + 100);
        console.log(`Granted 100 tokens to existing user`);
      }
      
      user.isAiClubMember = true;
      user.tokens = (user.tokens || 0) + (user.isAiClubMember ? 0 : 100);
    } else {
      console.log(`Creating new AI Club user: ${email}`);
      
      const userData = {
        email: email.toLowerCase().trim(),
        firstName: first_name || '',
        lastName: last_name || '',
        isAiClubMember: true,
        tokens: 100
      };
      
      user = await createUser(userData);
      console.log(`Created user with ID: ${user.id}`);
    }
    
    console.log(`✅ Successfully processed ${email} - Tokens: ${user.tokens}`);
    
    res.json({
      success: true,
      message: 'AI Club membership processed successfully',
      userId: user.id,
      email: user.email,
      tokens: user.tokens,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({
      message: 'Processing failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'standalone-webhook-server',
    timestamp: new Date().toISOString(),
    endpoints: {
      webhook: '/ai-club-webhook (POST)',
      health: '/health (GET)'
    }
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Standalone Webhook Server Running',
    timestamp: new Date().toISOString(),
    endpoints: {
      webhook: 'POST /ai-club-webhook',
      health: 'GET /health'
    }
  });
});

const PORT = process.env.WEBHOOK_PORT || 8080;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Standalone webhook server running on port ${PORT}`);
  console.log(`External URL: https://keplo-analytics.replit.app:${PORT}/ai-club-webhook`);
  console.log('Ready to receive Zapier requests');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully');
  process.exit(0);
});