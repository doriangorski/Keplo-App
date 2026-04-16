/**
 * N8N Data Validation and Auto-Fix System
 * Prevents and automatically fixes malformed N8N data structures
 */

export class N8NDataValidator {
  /**
   * Validates and fixes N8N data that may be wrapped in markdown code blocks
   */
  static validateAndFixN8NData(data: any, sectionName: string): any {
    if (!data) return {};

    // Log original data structure for debugging
    console.log(`[N8N Validator] Checking ${sectionName} data structure:`, {
      hasText: !!data.text,
      hasParseError: !!data.parseError,
      isObject: typeof data === 'object',
      keys: Object.keys(data || {})
    });

    // Case 1: Data wrapped in markdown code blocks (the main issue)
    if (data.text && typeof data.text === 'string') {
      const extractedData = this.extractMarkdownJSON(data.text, sectionName);
      if (extractedData) {
        console.log(`[N8N Validator] ✅ Successfully extracted ${sectionName} from markdown`);
        return extractedData;
      }
    }

    // Case 2: Data has parseError but originalText available
    if (data.parseError && data.originalText) {
      const extractedData = this.extractMarkdownJSON(data.originalText, sectionName);
      if (extractedData) {
        console.log(`[N8N Validator] ✅ Successfully recovered ${sectionName} from originalText`);
        return extractedData;
      }
    }

    // Case 3: Already properly structured data
    if (typeof data === 'object' && !data.text && !data.parseError) {
      console.log(`[N8N Validator] ✅ ${sectionName} data already properly structured`);
      return data;
    }

    // Case 4: Data is corrupted or unusable
    console.warn(`[N8N Validator] ⚠️ ${sectionName} data could not be parsed or fixed:`, data);
    return {};
  }

  /**
   * Extracts JSON from markdown code blocks
   */
  private static extractMarkdownJSON(text: string, sectionName: string): any {
    try {
      // Pattern 1: Standard markdown code blocks
      const jsonMatch = text.match(/```json\s*\n?([\s\S]*?)\n?```/);
      if (jsonMatch && jsonMatch[1]) {
        const parsedData = JSON.parse(jsonMatch[1]);
        console.log(`[N8N Validator] Extracted JSON from markdown for ${sectionName}`);
        return parsedData;
      }

      // Pattern 2: Code blocks without language specification
      const codeMatch = text.match(/```\s*\n?([\s\S]*?)\n?```/);
      if (codeMatch && codeMatch[1]) {
        try {
          const parsedData = JSON.parse(codeMatch[1]);
          console.log(`[N8N Validator] Extracted JSON from generic code block for ${sectionName}`);
          return parsedData;
        } catch (e) {
          // Not valid JSON in generic code block
        }
      }

      // Pattern 3: Direct JSON string (no markdown)
      if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
        const parsedData = JSON.parse(text);
        console.log(`[N8N Validator] Parsed direct JSON for ${sectionName}`);
        return parsedData;
      }

    } catch (error) {
      console.error(`[N8N Validator] Failed to parse JSON for ${sectionName}:`, error);
    }

    return null;
  }

  /**
   * Comprehensive validation of all analysis sections
   */
  static validateCompleteAnalysis(results: any): any {
    console.log('[N8N Validator] Starting comprehensive analysis validation...');

    const validatedResults: any = {
      reviewAnalysis: this.validateAndFixN8NData(results.reviewAnalysis, 'reviewAnalysis'),
      rawReviews: this.validateAndFixN8NData(results.rawReviews, 'rawReviews'),
      priorityActions: this.validateAndFixN8NData(results.priorityActions, 'priorityActions'),
      deepResearch: this.validateAndFixN8NData(results.deepResearch, 'deepResearch'),
      contentPlan: this.validateAndFixN8NData(results.contentPlan, 'contentPlan'),
      demographics: this.validateAndFixN8NData(results.demographics, 'demographics'),
      rufusAnalysis: this.validateAndFixN8NData(results.rufusAnalysis, 'rufusAnalysis')
    };

    // Include competitors data if present
    if (results.competitors && Array.isArray(results.competitors)) {
      validatedResults.competitors = results.competitors;
      console.log(`[N8N Validator] ✅ Including ${results.competitors.length} competitors in validated results`);
    }

    // Count successfully validated sections
    const validSections = Object.entries(validatedResults)
      .filter(([_, data]) => data && Object.keys(data).length > 0)
      .map(([key, _]) => key);

    console.log(`[N8N Validator] ✅ Validation complete: ${validSections.length}/7 sections valid:`, validSections);

    // Log any problematic sections
    const problematicSections = Object.entries(validatedResults)
      .filter(([key, data]) => key !== 'competitors' && (!data || Object.keys(data).length === 0))
      .map(([key, _]) => key);

    if (problematicSections.length > 0) {
      console.warn(`[N8N Validator] ⚠️ Problematic sections:`, problematicSections);
    }

    return validatedResults;
  }

  /**
   * Database cleanup utility to fix existing malformed data
   */
  static generateFixSQL(analysisId: number): string {
    return `
      -- Fix malformed N8N data for analysis ${analysisId}
      UPDATE analyses 
      SET results = jsonb_set(
        results,
        '{contentPlan}',
        CASE 
          WHEN results->'contentPlan'->>'text' IS NOT NULL THEN
            (regexp_replace(results->'contentPlan'->>'text', '\`\`\`json\\s*\\n?([\\s\\S]*?)\\n?\`\`\`', '\\1'))::jsonb
          ELSE 
            results->'contentPlan'
        END
      )
      WHERE id = ${analysisId} 
      AND results->'contentPlan'->>'text' LIKE '%\`\`\`json%';
    `;
  }
}