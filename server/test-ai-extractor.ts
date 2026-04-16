#!/usr/bin/env tsx

import { extractUpdatePayload } from './services/ai-payload-extractor';

// Test cases with various messy AI responses
const testCases = [
  {
    name: 'Clean JSON',
    input: {
      modifications: {
        target: 'listing-4',
        newDirection: 'Show product in dramatic lighting'
      }
    }
  },
  {
    name: 'Nested array structure (like user example)',
    input: [
      {
        response: [
          {
            success: true,
            message: 'Updated 1 element(s)',
            updatedElements: [
              {
                id: 11495,
                type: 'listing_image',
                newDirection: 'Create dynamic demonstration showing effortless installation'
              }
            ],
            briefId: 923,
            target: 'listing-5'
          }
        ]
      }
    ]
  },
  {
    name: 'Wrong element type (listing_image instead of listing)',
    input: {
      target: 'listing_image-3',
      newDirection: 'New creative direction here'
    }
  },
  {
    name: 'Deeply nested with modifications',
    input: {
      body: {
        modifications: {
          target: 'aplus-2',
          newDirection: 'Focus on premium materials and craftsmanship'
        }
      }
    }
  },
  {
    name: 'JSON string embedded in text',
    input: 'The AI responded with: {"target": "hero-1", "newDirection": "Emphasize luxury and exclusivity"}'
  },
  {
    name: 'Multiple nested responses',
    input: {
      response: {
        data: {
          items: [
            {
              updatedElements: [
                {
                  type: 'aplus_module',
                  position: 3,
                  newDirection: 'Highlight eco-friendly features'
                }
              ],
              target: 'all-aplus'
            }
          ]
        }
      }
    }
  },
  {
    name: 'Natural language fallback',
    input: 'Update listing image 4 to show "Product in use during travel"'
  },
  {
    name: 'Complex AI response with success wrapper',
    input: {
      success: true,
      response: {
        modifications: {
          target: 'all-listing',
          newDirection: 'Update all listing images with consistent branding'
        }
      }
    }
  },
  {
    name: 'AI confusion - uses database type',
    input: {
      type: 'listing_image',
      position: 2,
      newDirection: 'Show installation process step by step'
    }
  },
  {
    name: 'JSON code block in string',
    input: `Here's the update:
\`\`\`json
{
  "target": "listing-1",
  "newDirection": "Focus on problem-solving aspect"
}
\`\`\`
This should work now.`
  }
];

// Run tests
console.log('🧪 Testing AI Payload Extractor\n');
console.log('=' .repeat(80));

for (const testCase of testCases) {
  console.log(`\n📝 Test: ${testCase.name}`);
  console.log('-'.repeat(40));
  console.log('Input:', JSON.stringify(testCase.input, null, 2).substring(0, 200));
  
  const result = extractUpdatePayload(testCase.input);
  
  if (result.success) {
    console.log('✅ SUCCESS');
    console.log('  Target:', result.payload!.target);
    console.log('  Direction:', result.payload!.newDirection.substring(0, 50) + '...');
    if (result.warnings) {
      console.log('  ⚠️ Warnings:', result.warnings);
    }
  } else {
    console.log('❌ FAILED');
    console.log('  Error:', result.error);
    console.log('  Attempts:', result.attempts?.slice(0, 3).join(', '));
  }
}

console.log('\n' + '='.repeat(80));
console.log('✅ Testing complete!');