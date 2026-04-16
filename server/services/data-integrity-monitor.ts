/**
 * Data Integrity Monitor
 * Automatically detects and debugs data truncation issues in webhook processing
 */

interface DataIntegrityIssue {
  type: 'truncation' | 'parse_error' | 'missing_sections' | 'incomplete_content';
  severity: 'critical' | 'warning' | 'info';
  section: string;
  description: string;
  expectedData?: string;
  actualData?: string;
  suggestedFix?: string;
}

interface IntegrityReport {
  analysisId: number;
  isHealthy: boolean;
  issues: DataIntegrityIssue[];
  completenessScore: number; // 0-100
  recommendations: string[];
}

export class DataIntegrityMonitor {
  
  /**
   * Comprehensive analysis data validation
   */
  static validateAnalysisData(analysisId: number, results: any): IntegrityReport {
    const issues: DataIntegrityIssue[] = [];
    const report: IntegrityReport = {
      analysisId,
      isHealthy: true,
      issues,
      completenessScore: 100,
      recommendations: []
    };

    if (!results) {
      issues.push({
        type: 'missing_sections',
        severity: 'critical',
        section: 'all',
        description: 'No results data found',
        suggestedFix: 'Trigger complete analysis rerun'
      });
      report.completenessScore = 0;
      report.isHealthy = false;
      return report;
    }

    // Check each section for completeness
    this.validateReviewAnalysis(results.reviewAnalysis, issues);
    this.validateRawReviews(results.rawReviews, issues);
    this.validatePriorityActions(results.priorityActions, issues);
    this.validateDeepResearch(results.deepResearch, issues);
    this.validateContentPlan(results.contentPlan, issues);
    this.validateDemographics(results.demographics, issues);
    this.validateRufusAnalysis(results.rufusAnalysis, issues);

    // Calculate completeness score
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const warningIssues = issues.filter(i => i.severity === 'warning').length;
    
    report.completenessScore = Math.max(0, 100 - (criticalIssues * 20) - (warningIssues * 5));
    report.isHealthy = criticalIssues === 0 && warningIssues <= 2;

    // Generate recommendations
    if (criticalIssues > 0) {
      report.recommendations.push('Immediate rerun required due to critical data issues');
    }
    if (warningIssues > 3) {
      report.recommendations.push('Consider rerun for better data quality');
    }
    if (report.completenessScore < 80) {
      report.recommendations.push('Data quality below threshold - investigate N8N workflow');
    }

    return report;
  }

