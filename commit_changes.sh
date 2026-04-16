#!/bin/bash

# Clean up git lock file if it exists
if [ -f .git/index.lock ]; then
    rm -f .git/index.lock
fi

# Add all changes
git add .

# Commit with descriptive message
git commit -m "Add comprehensive analysis completion email system and token warnings

Features added:
- Professional SendGrid-powered email notifications when analyses complete
- HTML emails with gradient header, product info, and 7-section overview
- Direct dashboard links with analysis ID and completion timestamp
- Comprehensive token warning system with tiered alerts
- Out-of-tokens warnings with purchase prompts
- Low-token alerts (5 or fewer credits)
- Very-low-token warnings (2 or fewer credits)
- Enhanced bulk analysis modal with detailed credit requirements
- Visual progress bar color coding based on token levels
- Integrated email notifications with sequential analysis processor
- Automatic email sending for both primary and fallback completion paths

Technical improvements:
- Added sendAnalysisCompletionEmail function with responsive HTML design
- Enhanced SequentialAnalysisProcessor with email notification integration
- Token state calculations (isOutOfTokens, isLowOnTokens, isVeryLowOnTokens)
- Improved error messaging for insufficient credits
- Professional branded email templates with Keplo styling"