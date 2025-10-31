# AWS SQS & Redis Helper Module

A universal, production-ready helper module for AWS SQS queue management and Redis caching with centralized configuration. Designed to be reused across multiple projects with a simple `npm install`.

## 🚀 Overview

This helper module provides:

- **Queue Management** with AWS Simple Queue Service (SQS)
- **Caching** with Redis for performance optimization
- **Rate Limiting** to prevent abuse and control request frequency
- **Asynchronous Processing** for improved scalability
- **Universal Configuration** - One config file for all projects
- **Producer-Consumer Pattern** for non-blocking operations
- **Dead Letter Queue (DLQ)** support for failed messages
- **Modular Architecture** with separated concerns

## 📋 Features

- **SQS Producer** - Send messages to AWS SQS queues
- **SQS Consumer** - Receive and process messages asynchronously
- **Redis Cache Manager** - Store/retrieve data with automatic TTL expiration
- **Rate Limiter** - Prevent abuse by limiting requests per identifier
- **Universal Config System** - All credentials in one place, used by all projects
- **Environment-based Configuration** for security
- **Comprehensive Error Handling** and logging

## 🏗️ Architecture

```
┌─────────────────────────────────┐
│   aws-sqs-redis-helper          │
│   (Reusable Module)             │
│                                 │
│  ┌─────────────────────────┐   │
│  │  config/                │   │
│  │  - universal-config.js  │   │ ← Reads from .env
│  └─────────────────────────┘   │
│            ↓                    │
│  ┌─────────────────────────┐   │
│  │  queue/                 │   │
│  │  - producer.js          │   │ ← Uses config
│  │  - consumer.js          │   │
│  └─────────────────────────┘   │
│            ↓                    │
│  ┌─────────────────────────┐   │
│  │  cache/                 │   │
│  │  - index.js             │   │ ← Uses config
│  │  - rateLimiter.js       │   │
│  └─────────────────────────┘   │
│            ↓                    │
│  ┌─────────────────────────┐   │
│  │  index.js               │   │
│  │  (Main Export)          │   │
│  └─────────────────────────┘   │
└─────────────────────────────────┘
         ↓
    ┌────────────────────┐
    │  Project A         │
    │  (atlantis)        │
    │  .env (own keys)   │
    └────────────────────┘
         ↓
    ┌────────────────────┐
    │  Project B         │
    │  (payroll)         │
    │  .env (own keys)   │
    └────────────────────┘
```

## 🛠️ Technology Stack

- **Node.js** - Runtime environment (v14+)
- **Express.js** - Web framework (for projects using this helper)
- **AWS SDK** - Cloud services integration
- **Redis/ioredis** - In-memory data store
- **SQS** - Message queuing service
- **dotenv** - Environment variable management
- **uuid** - Unique identifier generation

## 📁 Project Structure

```
aws-sqs-redis-helper/
├── cache/                    # Caching modules
│   ├── index.js             # Cache manager with TTL
│   └── rateLimiter.js       # Rate limiting implementation
├── config/                   # Configuration modules
│   └── universal-config.js  # Central config (reads .env from PROJECT)
├── queue/                    # Queue implementation
│   ├── producer.js          # Send messages to SQS
│   └── consumer.js          # Receive messages from SQS
├── docs/                     # Documentation
├── .env                      # DO NOT USE - For reference only
├── .env.example              # Template showing required variables
├── .gitignore               # Git ignore rules
├── index.js                 # Main export file
├── package.json             # Dependencies and metadata
├── package-lock.json        # Dependency lock file
├── README.md                # This file
├── SETUP_GUIDE.md           # Detailed setup instructions
├── test-helper.js           # Comprehensive test suite
└── test-consumer.js         # Manual consumer test
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** (version 14.0 or higher)
- **npm** (comes with Node.js)
- **AWS account** with SQS access
- **Redis server** (Docker or local installation)
- **AWS CLI** (optional, for queue management)

### Installation

#### Step 1: Install the Helper Module in Your Project

```bash
# From local folder (development)
npm install ../aws-sqs-redis-helper

# From Git repository (production)
npm install git+https://github.com/yourusername/aws-sqs-redis-helper.git
```

#### Step 2: Setup Redis

```bash
# Using Docker (Recommended)
docker run -d \
  --name redis-helper \
  -p 6379:6379 \
  redis:alpine

# Verify Redis is running
docker exec -it redis-helper redis-cli ping
# Should return: PONG
```

#### Step 3: Create .env File in YOUR PROJECT

**NOT in the helper module, but in your project that uses it:**

```bash
# In your project root
cp node_modules/aws-sqs-redis-helper/.env.example .env
```

#### Step 4: Configure Environment Variables

Edit your `.env` file with your credentials:

```env
# AWS Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_REGION=ap-southeast-2

