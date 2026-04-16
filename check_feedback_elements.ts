import { db } from './server/db';
import { briefElements, designBriefs } from './shared/schema';
import { eq } from 'drizzle-orm';

async function checkFeedbackElements() {
  console.log('🔍 Checking Brief Elements for Feedback Testing\n');
  
  try {
    // Get all design briefs
    const briefs = await db
      .select()
      .from(designBriefs)
      .orderBy(designBriefs.id)
      .limit(5);
    
    console.log(`📚 Found ${briefs.length} recent briefs\n`);
    
    for (const brief of briefs) {
      console.log(`\n📋 Brief ID: ${brief.id}`);
      console.log(`   Title: ${brief.productTitle}`);
      console.log(`   ASIN: ${brief.asin}`);
      
      // Get elements for this brief
      const elements = await db
        .select()
        .from(briefElements)
        .where(eq(briefElements.briefId, brief.id));
      
      if (elements.length > 0) {
        console.log(`   Elements (${elements.length}):`);
        
        for (const element of elements) {
          console.log(`\n   🎯 Element ID: ${element.id}`);
          console.log(`      Type: ${element.elementType}`);
          console.log(`      Title: ${element.title}`);
          console.log(`      Has Direction: ${!!element.aiImageDirection}`);
          console.log(`      Direction Length: ${element.aiImageDirection?.length || 0} chars`);
          
          // Check element type values
          if (element.elementType === 'hero') {
            console.log(`      ✅ Hero Image Element - Should use specialized Hero prompt`);
          } else if (element.elementType === 'listing_image') {
            console.log(`      ✅ Listing Image Element - Should use specialized Listing prompt`);
          } else if (element.elementType === 'aplus_module') {
            console.log(`      ✅ A+ Content Element - Should use specialized A+ prompt`);
          } else {
            console.log(`      ⚠️ Unknown element type: "${element.elementType}" - Will use default prompt`);
          }
        }
      } else {
        console.log(`   No elements found for this brief`);
      }
    }
    
    console.log('\n\n✅ Check complete!');
    
  } catch (error) {
    console.error('❌ Error checking elements:', error);
  }
  
  process.exit(0);
}

checkFeedbackElements();