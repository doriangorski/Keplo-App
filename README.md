# Keplo Content Planner

## Overview

Keplo Content Planner is a comprehensive Amazon product intelligence platform that transforms raw e-commerce data into actionable business insights through AI-powered review analysis and strategic intelligence generation. The platform provides sellers with deep customer insights, optimization recommendations, and content strategies to improve their Amazon listings.

## Core Features

### 🔍 7-Section Analysis Dashboard
- **Review Analysis**: Comprehensive review intelligence with sentiment analysis, buy reasons, and critical issues
- **Raw Reviews**: Access to 100+ authentic customer reviews with ratings and feedback
- **Priority Actions**: Actionable improvements with impact scores and implementation guidance
- **Deep Research**: Strategic intelligence including purchase barriers and marketing opportunities
- **Content Plan**: Listing optimization strategies, title recommendations, and A+ content modules
- **Demographics**: Customer segment analysis with psychographic profiles
- **Rufus Analysis**: AI accuracy assessment and competitive intelligence

### 🚀 Advanced Functionality
- **Multi-ASIN Upload**: Bulk analysis feature for multiple products simultaneously
- **Real-time Processing**: Sequential N8N workflow integration with immediate status updates
- **Stripe Integration**: Token-based payment system with tiered pricing
- **Admin Dashboard**: Complete user management, analytics, and error reporting system
- **Mobile-First Design**: Responsive interface optimized for all devices

## Technology Stack

### Frontend
- **React 18** with TypeScript for type-safe development
- **Vite** for fast development and optimized builds
- **TanStack Query** for server state management and caching
- **Tailwind CSS** with shadcn/ui components for modern UI
- **Wouter** for lightweight client-side routing

### Backend
- **Express.js** with TypeScript for robust API development
- **PostgreSQL** with Drizzle ORM for type-safe database operations
- **Replit Auth** via OpenID Connect for secure authentication
- **N8N Integration** for AI-powered analysis workflows

### External Services
- **Stripe** for payment processing and subscription management
- **SendGrid** for transactional email delivery
- **Mailchimp** for marketing automation and user engagement
- **OpenAI** for AI-powered content analysis and chatbot functionality

## Mailchimp Integration Details

### Overview
The platform features comprehensive Mailchimp integration for automated user onboarding, segmentation, and marketing campaigns. All new users are automatically added to the Mailchimp mailing list with appropriate tags for targeted communication.

### Implementation Architecture

#### 1. Service Layer (`server/mailchimp.ts`)
```typescript
// Automatic signup processing with error handling
export async function addUserToMailchimp(email: string, isAIClub: boolean): Promise<boolean>
```

#### 2. Integration Points
- **User Registration**: Automatic list addition during account creation
- **AI Club Detection**: Special tagging for premium members
- **Async Processing**: Non-blocking operations that don't impact user experience

#### 3. User Segmentation
```typescript
const tags = [
  "Keplo User",
  ...(isAIClub ? ["AI Club Member"] : [])
];
```

### Configuration Requirements

#### Environment Variables
```bash
MAILCHIMP_API_KEY=your_mailchimp_api_key
MAILCHIMP_LIST_ID=your_mailchimp_list_id
```

#### API Key Setup
1. Log into your Mailchimp account
2. Navigate to Account → Extras → API Keys
3. Generate a new API key
4. Copy the key to your environment variables

#### List ID Configuration
1. Go to Audience → All contacts
2. Click on Settings → Audience name and defaults
3. Find your Audience ID (List ID)
4. Add to environment variables

### User Journey & Automation

#### New User Registration
1. **Account Creation**: User completes Replit Auth flow
2. **Email Detection**: System identifies if user is AI Club member
3. **Automatic Addition**: User added to Mailchimp with appropriate tags
4. **Welcome Series**: Triggered based on membership status

#### Segmentation Strategy
- **Keplo User**: All platform users for general updates
- **AI Club Member**: Premium users for exclusive content and features
- **Geographic Segmentation**: Based on marketplace preferences
- **Engagement Tracking**: Analysis completion rates and feature usage

### Campaign Types

#### Welcome Series
- **Day 0**: Welcome email with platform overview
- **Day 3**: Feature highlights and first analysis guide
- **Day 7**: Success stories and optimization tips
- **Day 14**: Advanced features and AI Club benefits

#### Product Updates
- **Feature Announcements**: New dashboard sections and tools
- **Analysis Insights**: Weekly optimization tips and trends
- **Case Studies**: Success stories from platform users