# SQS Queue URLs
SQS_SHIFT_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_SHIFT_QUEUE
SQS_NOTIFICATION_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_NOTIFICATION_QUEUE
SQS_PAYROLL_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_PAYROLL_QUEUE
SQS_DLQ_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_DLQ_QUEUE

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Queue Settings
QUEUE_MAX_MESSAGES=10
QUEUE_WAIT_TIME=20
QUEUE_RETRY_DELAY=5000

# Cache Settings
CACHE_DEFAULT_TTL=3600
CACHE_STAFF_TTL=30
CACHE_PAYROLL_TTL=300

# Rate Limiting
RATE_LIMIT_WINDOW=60
RATE_LIMIT_MAX=5

# Environment
NODE_ENV=development
LOG_LEVEL=info
```

#### Step 5: Use in Your Project

```javascript
// In your project
const { queue, cache, config } = require('aws-sqs-redis-helper');

// Send message to queue
await queue.producer.sendMessage(
  config.aws.sqs.notificationQueue,
  { type: 'SEND_EMAIL', email: 'user@example.com' }
);

// Cache data
await cache.manager.setWithTTL(
  'user:123',
  { name: 'John Doe', email: 'john@example.com' },
  3600  // TTL in seconds
);

// Get from cache
const userData = await cache.manager.get('user:123');

// Start consuming messages
await queue.consumer.startConsuming(
  config.aws.sqs.notificationQueue,
  async (message) => {
    console.log('Processing message:', message);
    // Handle message
  }
);
```

## ⚙️ Configuration

### Environment Variables (.env)

Create `.env` in your PROJECT (not in helper):

```env
# AWS Configuration
AWS_ACCESS_KEY_ID=your_key_here
AWS_SECRET_ACCESS_KEY=your_secret_here
AWS_REGION=ap-southeast-2

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# SQS Queue URLs
SQS_SHIFT_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_SHIFT_QUEUE
SQS_NOTIFICATION_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_NOTIFICATION_QUEUE
SQS_PAYROLL_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_PAYROLL_QUEUE
SQS_DLQ_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/YOUR_ACCOUNT_ID/SQS_DLQ_QUEUE

# Cache Settings
CACHE_DEFAULT_TTL=3600
RATE_LIMIT_WINDOW=60
RATE_LIMIT_MAX=5

NODE_ENV=development
```

### AWS SQS Setup

#### Create Queues Using AWS Console

1. Go to **AWS Console → SQS**
2. Create these queues:
   - `SQS_SHIFT_QUEUE`
   - `SQS_NOTIFICATION_QUEUE`
   - `SQS_PAYROLL_QUEUE`
   - `SQS_DLQ_QUEUE` (Dead Letter Queue)
3. For each main queue, configure **Dead Letter Queue**:
   - Select the queue → **Edit** → **Dead-letter queue**
   - Choose `SQS_DLQ_QUEUE`
   - Set **Maximum receives** to `5`

#### Create Queues Using AWS CLI

```bash
# Create queues
aws sqs create-queue --queue-name SQS_SHIFT_QUEUE --region ap-southeast-2
aws sqs create-queue --queue-name SQS_NOTIFICATION_QUEUE --region ap-southeast-2
aws sqs create-queue --queue-name SQS_PAYROLL_QUEUE --region ap-southeast-2
aws sqs create-queue --queue-name SQS_DLQ_QUEUE --region ap-southeast-2

# Get queue URLs
aws sqs get-queue-url --queue-name SQS_SHIFT_QUEUE --region ap-southeast-2
```

### IAM Permissions

Ensure your AWS IAM user has these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "sqs:CreateQueue",
        "sqs:DeleteQueue",
        "sqs:GetQueueAttributes",
        "sqs:GetQueueUrl",
        "sqs:ListQueues",
        "sqs:SendMessage",
        "sqs:ReceiveMessage",
        "sqs:DeleteMessage",
        "sqs:SetQueueAttributes"
      ],
      "Resource": "arn:aws:sqs:*:*:*"
    }
  ]
}
```

## 📚 API Documentation

### Queue Producer

```javascript
const { queue, config } = require('aws-sqs-redis-helper');

// Send single message
await queue.producer.sendMessage(
  config.aws.sqs.notificationQueue,
  { type: 'EMAIL', email: 'user@example.com' }
);

// Send batch messages
await queue.producer.sendBatch(
  config.aws.sqs.notificationQueue,
  [
    { type: 'EMAIL', email: 'user1@example.com' },
    { type: 'EMAIL', email: 'user2@example.com' }
  ]
);

// Get queue attributes
await queue.producer.getQueueAttributes(config.aws.sqs.notificationQueue);
```

