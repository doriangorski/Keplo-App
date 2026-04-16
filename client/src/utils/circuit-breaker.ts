/**
 * Circuit Breaker to prevent infinite polling loops
 * Completely blocks polling when rate limits are detected
 */

class CircuitBreaker {
  private static instance: CircuitBreaker;
  private isOpen = false;
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly maxFailures = 2; // More aggressive circuit breaking
  private readonly resetTimeout = 120000; // 2 minutes - longer recovery

  static getInstance(): CircuitBreaker {
    if (!CircuitBreaker.instance) {
      CircuitBreaker.instance = new CircuitBreaker();
    }
    return CircuitBreaker.instance;
  }

  // Check if requests are allowed
  canMakeRequest(): boolean {
    if (!this.isOpen) return true;

    // Check if we should reset after timeout
    if (Date.now() - this.lastFailureTime > this.resetTimeout) {
      console.log('🔄 Circuit breaker resetting after timeout');
      this.reset();
      return true;
    }

    console.log('🚫 Circuit breaker OPEN - blocking all requests');
    return false;
  }

  // Record a successful request
  recordSuccess(): void {
    this.failureCount = 0;
    if (this.isOpen) {
      console.log('✅ Circuit breaker closing after success');
      this.isOpen = false;
    }
  }

  // Record a failed request
  recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.maxFailures) {
      console.log('🚨 CIRCUIT BREAKER OPENED - Too many failures');
      this.isOpen = true;
    }
  }

  // Reset the circuit breaker
  reset(): void {
    this.isOpen = false;
    this.failureCount = 0;
    this.lastFailureTime = 0;
  }

  // Check if circuit is open
  isCircuitOpen(): boolean {
    return this.isOpen;
  }
}

export const circuitBreaker = CircuitBreaker.getInstance();