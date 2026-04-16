/**
 * CSV Export Service for Analysis Reports
 * Converts complete analysis data to CSV format
 */

export interface CSVExportData {
  analysisId: number;
  asin: string;
  productTitle: string;
  marketplace: string;
  status: string;
  createdAt: string;
  completedAt: string;
  userEmail: string;
  
  // Review Analysis
  totalReviews: number;
  averageRating: number;
  dateRange: string;
  
  // Buy Reasons
  topBuyReasons: string;
  
  // Critical Issues
  criticalIssues: string;
  
  // Customer Positives
  customerPositives: string;
  
  // Must Fix Items
  mustFixItems: string;
  
  // Quick Wins
  quickWins: string;
  
  // Purchase Barriers
  purchaseBarriers: string;
  
  // Customer Questions
  topCustomerQuestions: string;
  
  // Marketing Opportunities
  marketingOpportunities: string;
  
  // Demographics
  primaryCustomerSegments: string;
  customerEmotions: string;
  coreValues: string;
  
  // Content Strategy
  contentStrategy: string;
  titleRecommendations: string;
  bulletPointRecommendations: string;
  aplusContentModules: string;
  
  // Rufus Analysis
  rufusAccuracyScore: number;
  rufusRecommendations: string;
  
  // Raw data sizes
  rawReviewsCount: number;
  totalDataSize: number;
}