  private static validateReviewAnalysis(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'critical',
        section: 'reviewAnalysis',
        description: 'Review analysis section missing',
        suggestedFix: 'Check N8N review analysis workflow step'
      });
      return;
    }

    // Check for required fields
    const requiredFields = ['average_rating', 'total_reviews', 'top_positives', 'top_issues'];
    for (const field of requiredFields) {
      if (!data[field]) {
        issues.push({
          type: 'missing_sections',
          severity: 'warning',
          section: 'reviewAnalysis',
          description: `Missing ${field} in review analysis`,
          suggestedFix: 'Verify N8N review processing completeness'
        });
      }
    }
  }

  private static validateRawReviews(data: any, issues: DataIntegrityIssue[]) {
    if (!data || !data.reviews) {
      issues.push({
        type: 'missing_sections',
        severity: 'critical',
        section: 'rawReviews',
        description: 'Raw reviews data missing',
        suggestedFix: 'Check N8N review scraping workflow'
      });
      return;
    }

    if (data.reviews.length < 50) {
      issues.push({
        type: 'incomplete_content',
        severity: 'warning',
        section: 'rawReviews',
        description: `Only ${data.reviews.length} reviews found (expected 100+)`,
        suggestedFix: 'Verify Amazon review scraping completeness'
      });
    }
  }

  private static validatePriorityActions(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'critical',
        section: 'priorityActions',
        description: 'Priority actions section missing',
        suggestedFix: 'Check N8N priority analysis workflow step'
      });
      return;
    }

    const requiredFields = ['must_fix', 'quick_wins', 'key_patterns'];
    for (const field of requiredFields) {
      if (!data[field] || (Array.isArray(data[field]) && data[field].length === 0)) {
        issues.push({
          type: 'incomplete_content',
          severity: 'warning',
          section: 'priorityActions',
          description: `Missing or empty ${field} in priority actions`,
          suggestedFix: 'Verify N8N analysis depth configuration'
        });
      }
    }
  }

  private static validateDeepResearch(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'warning',
        section: 'deepResearch',
        description: 'Deep research section missing',
        suggestedFix: 'Check N8N deep analysis workflow step'
      });
      return;
    }

    if (!data.purchase_barriers && !data.marketing_opportunities) {
      issues.push({
        type: 'incomplete_content',
        severity: 'warning',
        section: 'deepResearch',
        description: 'Deep research lacks key insights',
        suggestedFix: 'Verify N8N market analysis completeness'
      });
    }
  }

  private static validateContentPlan(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'critical',
        section: 'contentPlan',
        description: 'Content plan section missing',
        suggestedFix: 'Check N8N content planning workflow step'
      });
      return;
    }

    // Check for JSON parse errors
    if (data.parseError || (typeof data.text === 'string' && data.text.includes('parseError'))) {
      issues.push({
        type: 'parse_error',
        severity: 'critical',
        section: 'contentPlan',
        description: 'JSON parse error detected in content plan',
        expectedData: 'Valid JSON structure',
        actualData: 'Malformed JSON with parse errors',
        suggestedFix: 'Check N8N JSON formatting and data size limits'
      });
    }

    // Check for truncated data
    if (typeof data.text === 'string' && data.text.includes('"headline": ""')) {
      issues.push({
        type: 'truncation',
        severity: 'critical',
        section: 'contentPlan',
        description: 'Content plan data appears truncated',
        expectedData: 'Complete A+ content with 6 modules',
        actualData: 'Truncated data with incomplete modules',
        suggestedFix: 'Increase N8N data payload limits and check network stability'
      });
    }

    // Check for incomplete A+ modules
    const contentText = JSON.stringify(data);
    const moduleCount = (contentText.match(/module_\d/g) || []).length;
    if (moduleCount < 6) {
      issues.push({
        type: 'incomplete_content',
        severity: 'critical',
        section: 'contentPlan',
        description: `Only ${moduleCount} A+ modules found (expected 6)`,
        expectedData: 'Complete 6-module A+ content plan',
        actualData: `Incomplete plan with ${moduleCount} modules`,
        suggestedFix: 'Verify N8N A+ content generation completeness'
      });
    }

    // Check for listing images completeness
    const listingImageCount = (contentText.match(/"image":\s*\d+/g) || []).length;
    if (listingImageCount < 7) {
      issues.push({
        type: 'incomplete_content',
        severity: 'warning',
        section: 'contentPlan',
        description: `Only ${listingImageCount} listing images found (expected 7)`,
        expectedData: 'Complete 7 listing image specifications',
        actualData: `Incomplete specifications with ${listingImageCount} images`,
        suggestedFix: 'Check N8N listing image generation workflow'
      });
    }
  }

  private static validateDemographics(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'warning',
        section: 'demographics',
        description: 'Demographics section missing',
        suggestedFix: 'Check N8N demographic analysis workflow step'
      });
      return;
    }

    if (!data.primary_customer && !data.secondary_customers) {
      issues.push({
        type: 'incomplete_content',
        severity: 'warning',
        section: 'demographics',
        description: 'Demographics lacks customer segmentation',
        suggestedFix: 'Verify N8N customer analysis depth'
      });
    }
  }

  private static validateRufusAnalysis(data: any, issues: DataIntegrityIssue[]) {
    if (!data) {
      issues.push({
        type: 'missing_sections',
        severity: 'warning',
        section: 'rufusAnalysis',
        description: 'Rufus analysis section missing',
        suggestedFix: 'Check N8N Rufus analysis workflow step'
      });
      return;
    }

    const requiredFields = ['conversion_impact', 'purchase_blockers', 'trust_builders'];
    for (const field of requiredFields) {
      if (!data[field]) {
        issues.push({
          type: 'incomplete_content',
          severity: 'warning',
          section: 'rufusAnalysis',
          description: `Missing ${field} in Rufus analysis`,
          suggestedFix: 'Verify N8N Rufus analysis completeness'
        });
      }
    }
  }

  /**
   * Auto-detect and flag problematic analyses
   */
  static async scanForDataIssues(storage: any): Promise<IntegrityReport[]> {
    try {
      // Get recent completed analyses for scanning
      const recentAnalyses = await storage.getRecentAnalyses(50);
      const problemAnalyses: IntegrityReport[] = [];

      for (const analysis of recentAnalyses) {
        if (analysis.status === 'completed' && analysis.results) {
          const report = this.validateAnalysisData(analysis.id, analysis.results);
          
          if (!report.isHealthy || report.completenessScore < 80) {
            problemAnalyses.push(report);
            console.log(`🚨 Data integrity issue detected in analysis ${analysis.id}:`);
            console.log(`   Completeness: ${report.completenessScore}%`);
            console.log(`   Issues: ${report.issues.length}`);
            report.issues.forEach(issue => {
              console.log(`   - ${issue.severity.toUpperCase()}: ${issue.description}`);
            });
          }
        }
      }

      return problemAnalyses;
    } catch (error) {
      console.error('Error scanning for data issues:', error);
      return [];
    }
  }

  /**
   * Generate detailed debug report for webhook processing
   */
  static generateDebugReport(analysisId: number, webhookData: any, results: any): string {
    const report = this.validateAnalysisData(analysisId, results);
    
    let debugOutput = `
=== DATA INTEGRITY REPORT FOR ANALYSIS ${analysisId} ===
Status: ${report.isHealthy ? 'HEALTHY' : 'PROBLEMATIC'}
Completeness Score: ${report.completenessScore}%
Issues Found: ${report.issues.length}

WEBHOOK DATA SUMMARY:
- Data Size: ${JSON.stringify(webhookData).length} characters
- Sections Received: ${Object.keys(webhookData).length}
- Content Plan Size: ${webhookData.contentPlan ? JSON.stringify(webhookData.contentPlan).length : 0} characters

ISSUES DETECTED:
`;

    report.issues.forEach((issue, index) => {
      debugOutput += `
${index + 1}. ${issue.severity.toUpperCase()}: ${issue.section}
   Problem: ${issue.description}
   Fix: ${issue.suggestedFix}`;
      
      if (issue.expectedData) {
        debugOutput += `
   Expected: ${issue.expectedData}
   Actual: ${issue.actualData}`;
      }
    });

    debugOutput += `

RECOMMENDATIONS:
${report.recommendations.map(r => `- ${r}`).join('\n')}

=== END REPORT ===
`;

    return debugOutput;
  }
}