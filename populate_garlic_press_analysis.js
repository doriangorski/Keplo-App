// Script to populate the Garlic Press analysis with complete N8N transformed data
import { db } from './server/db.ts';
import { analyses } from './shared/schema.ts';

const completeAnalysisData = {
  "asin": "B07N7KFHVH",
  "title": "Zulay Kitchen Premium Garlic Press Set - Rust Proof & Dishwasher Safe Professional Garlic Mincer Tool - Easy-Squeeze, Easy-Clean with Soft, Ergonomic Handle - Silicone Garlic Peeler & Brush (Silver)",
  "mainImageUrl": "https://m.media-amazon.com/images/I/41HDgv9KNTL.jpg",
  "price": "$8.99",
  "rating": 4.5,
  "description": "No description",
  "keyPoints": [
    "SIMPLE TO USE & BUILT TO LAST: Our premium quality garlic chopper is constructed from food-grade, rust-resistant materials meant to be among your favorite kitchen gadgets for years to come. This garlic and ginger mincer is designed with built-in studs to extract more paste within seconds. It is great for both professional and home kitchens.",
    "PEEL AND CRUSH EFFORTLESSLY: No more strong garlic odor or sticky residue lingering on your hands, as our silicone peeler does the job for you. Insert a clove inside the silicone and roll the sleeve vigorously over the counter with your palm to get the skin off the clove. Then use the ergonomic handle of the garlic mincer to crush cloves in one go by applying minimal effort.",
    "EASY TO CLEAN: Simply rinse your garlic and ginger press tool under running water and use the included cleaning brush to get rid of any garlic bits or place it in the dishwasher for a quick clean up. We recommend rinsing the garlic crusher right after use to avoid residual pulp and fibers hardening up.",
    "MULTI-PURPOSE TOOL: Don't have a mortar and pestle? Fill the garlic mincer tool with coriander seeds, cumin seeds, or peppercorns when any recipe calls for \"freshly cracked\" or \"coarsely ground\" seeds. This garlic presser can also be used as a ginger press tool or to crush onions or nuts. Simply fill the chamber and squeeze to crush.",
    "HASSLE-FREE, ZULAY GUARANTEE: We love and take pride in our ginger and garlic press and back this up with a lifetime warranty. We offer an incredible value at a moderate price and are confident that you'll love our garlic grinder! PROP 65 WARNING: This product may contain chemical(s) known to the State of California to cause cancer, birth defects and/or other reproductive harm."
  ],
  "bsr": [
    {
      "node_id": "678518011",
      "name": "Garlic Presses",
      "rank": 1,
      "level": -1
    },
    {
      "node_id": "-1",
      "name": "Kitchen & Dining",
      "rank": 376,
      "level": 1
    }
  ],
  "revenue": {
    "low": 2016,
    "high": 2240
  },
  "reviewAnalysis": {
    "totalReviewsAnalyzed": 100,
    "averageRating": "3.67",
    "commonComplaints": [
      {
        "complaint": "Product breaks/deforms after few months of use",
        "mention_count": 18,
        "severity": "Critical",
        "example_quote": "It did not last very long",
        "review_ids": [
          "R3AA8O5GDC6DRH", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "RYS0Z60GUTAEW",
          "R3R9ICTUBLJX3V", "R3EHI177J9HAXH", "R2YQQJSOGSNA38", "R3T3XB99S40GMV",
          "R2JHENN83Y3RRZ", "R1CI0U75CHJZQO", "R1CQWD8SNUC3FC", "RIWI8FN81ME13",
          "R2TUMVS1HSB39G", "R252YO6A0PI7Q3", "R2NCG0WQPP31UV", "R29S9ZN3BB8A3B",
          "R3H7HFAYJXLKTE", "R13HPEV8D43NO1"
        ]
      },
      {
        "complaint": "Handle parts/inserts fall off",
        "mention_count": 8,
        "severity": "Major",
        "example_quote": "The plastic from the handles fell off too",
        "review_ids": [
          "R3AA8O5GDC6DRH", "R22UWVBYRNM82N", "R3EHI177J9HAXH", "R3QRMOF6GH3Y3S",
          "RV77SBMDF3PHP", "R2L4B4J1Z2UW", "RSAGE6JIE25EU", "R3AX4JMJ2NCN4T"
        ]
      },
      {
        "complaint": "Hard to clean",
        "mention_count": 7,
        "severity": "Minor",
        "example_quote": "Also it's very hard to clean and not convenient",
        "review_ids": [
          "R3AA8O5GDC6DRH", "R1TPTJPG4VVJZK", "R20A2FOS1N7TGS", "R1KB6RLAJSMPD1",
          "R9BDDYGC08TE2", "R24DTNDUAA384B", "R15A537UGJ6RAI"
        ]
      },
      {
        "complaint": "Bowl/cup deforms into oval shape",
        "mention_count": 6,
        "severity": "Critical",
        "example_quote": "cup part where you place the cloves is distorted",
        "review_ids": [
          "R2YQQJSOGSNA38", "R1CI0U75CHJZQO", "R2DR6IGDVAZ2N7", 
          "RXG9OUVUQX7QE", "R2I9ZVHI25CXWQ", "R3H7HFAYJXLKTE"
        ]
      },
      {
        "complaint": "Coating/finish peels off",
        "mention_count": 5,
        "severity": "Major",
        "example_quote": "silver finish where the garlic cloves go started",
        "review_ids": [
          "R256H838VP8QAT", "R2NCG0WQPP31UV", "R2I9ZVHI25CXWQ", 
          "R20A2FOS1N7TGS", "R24DTNDUAA384B"
        ]
      }
    ],
    "usagePatterns": [
      {
        "usage_type": "Regular/daily cooking use",
        "mention_count": 12,
        "user_segment": "Home cooks who use fresh garlic frequently",
        "example_quote": "I use it regularly",
        "review_ids": [
          "R3GSCHWH4Q4YJI", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "R3NV1ZG935Y3RM",
          "RYS0Z60GUTAEW", "R1BKOFYE6OEMG0", "R1G79CGSRWEBG9", "R183314NLHDBTR",
          "R10VV51LRSF44J", "R239DX9KY6FTJ3", "R2DR6IGDVAZ2N7", "R3K4X0X2D1DEY9"
        ]
      },
      {
        "usage_type": "Alternative use for juicing key limes",
        "mention_count": 1,
        "user_segment": "Creative cooks finding alternative uses",
        "example_quote": "perfect for juicing key limes",
        "review_ids": ["R149R3X9635U38"]
      },
      {
        "usage_type": "Processing multiple garlic cloves at once",
        "mention_count": 8,
        "user_segment": "Cooks who need efficiency in garlic preparation",
        "example_quote": "maybe 1 large garlic at a time",
        "review_ids": [
          "R1MX8TXEZVBSJ9", "R34Q9Q67EOMHH5", "R3MILQJP3VB8BH", "R1G79CGSRWEBG9",
          "R183314NLHDBTR", "R10VV51LRSF44J", "RJAZJDEETRV6N", "R3HXSG7ANCS7LT"
        ]
      }
    ],
    "purchaseReasons": [
      {
        "reason": "High quality, sturdy construction that feels solid and well-made",
        "mention_count": 45,
        "customer_type": "new",
        "example_quote": "Good quality item. Solid feel.",
        "review_ids": [
          "R1QQ0BO18IJH1O", "R3GSCHWH4Q4YJI", "R2NWW23O4ERCDV", "R1TPTJPG4VVJZK",
          "R34Q9Q67EOMHH5", "R2N3F6BLLU55B4", "R3MILQJP3VB8BH", "R3NV1ZG935Y3RM",
          "R17OABOXDWRVXP", "RV77SBMDF3PHP", "R1G79CGSRWEBG9", "R333OBHBYNIPC8",
          "R239DX9KY6FTJ3", "R1BKOFYE6OEMG0", "R2YQQJSOGSNA38", "RN3W2W0YX2PMY",
          "RJAZJDEETRV6N", "R3N5TNVWM73OT5", "R149R3X9635U38", "R3HD1EKXQC79DF",
          "R16G5CADH44DO1", "R2MLKDIMNGC7UR", "R1LWZOO1GMH9FR", "R252YO6A0PI7Q3",
          "R15A537UGJ6RAI", "R2HPSAE629YFOR", "RLD2C12V7SRX", "RWEAWENLY2CAY",
          "R14CNLDI97K5KJ", "R1ZDOX35WIHYEA", "R1QP8UZUQ17RX5"
        ]
      },
      {
        "reason": "Ease of use and effectiveness in pressing garlic",
        "mention_count": 38,
        "customer_type": "new",
        "example_quote": "Arrived quickly and works very well",
        "review_ids": [
          "R2NWW23O4ERCDV", "R34Q9Q67EOMHH5", "R3MILQJP3VB8BH", "RYS0Z60GUTAEW",
          "R1G79CGSRWEBG9", "RT7GTD76TCQX4", "R183314NLHDBTR", "RV77SBMDF3PHP",
          "R10VV51LRSF44J", "R333OBHBYNIPC8", "R239DX9KY6FTJ3", "R1BKOFYE6OEMG0",
          "R3K4X0X2D1DEY9", "R3HD1EKXQC79DF", "R2Y58OKHQYIEKI", "R2OUIIPNJD05IL",
          "R9NRIL58OO20O", "R16G5CADH44DO1", "R3HXSG7ANCS7LT", "R3LQSWS0D5R5Y",
          "R1P1KLBDM9ZMF6", "R1Z8GPVY9UJXAZ"
        ]
      },
      {
        "reason": "Good value for money and affordable price",
        "mention_count": 15,
        "customer_type": "new",
        "example_quote": "Good buy",
        "review_ids": [
          "R1QQ0BO18IJH1O", "R183314NLHDBTR", "R2KFJOCL9WDPZZ", 
          "RV77SBMDF3PHP", "R10VV51LRSF44J", "R1LWZOO1GMH9FR", "R24J6RIHMLPSLZ"
        ]
      }
    ],
    "desiredFeatures": [
      {
        "feature": "Larger bowl/capacity to hold multiple garlic cloves",
        "mention_count": 5,
        "priority": "High",
        "benefit": "Saves time by processing more garlic at once without multiple pressings",
        "review_ids": [
          "R1MX8TXEZVBSJ9", "R10VV51LRSF44J", "R27TKIQBG8NTUS", 
          "RXG9OUVUQX7QE", "R3HXSG7ANCS7LT"
        ]
      },
      {
        "feature": "Dishwasher safe functionality",
        "mention_count": 3,
        "priority": "Medium",
        "benefit": "Easier and more convenient cleaning without manual washing",
        "review_ids": ["R3T3XB99S40GMV", "R2NCG0WQPP31UV", "R2I9ZVHI25CXWQ"]
      },
      {
        "feature": "Built-in cleaning tool/solution",
        "mention_count": 3,
        "priority": "Medium",
        "benefit": "Makes cleaning the small holes easier and prevents garlic residue buildup",
        "review_ids": ["R3N5TNVWM73OT5", "R24DTNDUAA384B", "R1P1KLBDM9ZMF6"]
      }
    ],
    "summary": {
      "top_complaint": "Product breaks/deforms after few months of use",
      "main_usage": "Regular/daily cooking use",
      "key_purchase_driver": "High quality, sturdy construction that feels solid and well-made",
      "critical_improvement": "Larger bowl/capacity to hold multiple garlic cloves"
    }
  }
};

