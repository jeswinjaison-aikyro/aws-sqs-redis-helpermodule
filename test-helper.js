/**
 * ============================================================
 * HELPER MODULE TEST FILE
 * ============================================================
 * 
 * Tests all components:
 * 1. Config loading
 * 2. SQS Producer
 * 3. Redis Cache Manager
 * 4. Rate Limiter
 * 
 * Run with: node test-helper.js
 */

const { queue, cache, config } = require('./index');

/**
 * COLORS FOR CONSOLE OUTPUT
 */
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

/**
 * HELPER FUNCTION: Print test results
 */
function printTest(name, passed, error = null) {
  if (passed) {
    console.log(`${colors.green}✅ PASS${colors.reset}: ${name}`);
  } else {
    console.log(`${colors.red}❌ FAIL${colors.reset}: ${name}`);
    if (error) {
      console.log(`   Error: ${error.message}`);
    }
  }
}

/**
 * ============================================================
 * TEST 1: CONFIG LOADING
 * ============================================================
 */
async function testConfigLoading() {
  console.log(`\n${colors.blue}=== TEST 1: CONFIG LOADING ===${colors.reset}`);
  
  try {
    // Check if config exists
    if (!config) {
      throw new Error('Config not found');
    }

    printTest('Config object exists', !!config);
    printTest('AWS config exists', !!config.aws);
    printTest('Redis config exists', !!config.redis);
    printTest('Queue config exists', !!config.queue);
    printTest('Cache config exists', !!config.cache);

    // Print loaded config (without secrets)
    console.log(`\n📋 Loaded Configuration:`);
    console.log(`   Environment: ${config.environment}`);
    console.log(`   AWS Region: ${config.aws.region}`);
    console.log(`   Redis Host: ${config.redis.host}:${config.redis.port}`);
    console.log(`   Queue Max Messages: ${config.queue.maxMessages}`);
    console.log(`   Cache Default TTL: ${config.cache.defaultTTL}s`);

  } catch (error) {
    printTest('Config Loading', false, error);
  }
}

/**
 * ============================================================
 * TEST 2: REDIS CACHE MANAGER
 * ============================================================
 */
async function testCacheManager() {
  console.log(`\n${colors.blue}=== TEST 2: REDIS CACHE MANAGER ===${colors.reset}`);
  
  try {
    // Test 1: Set data in cache
    const testKey = 'test:user:123';
    const testData = { name: 'John Doe', email: 'john@example.com' };

    console.log(`\n📝 Setting cache with key: ${testKey}`);
    const setResult = await cache.manager.setWithTTL(
      testKey,
      testData,
      10  // 10 second TTL for testing
    );
    printTest('Cache SET operation', setResult === true);

    // Wait a moment for Redis to process
    await new Promise(resolve => setTimeout(resolve, 100));

    // Test 2: Get data from cache
    console.log(`\n📖 Getting cache with key: ${testKey}`);
    const getData = await cache.manager.get(testKey);
    printTest('Cache GET operation', getData !== null);

    if (getData) {
      console.log(`   Retrieved data:`, getData);
      printTest('Retrieved data matches original', JSON.stringify(getData) === JSON.stringify(testData));
    }

    // Test 3: Delete from cache
    console.log(`\n🗑️  Deleting cache with key: ${testKey}`);
    const deleteResult = await cache.manager.delete(testKey);
    printTest('Cache DELETE operation', deleteResult === true);

    // Test 4: Verify deletion (should not exist)
    const verifyDeleted = await cache.manager.get(testKey);
    printTest('Verify data deleted', verifyDeleted === null);

    // Test 5: Test TTL expiration
    console.log(`\n⏱️  Testing TTL expiration (3 second TTL)...`);
    const expireKey = 'test:expire:key';
    await cache.manager.setWithTTL(expireKey, { test: 'data' }, 3);
    
    // Check immediately
    const beforeExpire = await cache.manager.get(expireKey);
    printTest('Data exists before TTL expires', beforeExpire !== null);

    // Wait for expiration
    console.log(`   Waiting 4 seconds for TTL to expire...`);
    await new Promise(resolve => setTimeout(resolve, 4000));

    // Check after expiration
    const afterExpire = await cache.manager.get(expireKey);
    printTest('Data expired after TTL', afterExpire === null);

  } catch (error) {
    printTest('Cache Manager Tests', false, error);
  }
}

/**
 * ============================================================
 * TEST 3: RATE LIMITER
 * ============================================================
 */
