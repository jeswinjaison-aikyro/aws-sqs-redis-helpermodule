/**
 * UPDATED VERSION - Loads .env from PROJECT, not from helper
 */

const dotenv = require('dotenv');
const path = require('path');

/**
 * KEY CHANGE:
 * Instead of: dotenv.config({ path: path.join(__dirname, '../.env') });
 * Which looks in HELPER folder...
 * 
 * We do: dotenv.config();
 * Which looks in PROJECT's root folder (where node starts)
 */

// Load .env from the PROJECT folder (not helper folder!)
// dotenv looks in: process.cwd() (current working directory)
// which is where the project runs from
dotenv.config();

const universalConfig = {
  // ========================================
  // AWS CONFIGURATION
  // ========================================
  aws: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1',
    
    sqs: {
      shiftQueue: process.env.SQS_SHIFT_QUEUE,
      notificationQueue: process.env.SQS_NOTIFICATION_QUEUE,
      payrollQueue: process.env.SQS_PAYROLL_QUEUE,
      dlqQueue: process.env.SQS_DLQ_QUEUE
    }
  },

  // ========================================
  // REDIS CONFIGURATION
  // ========================================
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB) || 0,
    retryStrategy: (times) => Math.min(times * 50, 2000),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    enableOfflineQueue: true
  },

  // ========================================
  // QUEUE CONFIGURATION
  // ========================================
  queue: {
    maxMessages: parseInt(process.env.QUEUE_MAX_MESSAGES || '10'),
    waitTimeSeconds: parseInt(process.env.QUEUE_WAIT_TIME || '20'),
    retryDelayMs: parseInt(process.env.QUEUE_RETRY_DELAY || '5000'),
    maxReceiveCount: parseInt(process.env.MAX_RECEIVE_COUNT || '5'),
    visibilityTimeout: parseInt(process.env.VISIBILITY_TIMEOUT || '300')
  },

  // ========================================
  // CACHE CONFIGURATION
  // ========================================
  cache: {
    defaultTTL: parseInt(process.env.CACHE_DEFAULT_TTL || '3600'),
    staffTTL: parseInt(process.env.CACHE_STAFF_TTL || '30'),
    payrollTTL: parseInt(process.env.CACHE_PAYROLL_TTL || '300'),
    rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '60'),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX || '5')
  },

  // ========================================
  // LOGGING
  // ========================================
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json'
  },

  // ========================================
  // ENVIRONMENT
  // ========================================
  environment: process.env.NODE_ENV || 'development',
  isDevelopment: (process.env.NODE_ENV || 'development') === 'development',
  isProduction: process.env.NODE_ENV === 'production'
};

/**
 * VALIDATION
 */
function validateConfig() {
  const requiredFields = [
    { path: 'aws.accessKeyId', name: 'AWS Access Key' },
    { path: 'aws.secretAccessKey', name: 'AWS Secret Key' },
    { path: 'aws.region', name: 'AWS Region' }
  ];

  const warnings = [];

  for (const field of requiredFields) {
    const value = getNestedValue(universalConfig, field.path);
    if (!value || value === 'undefined') {
      warnings.push(`⚠️  Missing: ${field.name} (${field.path})`);
    }
  }

  if (warnings.length > 0) {
    console.warn('\n=== CONFIGURATION WARNINGS ===');
    warnings.forEach(warn => console.warn(warn));
    console.warn('Make sure your PROJECT .env file has these variables!\n');
  }
}

function getNestedValue(obj, path) {
  return path.split('.').reduce((current, prop) => current?.[prop], obj);
}

function logConfig() {
  if (universalConfig.isDevelopment) {
    console.log('\n=== LOADED CONFIGURATION ===');
    console.log(`Environment: ${universalConfig.environment}`);
    console.log(`AWS Region: ${universalConfig.aws.region}`);
    console.log(`Redis Host: ${universalConfig.redis.host}:${universalConfig.redis.port}`);
    console.log('============================\n');
  }
}

validateConfig();
logConfig();

module.exports = universalConfig;
