/**
 * ============================================================
 * MAIN EXPORT
 * ============================================================
 * 
 * This is the entry point. When projects import this module,
 * they get access to all utilities from here.
 * 
 * USAGE IN OTHER PROJECTS:
 * const { queue, cache, config } = require('aws-sqs-redis-helper');
 * 
 * And that's it! Everything is set up and ready to use.
 */

const SQSProducer = require('./queue/producer');
const SQSConsumer = require('./queue/consumer');
const CacheManager = require('./cache/index');
const RateLimiter = require('./cache/rateLimiter');
const universalConfig = require('./config/universal-config');

module.exports = {
  // ========================================
  // QUEUE UTILITIES
  // ========================================
  queue: {
    producer: SQSProducer,
    consumer: SQSConsumer
  },

  // ========================================
  // CACHE UTILITIES
  // ========================================
  cache: {
    manager: CacheManager,
    rateLimiter: RateLimiter
  },

  // ========================================
  // CONFIGURATION
  // ========================================
  config: universalConfig
};
