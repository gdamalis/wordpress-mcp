import { RateLimiter } from './types.js';

export class TokenBucketRateLimiter implements RateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per millisecond

  constructor(maxRequests: number, windowMs: number) {
    this.maxTokens = maxRequests;
    this.tokens = maxRequests;
    this.lastRefill = Date.now();
    this.refillRate = maxRequests / windowMs;
  }

  private refillTokens(): void {
    const now = Date.now();
    const timePassed = now - this.lastRefill;
    const newTokens = timePassed * this.refillRate;
    this.tokens = Math.min(this.maxTokens, this.tokens + newTokens);
    this.lastRefill = now;
  }

  canMakeRequest(): boolean {
    this.refillTokens();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return true;
    }
    return false;
  }

  async waitForAvailableToken(): Promise<void> {
    return new Promise(resolve => {
      const check = () => {
        if (this.canMakeRequest()) {
          resolve();
        } else {
          const tokensNeeded = 1 - this.tokens;
          const msToWait = tokensNeeded / this.refillRate;
          setTimeout(check, Math.min(msToWait, 100));
        }
      };
      check();
    });
  }
}

export const createWordPressRateLimiter = () => {
  const maxRequests = parseInt(process.env.WP_RATE_LIMIT || '30', 10);
  const windowMs = parseInt(process.env.WP_RATE_WINDOW || '10000', 10);

  const limiter = new TokenBucketRateLimiter(maxRequests, windowMs);

  return {
    limiter,
    canMakeRequest(): boolean {
      return limiter.canMakeRequest();
    },
    async waitForAvailableToken(): Promise<void> {
      await limiter.waitForAvailableToken();
    },
  };
};