async function testRateLimiter() {
  console.log(`\n${colors.blue}=== TEST 3: RATE LIMITER ===${colors.reset}`);
  
  try {
    const userId = 'user:test:123';
    const maxRequests = 3;
    const windowSeconds = 10;

    console.log(`\n🔐 Testing rate limiter with: ${maxRequests} requests per ${windowSeconds} seconds`);

    // Test 1: First request (should be allowed)
    let allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request 1 allowed', allowed === true);

    // Test 2: Second request (should be allowed)
    allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request 2 allowed', allowed === true);

    // Test 3: Third request (should be allowed)
    allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request 3 allowed', allowed === true);

    // Test 4: Fourth request (should be BLOCKED)
    allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request 4 blocked (exceeds limit)', allowed === false);

    // Test 5: Fifth request (should still be BLOCKED)
    allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request 5 blocked (still exceeds limit)', allowed === false);

    // Test 6: Reset rate limit
    const resetResult = await cache.rateLimiter.reset(userId);
    printTest('Rate limit reset', resetResult === true);

    // Test 7: After reset, request should be allowed again
    allowed = await cache.rateLimiter.isAllowed(userId, maxRequests, windowSeconds);
    printTest('Request allowed after reset', allowed === true);

  } catch (error) {
    printTest('Rate Limiter Tests', false, error);
  }
}

/**
 * ============================================================
 * TEST 4: SQS PRODUCER (with Mock)
 * ============================================================
 */
async function testSQSProducer() {
  console.log(`\n${colors.blue}=== TEST 4: SQS PRODUCER ===${colors.reset}`);
  
  try {
    // Check if queue URLs are configured
    if (!config.aws.sqs.notificationQueue) {
      console.log(`${colors.yellow}⚠️  SKIPPED: SQS queue URLs not configured in .env${colors.reset}`);
      return;
    }

    console.log(`\n📨 Testing SQS Producer...`);
    console.log(`   Queue URL: ${config.aws.sqs.notificationQueue.split('/').pop()}`);

    // Check if credentials are valid
    if (!config.aws.accessKeyId || config.aws.accessKeyId === 'your_aws_access_key_here') {
      console.log(`${colors.yellow}⚠️  SKIPPED: AWS credentials not configured in .env${colors.reset}`);
      return;
    }

    // Test: Send message
    const testMessage = {
      type: 'TEST_MESSAGE',
      timestamp: new Date().toISOString(),
      data: { test: 'data' }
    };

    console.log(`   Message: ${JSON.stringify(testMessage)}`);

    const result = await queue.producer.sendMessage(
      config.aws.sqs.notificationQueue,
      testMessage
    );

    printTest('Message sent to SQS', !!result.MessageId);

    if (result.MessageId) {
      console.log(`   MessageId: ${result.MessageId}`);
    }

  } catch (error) {
    if (error.message.includes('InvalidClientTokenId') || 
        error.message.includes('credentials') ||
        error.message.includes('ECONNREFUSED')) {
      console.log(`${colors.yellow}⚠️  SKIPPED: AWS credentials invalid or AWS not accessible${colors.reset}`);
      console.log(`   Error: ${error.message}`);
    } else {
      printTest('SQS Producer Test', false, error);
    }
  }
}

/**
 * ============================================================
 * TEST 5: SQS CONSUMER (Manual Test)
 * ============================================================
 */
async function testSQSConsumer() {
  console.log(`\n${colors.blue}=== TEST 5: SQS CONSUMER (Manual) ===${colors.reset}`);
  
  console.log(`${colors.yellow}ℹ️  MANUAL TEST REQUIRED${colors.reset}`);
  console.log(`\nTo test SQS Consumer:`);
  console.log(`\n1. Create a consumer.js file:`);
  console.log(`\`\`\`javascript`);
  console.log(`const { queue, config } = require('./index');`);
  console.log(`\nconst handler = async (message) => {`);
  console.log(`  console.log('Received message:', message);`);
  console.log(`};`);
  console.log(`\nqueue.consumer.startConsuming(`);
  console.log(`  config.aws.sqs.notificationQueue,`);
  console.log(`  handler`);
  console.log(`);`);
  console.log(`\`\`\`\n`);
  console.log(`2. Run in terminal: node consumer.js`);
  console.log(`3. In another terminal, send a message using test-helper.js`);
}

/**
 * ============================================================
 * MAIN TEST RUNNER
 * ============================================================
 */
async function runAllTests() {
  console.log(`\n${colors.blue}╔════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.blue}║   AWS SQS & Redis Helper Module - Test Suite         ║${colors.reset}`);
  console.log(`${colors.blue}╚════════════════════════════════════════════════════════╝${colors.reset}`);

  try {
    // Run all tests
    await testConfigLoading();
    await testCacheManager();
    await testRateLimiter();
    await testSQSProducer();
    await testSQSConsumer();

    console.log(`\n${colors.blue}╔════════════════════════════════════════════════════════╗${colors.reset}`);
    console.log(`${colors.blue}║   Tests Complete!                                      ║${colors.reset}`);
    console.log(`${colors.blue}╚════════════════════════════════════════════════════════╝${colors.reset}\n`);

    // Exit after tests
    setTimeout(() => {
      process.exit(0);
    }, 1000);

  } catch (error) {
    console.error(`${colors.red}❌ Fatal Error:${colors.reset}`, error);
    process.exit(1);
  }
}

// Run tests
runAllTests().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});