export class CSVExporter {
  /**
   * Convert analysis data to CSV format
   */
  static convertAnalysisToCSV(analysis: any): CSVExportData {
    const results = analysis.results || {};
    
    // Extract review analysis data - handle N8N structure
    const reviewAnalysis = results.reviewAnalysis || {};
    const summary = reviewAnalysis.summary || reviewAnalysis;
    
    // Extract buy reasons - handle multiple possible structures
    let topBuyReasons = '';
    if (reviewAnalysis.top_buy_reasons && Array.isArray(reviewAnalysis.top_buy_reasons)) {
      topBuyReasons = reviewAnalysis.top_buy_reasons
        .map((reason: any) => `${reason.reason || reason.buy_reason || reason} (${reason.count || reason.mentions || 'N/A'} mentions)`)
        .join('; ');
    } else if (reviewAnalysis.buyReasons && Array.isArray(reviewAnalysis.buyReasons)) {
      topBuyReasons = reviewAnalysis.buyReasons
        .map((reason: any) => `${reason.reason || reason} (${reason.count || 'N/A'} mentions)`)
        .join('; ');
    }
    
    // Extract critical issues - handle N8N specific structure
    let criticalIssues = '';
    if (reviewAnalysis.top_issues && Array.isArray(reviewAnalysis.top_issues)) {
      criticalIssues = reviewAnalysis.top_issues
        .map((issue: any) => {
          const problemText = issue.problem !== 'undefined' ? issue.problem : (issue.issue || 'Issue not specified');
          return `${problemText} (${issue.count || 'N/A'} mentions)`;
        })
        .join('; ');
    } else if (reviewAnalysis.criticalIssues && Array.isArray(reviewAnalysis.criticalIssues)) {
      criticalIssues = reviewAnalysis.criticalIssues
        .map((issue: any) => `${issue.issue || issue} (${issue.count || 'N/A'} mentions)`)
        .join('; ');
    }
    
    // Extract customer positives - handle N8N specific structure
    let customerPositives = '';
    if (reviewAnalysis.top_positives && Array.isArray(reviewAnalysis.top_positives)) {
      customerPositives = reviewAnalysis.top_positives
        .map((positive: any) => {
          const featureText = positive.feature !== 'undefined' ? positive.feature : (positive.positive || positive.aspect || 'Feature not specified');
          return `${featureText} (${positive.count || 'N/A'} mentions)`;
        })
        .join('; ');
    } else if (reviewAnalysis.customerPositives && Array.isArray(reviewAnalysis.customerPositives)) {
      customerPositives = reviewAnalysis.customerPositives
        .map((positive: any) => `${positive.positive || positive} (${positive.count || 'N/A'} mentions)`)
        .join('; ');
    }
    
    // Extract priority actions - handle N8N structure with action_items
    const priorityActions = results.priorityActions || {};
    const actionItems = reviewAnalysis.action_items || {};
    
    let mustFixItems = '';
    // Check action_items first, then priorityActions
    if (actionItems.must_fix) {
      mustFixItems = typeof actionItems.must_fix === 'string' ? actionItems.must_fix : 
                    Array.isArray(actionItems.must_fix) ? actionItems.must_fix.join('; ') : '';
    } else if (priorityActions.mustFix || priorityActions.must_fix) {
      const mustFix = priorityActions.mustFix || priorityActions.must_fix || [];
      mustFixItems = mustFix
        .map((item: any) => `${item.issue || item.problem || item.title || item} - ${item.solution || item.fix || 'N/A'} (Impact: ${item.impact || 'N/A'}/10)`)
        .join('; ');
    }
    
    let quickWins = '';
    // Check action_items first, then priorityActions  
    if (actionItems.quick_wins) {
      quickWins = Array.isArray(actionItems.quick_wins) ? actionItems.quick_wins.join('; ') : actionItems.quick_wins;
    } else if (priorityActions.quickWins || priorityActions.quick_wins) {
      const wins = priorityActions.quickWins || priorityActions.quick_wins || [];
      quickWins = wins
        .map((win: any) => `${win.action || win.title || win} (Effort: ${win.effort || 'N/A'}, Impact: ${win.impact || 'N/A'})`)
        .join('; ');
    }
    
    // Extract deep research - handle N8N structure
    const deepResearch = results.deepResearch || {};
    let purchaseBarriers = '';
    if (deepResearch.purchaseBarriers || deepResearch.purchase_barriers) {
      const barriers = deepResearch.purchaseBarriers || deepResearch.purchase_barriers || [];
      if (Array.isArray(barriers)) {
        purchaseBarriers = barriers
          .map((barrier: any) => `${barrier.barrier || barrier.issue || barrier} (Impact: ${barrier.impact || 'N/A'}/10)`)
          .join('; ');
      }
    }
    
    let topCustomerQuestions = '';
    if (deepResearch.customerQuestions || deepResearch.customer_questions) {
      const questions = deepResearch.customerQuestions || deepResearch.customer_questions || [];
      if (Array.isArray(questions)) {
        topCustomerQuestions = questions
          .map((q: any) => `${q.question || q} (Category: ${q.category || 'N/A'})`)
          .join('; ');
      }
    }
    
    let marketingOpportunities = '';
    if (deepResearch.marketingOpportunities || deepResearch.marketing_opportunities) {
      const opportunities = deepResearch.marketingOpportunities || deepResearch.marketing_opportunities || {};
      
      // Handle nested structure with quick_wins, content_ideas, etc.
      if (typeof opportunities === 'object' && !Array.isArray(opportunities)) {
        const oppParts = [];
        
        if (opportunities.quick_wins && Array.isArray(opportunities.quick_wins)) {
          const quickWins = opportunities.quick_wins.map((qw: any) => 
            `${qw.tactic || qw.opportunity || qw} (${qw.channel || qw.type || 'Quick Win'})`
          ).join('; ');
          if (quickWins) oppParts.push(`Quick Wins: ${quickWins}`);
        }
        
        if (opportunities.content_ideas && Array.isArray(opportunities.content_ideas)) {
          const contentIdeas = opportunities.content_ideas.map((ci: any) => 
            `${ci.topic || ci.idea || ci} (${ci.type || 'Content'})`
          ).join('; ');
          if (contentIdeas) oppParts.push(`Content Ideas: ${contentIdeas}`);
        }
        
        marketingOpportunities = oppParts.join(' | ');
      } else if (Array.isArray(opportunities)) {
        // Handle array format
        marketingOpportunities = opportunities
          .map((opp: any) => `${opp.opportunity || opp.title || opp} (Type: ${opp.type || 'N/A'})`)
          .join('; ');
      }
    }
    
    // Extract demographics - handle N8N structure
    const demographics = results.demographics || {};
    let primarySegments = '';
    if (demographics.primarySegments || demographics.primary_segments) {
      const segments = demographics.primarySegments || demographics.primary_segments || [];
      if (Array.isArray(segments)) {
        primarySegments = segments
          .map((segment: any) => `${segment.name || segment.segment || segment} (${segment.percentage || 'N/A'}%)`)
          .join('; ');
      }
    }
    
    let customerEmotions = '';
    if (demographics.emotions || demographics.customer_emotions) {
      const emotions = demographics.emotions || demographics.customer_emotions || [];
      if (Array.isArray(emotions)) {
        customerEmotions = emotions
          .map((emotion: any) => `${emotion.emotion || emotion.name || emotion} (${emotion.intensity || 'N/A'}/10)`)
          .join('; ');
      }
    }
    
    let coreValues = '';
    if (demographics.coreValues || demographics.core_values) {
      const values = demographics.coreValues || demographics.core_values || [];
      if (Array.isArray(values)) {
        coreValues = values
          .map((value: any) => `${value.value || value.name || value} (${value.importance || 'N/A'}/10)`)
          .join('; ');
      }
    }
    
    // Extract content plan - handle N8N structure
    const contentPlan = results.contentPlan || {};
    const strategy = contentPlan.strategy || contentPlan.content_strategy || '';
    let titleRecs = '';
    if (contentPlan.titleRecommendations || contentPlan.title_recommendations) {
      const titles = contentPlan.titleRecommendations || contentPlan.title_recommendations || [];
      titleRecs = Array.isArray(titles) ? titles.join('; ') : titles;
    }
    
    let bulletRecs = '';
    if (contentPlan.bulletRecommendations || contentPlan.bullet_recommendations) {
      const bullets = contentPlan.bulletRecommendations || contentPlan.bullet_recommendations || [];
      bulletRecs = Array.isArray(bullets) ? bullets.join('; ') : bullets;
    }
    
    let aplusModules = '';
    if (contentPlan.aplusModules || contentPlan.aplus_modules) {
      const modules = contentPlan.aplusModules || contentPlan.aplus_modules || [];
      if (Array.isArray(modules)) {
        aplusModules = modules
          .map((module: any) => `${module.title || module.name || 'Module'}: ${module.content || module.description || 'N/A'}`)
          .join('; ');
      }
    }
    
    // Extract Rufus analysis - handle N8N structure
    const rufusAnalysis = results.rufusAnalysis || {};
    const accuracyScore = rufusAnalysis.accuracyScore || rufusAnalysis.accuracy_score || 0;
    let rufusRecs = '';
    if (rufusAnalysis.recommendations || rufusAnalysis.rufus_recommendations) {
      const recs = rufusAnalysis.recommendations || rufusAnalysis.rufus_recommendations || [];
      if (Array.isArray(recs)) {
        rufusRecs = recs
          .map((rec: any) => `${rec.issue || rec.problem || rec}: ${rec.solution || rec.fix || 'N/A'}`)
          .join('; ');
      }
    }
    
    // Raw data metrics - handle N8N structure
    const rawReviews = results.rawReviews || {};
    const rawReviewsCount = (rawReviews.reviews || []).length;
    const totalDataSize = JSON.stringify(results).length;
    
    return {
      analysisId: analysis.id,
      asin: analysis.asin,
      productTitle: analysis.productTitle || 'N/A',
      marketplace: analysis.marketplace || 'us',
      status: analysis.status,
      createdAt: new Date(analysis.createdAt).toISOString(),
      completedAt: analysis.completedAt ? new Date(analysis.completedAt).toISOString() : 'N/A',
      userEmail: analysis.user?.email || 'N/A',
      
      totalReviews: summary.total_reviews || summary.totalReviews || rawReviewsCount || 0,
      averageRating: summary.avg_rating || summary.averageRating || summary.rating || 0,
      dateRange: summary.date_range || summary.dateRange || 'N/A',
      
      topBuyReasons,
      criticalIssues,
      customerPositives,
      mustFixItems,
      quickWins,
      purchaseBarriers,
      topCustomerQuestions,
      marketingOpportunities,
      
      primaryCustomerSegments: primarySegments,
      customerEmotions,
      coreValues,
      
      contentStrategy: strategy,
      titleRecommendations: titleRecs,
      bulletPointRecommendations: bulletRecs,
      aplusContentModules: aplusModules,
      
      rufusAccuracyScore: accuracyScore,
      rufusRecommendations: rufusRecs,
      
      rawReviewsCount,
      totalDataSize
    };
  }
  
