/**
 * ============================================================
 * REDIS CACHE MANAGER
 * ============================================================
 * 
 * Manages caching operations using Redis.
 * Automatically handles TTL (Time To Live) expiration.
 */

const redis = require('ioredis');
const universalConfig = require('../config/universal-config');

class CacheManager {
  constructor(overrideConfig = {}) {
    // Merge configs
    const redisConfig = {
      ...universalConfig.redis,
      ...overrideConfig
    };

    // Create Redis client
    this.redis = new redis(redisConfig);
    this.cacheConfig = universalConfig.cache;

    // Handle connection errors
    this.redis.on('error', (error) => {
      console.error(`❌ Redis error:`, error.message);
    });

    // Log when connected
    this.redis.on('connect', () => {
      console.log(`✅ Redis connected`);
    });
  }

  /**
   * SET DATA WITH TTL (Time To Live)
   * 
   * Stores data in Redis that automatically expires after TTL seconds.
   * 
   * @param {string} key - Cache key identifier
   * @param {any} value - Data to cache (can be object, string, etc)
   * @param {number} ttl - Expiration time in seconds (optional)
   * @returns {boolean} Success status
   * 
   * EXAMPLE:
   * await cache.setWithTTL('user:123', userData, 3600);  // expires in 1 hour
   * await cache.setWithTTL('session:abc', {}, 300);      // expires in 5 min
   */
  async setWithTTL(key, value, ttl = null) {
    try {
      // Use provided TTL or fall back to default
      const finalTTL = ttl || this.cacheConfig.defaultTTL;

      // Convert value to string (Redis stores strings)
      const stringValue = typeof value === 'string' 
        ? value 
        : JSON.stringify(value);

      // SETEX = SET with EXpire
      // Sets key to value with expiration in finalTTL seconds
      await this.redis.setex(key, finalTTL, stringValue);

      console.log(`💾 Cached: ${key} (TTL: ${finalTTL}s)`);
      return true;

    } catch (error) {
      console.error(`❌ Cache set error:`, error.message);
      return false;
    }
  }

  /**
   * GET DATA FROM CACHE
   * 
   * Retrieves data from Redis cache.
   * Returns null if key doesn't exist or has expired.
   * 
   * @param {string} key - Cache key identifier
   * @returns {any} Cached value or null
   * 
   * EXAMPLE:
   * const userData = await cache.get('user:123');
   * if (userData) {
   *   console.log('Found in cache (fast!)');
   * } else {
   *   console.log('Not in cache, fetch from DB');
   * }
   */
  async get(key) {
    try {
      // Get value from Redis
      const data = await this.redis.get(key);

      if (data) {
        console.log(`✅ Cache hit: ${key}`);
        
        // Try to parse as JSON
        try {
          return JSON.parse(data);
        } catch {
          // If not JSON, return as string
          return data;
        }
      } else {
        console.log(`⚠️  Cache miss: ${key}`);
        return null;
      }

    } catch (error) {
      console.error(`❌ Cache get error:`, error.message);
      return null;
    }
  }

  /**
   * DELETE FROM CACHE
   * 
   * Removes a key from Redis immediately.
   * 
   * @param {string} key - Cache key to delete
   * @returns {boolean} Success status
   * 
   * EXAMPLE:
   * await cache.delete('user:123');
   */
  async delete(key) {
    try {
      await this.redis.del(key);
      console.log(`🗑️  Deleted from cache: ${key}`);
      return true;

    } catch (error) {
      console.error(`❌ Delete error:`, error.message);
      return false;
    }
  }

  /**
   * CLEAR ALL CACHE
   * 
   * Removes ALL keys from Redis database.
   * WARNING: This deletes everything in this Redis DB!
   * 
   * @returns {boolean} Success status
   */
  async clear() {
    try {
      await this.redis.flushdb();
      console.log(`🗑️  Cache cleared (all keys deleted)`);
      return true;

    } catch (error) {
      console.error(`❌ Clear error:`, error.message);
      return false;
    }
  }

  /**
   * GET CACHE STATISTICS
   * 
   * Shows Redis server info and statistics.
   * Useful for monitoring cache performance.
   */
  async getStats() {
    try {
      const info = await this.redis.info();
      console.log(`ℹ️  Redis stats retrieved`);
      return info;

    } catch (error) {
      console.error(`❌ Error getting stats:`, error.message);
      return null;
    }
  }
}

module.exports = new CacheManager();