### Queue Consumer

```javascript
const { queue, config } = require('aws-sqs-redis-helper');

// Define message handler
const handler = async (message) => {
  console.log('Processing:', message.type);
  // Do your work here
};

// Start consuming
await queue.consumer.startConsuming(
  config.aws.sqs.notificationQueue,
  handler,
  {
    maxMessages: 10,      // Optional: override config
    waitTimeSeconds: 20,
    retryDelayMs: 5000
  }
);

// Stop consuming
queue.consumer.stopConsuming();
```

### Cache Manager

```javascript
const { cache, config } = require('aws-sqs-redis-helper');

// Set with TTL
await cache.manager.setWithTTL('key', { data: 'value' }, 3600);

// Get
const data = await cache.manager.get('key');

// Delete
await cache.manager.delete('key');

// Clear all
await cache.manager.clear();

// Get stats
await cache.manager.getStats();
```

### Rate Limiter

```javascript
const { cache } = require('aws-sqs-redis-helper');

// Check limit: 5 requests per 60 seconds
const allowed = await cache.rateLimiter.isAllowed('userId:123', 5, 60);

if (!allowed) {
  // Handle rate limit exceeded
}

// Reset
await cache.rateLimiter.reset('userId:123');

// Get remaining
const remaining = await cache.rateLimiter.getRemaining('userId:123', 5);
```

## 🧪 Testing

### Run Comprehensive Test Suite

```bash
cd aws-sqs-redis-helper

# Install dependencies
npm install

# Run all tests
node test-helper.js
```

Expected output:
```
✅ PASS: Config object exists
✅ PASS: Cache SET operation
✅ PASS: Cache GET operation
✅ PASS: Rate limit blocking
✅ PASS: Message sent to SQS
```

### Manual Consumer Test

#### Terminal 1: Start Consumer

```bash
node test-consumer.js
```

Consumer will wait for messages.

#### Terminal 2: Send Test Message

```javascript
const { queue, config } = require('./index');

queue.producer.sendMessage(
  config.aws.sqs.notificationQueue,
  { type: 'TEST', data: 'Hello World' }
);
```

Consumer should receive and process the message.

## 🔄 Data Flow

### Typical Workflow

```
1. Your API sends request
   ↓
2. Call queue.producer.sendMessage()
   ↓
3. Message added to SQS queue (instant)
   ↓
4. API responds immediately (user gets fast response)
   ↓
5. Background consumer polls queue
   ↓
6. Receives message and calls handler
   ↓
7. Handler processes message (email, payment, etc)
   ↓
8. Message deleted from queue (marked complete)
```

## 💾 Caching Strategy

### Cache Patterns

| Data | Key Pattern | TTL | Purpose |
|------|-------------|-----|---------|
| Staff Info | `staff:{location}` | 30s | Reduce DB queries |
| Payroll Status | `payroll:{shiftId}` | 300s | Track processing |
| Rate Limit | `rate:{type}:{id}` | Dynamic | Prevent abuse |

## 🚨 Error Handling

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| `ECONNREFUSED` Redis | Redis not running | Start Redis: `redis-cli ping` |
| `InvalidClientTokenId` | Wrong AWS credentials | Verify in .env or `aws configure` |
| `NonExistentQueue` | Queue doesn't exist | Create queue in AWS Console/CLI |
| `AccessDenied` | Insufficient permissions | Check IAM policy has SQS permissions |

## 📈 Performance Tips

- Use batch sending for multiple messages
- Enable Redis persistence for production
- Run multiple consumer instances for scale
- Monitor queue depth for bottlenecks
- Implement connection pooling for databases

## 🔒 Security Best Practices

- **Never commit .env files** - Use .gitignore
- **Use IAM roles** instead of access keys when possible
- **Rotate credentials** regularly
- **Enable queue encryption** in AWS
- **Monitor queue depth** for DoS attacks
- **Use VPN/Private endpoints** for Redis in production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature/your-feature`
5. Submit a Pull Request

## 📄 License

MIT License - See LICENSE file for details

## 🆘 Support

For questions or issues:

- Check SETUP_GUIDE.md for detailed instructions
- Review AWS SQS documentation
- Review Redis documentation
- Create an issue on GitHub

## 📝 Changelog

### v1.0.0 (2025-10-31)
- Initial release
- SQS Producer and Consumer
- Redis Cache Manager
- Rate Limiter
- Universal Configuration System
- Comprehensive testing

---

**Note:** This is a production-ready helper module. For enterprise use, ensure proper monitoring, logging, and security measures are in place.