  /**
   * Generate CSV content from analysis data
   */
  static generateCSVContent(csvData: CSVExportData[]): string {
    if (csvData.length === 0) {
      return 'No data available for export';
    }
    
    // Define CSV headers
    const headers = [
      'Analysis ID',
      'ASIN',
      'Product Title',
      'Marketplace',
      'Status',
      'Created At',
      'Completed At',
      'User Email',
      'Total Reviews',
      'Average Rating',
      'Date Range',
      'Top Buy Reasons',
      'Critical Issues',
      'Customer Positives',
      'Must Fix Items',
      'Quick Wins',
      'Purchase Barriers',
      'Top Customer Questions',
      'Marketing Opportunities',
      'Primary Customer Segments',
      'Customer Emotions',
      'Core Values',
      'Content Strategy',
      'Title Recommendations',
      'Bullet Point Recommendations',
      'A+ Content Modules',
      'Rufus Accuracy Score',
      'Rufus Recommendations',
      'Raw Reviews Count',
      'Total Data Size (chars)'
    ];
    
    // Convert data to CSV rows
    const rows = csvData.map(data => [
      data.analysisId,
      data.asin,
      this.escapeCsvField(data.productTitle),
      data.marketplace,
      data.status,
      data.createdAt,
      data.completedAt,
      data.userEmail,
      data.totalReviews,
      data.averageRating,
      this.escapeCsvField(data.dateRange),
      this.escapeCsvField(data.topBuyReasons),
      this.escapeCsvField(data.criticalIssues),
      this.escapeCsvField(data.customerPositives),
      this.escapeCsvField(data.mustFixItems),
      this.escapeCsvField(data.quickWins),
      this.escapeCsvField(data.purchaseBarriers),
      this.escapeCsvField(data.topCustomerQuestions),
      this.escapeCsvField(data.marketingOpportunities),
      this.escapeCsvField(data.primaryCustomerSegments),
      this.escapeCsvField(data.customerEmotions),
      this.escapeCsvField(data.coreValues),
      this.escapeCsvField(data.contentStrategy),
      this.escapeCsvField(data.titleRecommendations),
      this.escapeCsvField(data.bulletPointRecommendations),
      this.escapeCsvField(data.aplusContentModules),
      data.rufusAccuracyScore,
      this.escapeCsvField(data.rufusRecommendations),
      data.rawReviewsCount,
      data.totalDataSize
    ]);
    
    // Combine headers and rows
    const csvContent = [headers, ...rows]
      .map(row => row.join(','))
      .join('\n');
    
    return csvContent;
  }
  
  /**
   * Escape CSV field to handle commas, quotes, and newlines
   */
  private static escapeCsvField(field: string | number): string {
    if (typeof field === 'number') {
      return field.toString();
    }
    
    if (!field) {
      return '';
    }
    
    // Convert to string and handle special characters
    const stringField = field.toString();
    
    // If field contains comma, quote, or newline, wrap in quotes and escape quotes
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }
    
    return stringField;
  }
  
  /**
   * Generate filename for CSV export
   */
  static generateFileName(analysis: any): string {
    const timestamp = new Date().toISOString().split('T')[0];
    const asin = analysis.asin || 'unknown';
    return `analysis_${asin}_${timestamp}.csv`;
  }
  
  /**
   * Generate filename for bulk export
   */
  static generateBulkFileName(): string {
    const timestamp = new Date().toISOString().split('T')[0];
    return `bulk_analysis_export_${timestamp}.csv`;
  }
}