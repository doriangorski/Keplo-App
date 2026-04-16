/**
 * Analysis Completion Notifier
 * Provides robust notification system for when analyses complete
 */

import { EventEmitter } from 'events';
import { storage } from './storage';

export interface CompletionEvent {
  analysisId: number;
  userId: string;
  status: 'completed' | 'failed';
  timestamp: Date;
  webhookId?: string;
  n8nId?: string;
}

class AnalysisCompletionNotifier extends EventEmitter {
  private static instance: AnalysisCompletionNotifier;

  static getInstance(): AnalysisCompletionNotifier {
    if (!this.instance) {
      this.instance = new AnalysisCompletionNotifier();
    }
    return this.instance;
  }

  /**
   * Notify when analysis completes
   */
  notifyCompletion(event: CompletionEvent) {
    console.log(`🔔 NOTIFIER: Analysis ${event.analysisId} ${event.status} for user ${event.userId}`);
    
    // Emit event for real-time subscribers
    this.emit('analysisComplete', event);
    
    // Store completion event for polling endpoints
    this.storeCompletionEvent(event);
  }

  /**
   * Store completion event for status checking
   */
  private completionEvents = new Map<string, CompletionEvent>();
  
  private storeCompletionEvent(event: CompletionEvent) {
    const key = `${event.userId}-${event.analysisId}`;
    this.completionEvents.set(key, event);
    
    // Clean up old events after 10 minutes
    setTimeout(() => {
      this.completionEvents.delete(key);
    }, 10 * 60 * 1000);
  }

  /**
   * Check if analysis has completed since last check
   */
  hasCompletedSince(userId: string, analysisId: number, since: Date): CompletionEvent | null {
    const key = `${userId}-${analysisId}`;
    const event = this.completionEvents.get(key);
    
    if (event && event.timestamp > since) {
      return event;
    }
    
    return null;
  }

  /**
   * Get all recent completions for user
   */
  getRecentCompletions(userId: string, since: Date): CompletionEvent[] {
    return Array.from(this.completionEvents.values())
      .filter(event => event.userId === userId && event.timestamp > since);
  }

  /**
   * Mark analysis as processing started
   */
  notifyProcessingStart(analysisId: number, userId: string, webhookId?: string) {
    console.log(`🔄 NOTIFIER: Analysis ${analysisId} processing started for user ${userId}`);
    
    this.emit('analysisProcessingStart', {
      analysisId,
      userId,
      webhookId,
      timestamp: new Date()
    });
  }
}

export const completionNotifier = AnalysisCompletionNotifier.getInstance();