// N8N Data Integrity Monitoring System
// Ensures all authentic analysis data from N8N workflows is preserved

export interface DataIntegrityReport {
  analysisId: number;
  timestamp: string;
  integrityScore: number;
  sectionsPresent: string[];
  missingData: string[];
  reviewMetrics: {
    provided: number;
    claimed: number;
    completeness: number;
  };
  recommendations: string[];
  requiresAttention: boolean;
}

export class N8NDataMonitor {
  private static requiredSections = [
    'reviewAnalysis',
    'rawReviews', 
    'contentPlan',
    'demographics',
    'deepResearch',
    'rufusAnalysis'
  ];

  static validateN8NData(data: any): DataIntegrityReport {
    const report: DataIntegrityReport = {
      analysisId: 0,
      timestamp: new Date().toISOString(),
      integrityScore: 0,
      sectionsPresent: [],
      missingData: [],
      reviewMetrics: { provided: 0, claimed: 0, completeness: 0 },
      recommendations: [],
      requiresAttention: false
    };

    if (!data || typeof data !== 'object') {
      report.missingData.push('Invalid data structure');
      report.requiresAttention = true;
      return report;
    }

    // Check each required section
    for (const section of this.requiredSections) {
      const sectionData = data[section];
      if (sectionData && Object.keys(sectionData).length > 0) {
        report.sectionsPresent.push(section);
      } else {
        report.missingData.push(section);
      }
    }

    // Special validation for rawReviews
    if (data.rawReviews) {
      const reviews = data.rawReviews.reviews || [];
      const totalClaimed = data.rawReviews.totalReviewsCollected || 0;
      
      report.reviewMetrics = {
        provided: reviews.length,
        claimed: totalClaimed,
        completeness: totalClaimed > 0 ? (reviews.length / totalClaimed) * 100 : 100
      };

      if (totalClaimed > 0 && reviews.length === 0) {
        report.missingData.push('individual-reviews');
        report.recommendations.push('No individual reviews despite claiming reviews collected');
      }

      if (reviews.length < totalClaimed * 0.8 && totalClaimed > 10) {
        report.recommendations.push(`Review completeness low: ${reviews.length}/${totalClaimed}`);
      }
    }

    // Calculate integrity score
    report.integrityScore = (report.sectionsPresent.length / this.requiredSections.length) * 100;

    // Determine if attention required
    report.requiresAttention = 
      report.integrityScore < 80 || 
      report.reviewMetrics.completeness < 50 ||
      report.missingData.length > 1;

    return report;
  }

  static logDataIntegrity(analysisId: number, data: any): void {
    const report = this.validateN8NData(data);
    report.analysisId = analysisId;

    console.log(`=== N8N DATA INTEGRITY REPORT - Analysis ${analysisId} ===`);
    console.log(`Integrity Score: ${report.integrityScore}%`);
    console.log(`Sections Present: ${report.sectionsPresent.length}/${this.requiredSections.length}`);
    console.log(`Review Completeness: ${report.reviewMetrics.completeness}%`);
    
    if (report.missingData.length > 0) {
      console.log(`❌ Missing Data: ${report.missingData.join(', ')}`);
    }

    if (report.recommendations.length > 0) {
      console.log(`⚠️  Recommendations: ${report.recommendations.join('; ')}`);
    }

    if (report.requiresAttention) {
      console.log(`🚨 ATTENTION REQUIRED: Data integrity below threshold`);
    } else {
      console.log(`✅ Data integrity acceptable`);
    }
  }

  static createAlert(report: DataIntegrityReport): string | null {
    if (!report.requiresAttention) return null;

    return `
N8N Data Integrity Alert - Analysis ${report.analysisId}
Integrity Score: ${report.integrityScore}%
Missing: ${report.missingData.join(', ')}
Review Completeness: ${report.reviewMetrics.completeness}%
Timestamp: ${report.timestamp}
    `.trim();
  }
}