// Now I need to get the complete review data from your attached file...
// Let me create the population script that will work with your backend

async function populateGarlicPressAnalysis() {
  try {
    console.log('🔄 Populating Garlic Press analysis with complete N8N data...');
    
    const analysisRecord = {
      userId: 'demo-user-id', // You can change this to a real user ID
      asin: completeAnalysisData.asin,
      marketplace: 'US',
      status: 'completed',
      results: completeAnalysisData,
      n8nId: 'garlic-press-demo',
      dataSource: 'n8n_webhook',
      productTitle: completeAnalysisData.title,
      productImageUrl: completeAnalysisData.mainImageUrl,
      completedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Insert the analysis
    const [insertedAnalysis] = await db
      .insert(analyses)
      .values(analysisRecord)
      .returning();

    console.log(`✅ Analysis inserted with ID: ${insertedAnalysis.id}`);
    console.log(`📊 Analysis includes:`);
    console.log(`   - Product: ${completeAnalysisData.title}`);
    console.log(`   - Reviews Analyzed: ${completeAnalysisData.reviewAnalysis.totalReviewsAnalyzed}`);
    console.log(`   - Common Complaints: ${completeAnalysisData.reviewAnalysis.commonComplaints.length}`);
    console.log(`   - Usage Patterns: ${completeAnalysisData.reviewAnalysis.usagePatterns.length}`);
    console.log(`   - Purchase Reasons: ${completeAnalysisData.reviewAnalysis.purchaseReasons.length}`);
    console.log(`   - Desired Features: ${completeAnalysisData.reviewAnalysis.desiredFeatures.length}`);
    
    return insertedAnalysis;
  } catch (error) {
    console.error('❌ Error populating analysis:', error);
    throw error;
  }
}

export { populateGarlicPressAnalysis, completeAnalysisData };

// Run if called directly
populateGarlicPressAnalysis()
  .then(() => {
    console.log('🎉 Analysis population completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Analysis population failed:', error);
    process.exit(1);
  });