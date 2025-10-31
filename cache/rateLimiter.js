/**
 * ============================================================
 * RATE LIMITER
 * ============================================================
 * 
 * Prevents abuse by limiting requests per user/clinic/etc.
 * Uses Redis as the backend storage.
 */

const cacheManager = require('./index');
const universalConfig = require('../config/universal-config');

class RateLimiter {
  /**
   * CHECK IF REQUEST IS ALLOWED
   * 
   * Checks if a request is within rate limit.
   * Returns false if limit exceeded.
   * 
   * @param {string} key - Identifier (userId, clinicId, IP, etc)
   * @param {number} maxRequests - Max requests allowed
   * @param {number} windowSeconds - Time window in seconds
   * @returns {boolean} true if allowed, false if limit exceeded
   * 
   * EXAMPLE:
   * // Allow 5 shifts per minute per clinic
   * const allowed = await rateLimiter.isAllowed('clinic:123', 5, 60);
   * if (!allowed) {
   *   res.status(429).json({ error: 'Too many requests' });
   * }
   */
  async isAllowed(key, maxRequests = 5, windowSeconds = 60) {
    try {
      // INCR = Increment: increases counter by 1 each call
      // Returns: 1 (first request), 2 (second), 3 (third), etc
      const current = await cacheManager.redis.incr(key);

      // First request: set expiration for this key
      if (current === 1) {
        await cacheManager.redis.expire(key, windowSeconds);
        console.log(`✅ Rate limit started for ${key}: 1/${maxRequests}`);
      }

      // Check if limit exceeded
      if (current > maxRequests) {
        console.log(`🚫 Rate limit exceeded for ${key}: ${current}/${maxRequests}`);
        return false;  // BLOCKED
      }

      console.log(`✅ Rate limit OK for ${key}: ${current}/${maxRequests}`);
      return true;  // ALLOWED

    } catch (error) {
      console.error(`❌ Rate limit error:`, error.message);
      return true;  // Allow on error (don't break the app)
    }
  }

  /**
   * RESET RATE LIMIT
   * 
   * Clears the counter for a key, resetting the rate limit.
   * 
   * @param {string} key - Identifier to reset
   * @returns {boolean} Success status
   * 
   * EXAMPLE:
   * await rateLimiter.reset('clinic:123');
   */
  async reset(key) {
    try {
      await cacheManager.delete(key);
      console.log(`🔄 Rate limit reset for: ${key}`);
      return true;

    } catch (error) {
      console.error(`❌ Reset error:`, error.message);
      return false;
    }
  }

  /**
   * GET REMAINING REQUESTS
   * 
   * Shows how many requests are left in the current window.
   * 
   * @param {string} key - Identifier
   * @param {number} maxRequests - Max allowed
   * @returns {number} Remaining requests
   */
  async getRemaining(key, maxRequests = 5) {
    try {
      const current = await cacheManager.redis.get(key);
      const count = current ? parseInt(current) : 0;
      const remaining = Math.max(0, maxRequests - count);
      
      console.log(`ℹ️  ${key}: ${remaining} requests remaining`);
      return remaining;

    } catch (error) {
      console.error(`❌ Error getting remaining:`, error.message);
      return maxRequests;
    }
  }
}

module.exports = new RateLimiter();