#### Retention Campaigns
- **Re-engagement**: For inactive users
- **Upgrade Prompts**: AI Club conversion for regular users
- **Feedback Requests**: User experience surveys

### Error Handling & Monitoring

#### Graceful Degradation
```typescript
// Non-blocking error handling
try {
  await addUserToMailchimp(email, isAIClub);
} catch (error) {
  console.error('Mailchimp error:', error);
  // User registration continues normally
}
```

#### Monitoring Points
- **API Rate Limits**: Mailchimp API call tracking
- **Failed Additions**: Error logging and retry mechanisms
- **List Growth**: Automatic subscriber count monitoring

### Testing & Validation

#### Test Integration
```javascript
// Test script: test_mailchimp_integration.js
async function testMailchimpIntegration() {
  // Validates API connectivity and list addition
}
```

#### Validation Checklist
- [ ] API key authentication successful
- [ ] List ID correctly configured
- [ ] Tags applied accurately
- [ ] Error handling working
- [ ] Async processing non-blocking

### Best Practices

#### Data Privacy
- **GDPR Compliance**: Explicit consent for EU users
- **Opt-out Options**: Easy unsubscribe mechanisms
- **Data Minimization**: Only essential information collected

#### Performance Optimization
- **Async Operations**: Non-blocking user experience
- **Batch Processing**: Efficient API usage for bulk operations
- **Caching**: Reduced API calls through intelligent caching

#### Content Strategy
- **Personalization**: Segment-specific messaging
- **Value-First**: Educational content over promotional
- **Mobile Optimization**: Responsive email templates

## Installation & Setup

### Prerequisites
- Node.js 20+ with npm
- PostgreSQL database (Neon recommended)
- Required API keys (Stripe, SendGrid, Mailchimp, OpenAI)

### Environment Configuration
```bash
# Database
DATABASE_URL=postgresql://...

# Authentication
SESSION_SECRET=your_session_secret

# Payment Processing
STRIPE_SECRET_KEY=sk_...
VITE_STRIPE_PUBLIC_KEY=pk_...

# Email Services
SENDGRID_API_KEY=your_sendgrid_key

# Marketing Automation
MAILCHIMP_API_KEY=your_mailchimp_key
MAILCHIMP_LIST_ID=your_list_id

# AI Services
OPENAI_API_KEY=your_openai_key
```

### Development Setup
```bash
# Install dependencies
npm install

# Initialize database
npm run db:push

# Start development server
npm run dev
```

### Zapier Webhook Development
The Vite dev server blocks external webhook requests during development. Use the standalone webhook server to test Zapier integrations locally:

```bash
# Start standalone webhook server (port 3001)
node webhook-server.js
```

This enables external access to `/ai-club-webhook` endpoint for Zapier Stan Store integration testing.

### Production Deployment
```bash
# Build application
npm run build

# Start production server
npm run start
```

## API Documentation

### Authentication Endpoints
- `GET /api/auth/user` - Get current user
- `GET /api/login` - Initiate login flow
- `GET /api/logout` - User logout

### Analysis Endpoints
- `GET /api/analyses` - List user analyses
- `POST /api/analyses` - Create new analysis
- `GET /api/analyses/:id` - Get analysis details
- `DELETE /api/analyses/:id` - Delete analysis

### Webhook Endpoints
- `POST /api/webhook/processed` - N8N analysis results

### Payment Endpoints
- `POST /api/create-payment-intent` - Stripe payment processing
- `GET /api/payments/history` - Payment history

### Admin Endpoints
- `GET /api/admin/users` - User management
- `GET /api/admin/analytics` - Platform analytics
- `POST /api/admin/error-reports` - Error reporting

## Contributing

### Development Guidelines
- Follow TypeScript best practices
- Use ESLint and Prettier for code formatting
- Write comprehensive tests for new features
- Update documentation for API changes

### Git Workflow
```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Commit changes
git commit -m "feat: your feature description"

# Push and create PR
git push origin feature/your-feature-name
```

## Support & Documentation

### Resources
- [Replit.md](./replit.md) - Project architecture and changelog
- [N8N Integration Guide](./N8N_SEQUENTIAL_INTEGRATION_GUIDE.md) - Workflow setup
- [Testing Guide](./TESTING_GUIDE.md) - QA procedures

### Contact
For technical support or feature requests, please create an issue in the repository or contact the development team.

---

**Keplo Content Planner** - Transforming Amazon seller intelligence through AI-powered analytics and strategic insights.