# AWS SQS & Redis Helper Module - Setup Guide

Complete step-by-step guide to setup, configure, and use the aws-sqs-redis-helper module.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [AWS Setup](#aws-setup)
4. [Redis Setup](#redis-setup)
5. [Environment Configuration](#environment-configuration)
6. [Verification & Testing](#verification--testing)
7. [Usage in Your Projects](#usage-in-your-projects)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

Ensure you have the following installed:

```bash
# Check Node.js version (should be 14 or higher)
node --version

# Check npm version
npm --version

# Verify Git is installed
git --version
```

If not installed, download from:
- **Node.js**: https://nodejs.org/
- **Git**: https://git-scm.com/
- **AWS CLI** (optional): https://aws.amazon.com/cli/

### Required Accounts & Access

- Active **AWS account** with access to SQS
- **IAM user credentials** with SQS permissions
- Understanding of your AWS **region** and **account ID**

### System Requirements

- **RAM**: Minimum 512 MB
- **Storage**: 100 MB free disk space
- **Network**: Internet connectivity for AWS and Redis

---

## Installation

### Step 1: Install the Helper Module in Your Project

Navigate to your project directory and install:

```bash
# For local development (from folder)
npm install ../aws-sqs-redis-helper

# For from GitHub (production)
npm install git+https://github.com/yourusername/aws-sqs-redis-helper.git
```

### Step 2: Verify Installation

```bash
# Check if helper module is installed
npm list aws-sqs-redis-helper

# Or check node_modules
ls node_modules/ | grep aws-sqs-redis-helper
```

---

## AWS Setup

### Step 1: Create IAM User (if needed)

```bash
# Using AWS CLI
aws iam create-user --user-name sqs-redis-helper-user
```

Or via AWS Console:
1. Go to **IAM → Users → Create User**
2. Enter username: `sqs-redis-helper-user`
3. Select **Access key - Programmatic access**
4. Proceed to attach policies

### Step 2: Attach SQS Permissions

#### Option A: Full SQS Access (for development)

Attach policy: **AmazonSQSFullAccess**

#### Option B: Custom Minimal Permissions (for production)

Create a custom policy with:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "sqs:SendMessage",
        "sqs:ReceiveMessage",
        "sqs:DeleteMessage",
        "sqs:GetQueueUrl",
        "sqs:GetQueueAttributes",
        "sqs:ListQueues"
      ],
      "Resource": "arn:aws:sqs:*:*:SQS_*"
    }
  ]
}
```

### Step 3: Get AWS Credentials

After creating IAM user:

```
Access Key ID: ABC123DEF456GHI789JK
Secret Access Key: xyz+/1234567890abcdefghijklmnopqrstuvwxyz
```

**Save these securely!** You'll need them for `.env` file.

### Step 4: Create SQS Queues

#### Using AWS Console

1. Go to **AWS Console → SQS**
2. Click **Create Queue**
3. Create these queues:
   - `SQS_SHIFT_QUEUE`
   - `SQS_NOTIFICATION_QUEUE`
   - `SQS_PAYROLL_QUEUE`
   - `SQS_DLQ_QUEUE` (Standard Queue)

4. For each main queue, set up Dead Letter Queue:
   - Select queue → **Edit**
   - Scroll to **Dead-letter queue settings**
   - Select `SQS_DLQ_QUEUE`
   - Set **Maximum receives** to `5`
   - Save

#### Using AWS CLI

```bash
#!/bin/bash
REGION="ap-southeast-2"

# Create queues
echo "Creating SQS queues..."
aws sqs create-queue --queue-name SQS_SHIFT_QUEUE --region $REGION
aws sqs create-queue --queue-name SQS_NOTIFICATION_QUEUE --region $REGION
aws sqs create-queue --queue-name SQS_PAYROLL_QUEUE --region $REGION
aws sqs create-queue --queue-name SQS_DLQ_QUEUE --region $REGION

# Get queue URLs
SHIFT=$(aws sqs get-queue-url --queue-name SQS_SHIFT_QUEUE --region $REGION --query 'QueueUrl' --output text)
NOTIFY=$(aws sqs get-queue-url --queue-name SQS_NOTIFICATION_QUEUE --region $REGION --query 'QueueUrl' --output text)
PAYROLL=$(aws sqs get-queue-url --queue-name SQS_PAYROLL_QUEUE --region $REGION --query 'QueueUrl' --output text)
DLQ=$(aws sqs get-queue-url --queue-name SQS_DLQ_QUEUE --region $REGION --query 'QueueUrl' --output text)

echo "Queue URLs:"
echo "SQS_SHIFT_QUEUE=$SHIFT"
echo "SQS_NOTIFICATION_QUEUE=$NOTIFY"
echo "SQS_PAYROLL_QUEUE=$PAYROLL"
echo "SQS_DLQ_QUEUE=$DLQ"
```

### Step 5: Verify AWS Setup

```bash
# Test AWS CLI access
aws sts get-caller-identity

# List created queues
aws sqs list-queues --region ap-southeast-2
```

---

## Redis Setup

### Option A: Docker (Recommended for Windows/Mac)

#### Prerequisites

- Docker Desktop installed from https://www.docker.com/

#### Run Redis Container

```bash
# Basic Redis (no persistence)
docker run -d \
  --name redis-helper \
  -p 6379:6379 \
  redis:alpine

# Redis with persistence (recommended)
docker run -d \
  --name redis-helper \
  -p 6379:6379 \
  -v redis-data:/data \
  redis:alpine \
  redis-server --appendonly yes
```

#### Verify Redis is Running

```bash
# Check container status
docker ps | grep redis-helper

# Test Redis connection
docker exec -it redis-helper redis-cli ping
# Should return: PONG
```

#### Stop Redis

```bash
docker stop redis-helper
docker rm redis-helper
```

### Option B: Local Installation on macOS

```bash
# Install Redis with Homebrew
brew install redis

# Start Redis service
brew services start redis

# Verify connection
redis-cli ping
# Should return: PONG

# Stop Redis
brew services stop redis
```

### Option C: Local Installation on Ubuntu/Debian

```bash
# Update package list
sudo apt update

# Install Redis
sudo apt install redis-server

# Start Redis service
sudo systemctl start redis-server

# Enable on boot
sudo systemctl enable redis-server

# Verify connection
redis-cli ping
# Should return: PONG

# Stop Redis
sudo systemctl stop redis-server
```

### Option D: Local Installation on Windows

1. Download Redis from: https://github.com/microsoftarchive/redis/releases
2. Download `.msi` file and run installer
3. Accept default installation settings
4. Redis should start automatically
5. Verify by opening **Services** and finding "Redis"

---

## Environment Configuration

### Step 1: Create .env File

**IMPORTANT:** Create `.env` in YOUR PROJECT, NOT in the helper module folder.

```bash
# Navigate to your project root
cd your-project

# Create .env file
touch .env
```

### Step 2: Use .env.example as Template

```bash
# Copy template from helper module
cp node_modules/aws-sqs-redis-helper/.env.example .env
```

### Step 3: Fill in Environment Variables

Edit your `.env` file with your actual values:

```env
# ========================================
# AWS CONFIGURATION
# ========================================
AWS_ACCESS_KEY_ID=your_actual_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_actual_aws_secret_access_key
AWS_REGION=ap-southeast-2

# ========================================
# SQS QUEUE URLS
# Get these from AWS Console or CLI output
# ========================================
SQS_SHIFT_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/123456789012/SQS_SHIFT_QUEUE
SQS_NOTIFICATION_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/123456789012/SQS_NOTIFICATION_QUEUE
SQS_PAYROLL_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/123456789012/SQS_PAYROLL_QUEUE
SQS_DLQ_QUEUE=https://sqs.ap-southeast-2.amazonaws.com/123456789012/SQS_DLQ_QUEUE

# ========================================
# REDIS CONFIGURATION
# ========================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# ========================================
# QUEUE SETTINGS
# ========================================
QUEUE_MAX_MESSAGES=10
QUEUE_WAIT_TIME=20
QUEUE_RETRY_DELAY=5000

# ========================================
# CACHE SETTINGS
# ========================================
CACHE_DEFAULT_TTL=3600
CACHE_STAFF_TTL=30
CACHE_PAYROLL_TTL=300

# ========================================
# RATE LIMITING
# ========================================
RATE_LIMIT_WINDOW=60
RATE_LIMIT_MAX=5

# ========================================
# ENVIRONMENT
# ========================================
NODE_ENV=development
LOG_LEVEL=info
```

### Step 4: Verify .env File

```bash
# Check file exists
cat .env

# Verify AWS credentials are filled (not template values)
grep AWS_ACCESS_KEY_ID .env
```

---

## Verification & Testing

### Pre-Test Checklist

```bash
# 1. Check Redis is running
redis-cli ping
# Should return: PONG

# 2. Check AWS credentials work
aws sts get-caller-identity

# 3. Check queue URLs exist
aws sqs list-queues --region ap-southeast-2

# 4. Verify .env file exists in your project
ls -la .env
```

### Run Test Suite

```bash
# Navigate to helper module
cd node_modules/aws-sqs-redis-helper

# Run comprehensive tests
node test-helper.js
```

Expected output with all PASS marks:
```
✅ PASS: Config object exists
✅ PASS: AWS config exists
✅ PASS: Redis config exists
✅ PASS: Cache SET operation
✅ PASS: Cache GET operation
✅ PASS: Request 1 allowed
✅ PASS: Request 4 blocked (exceeds limit)
✅ PASS: Message sent to SQS
```

### Manual Consumer Test

#### Terminal 1: Start Consumer

```bash
node test-consumer.js
```

Consumer will start polling and waiting for messages.

#### Terminal 2: Send Test Message

```javascript
// Create a test file: send-test-message.js
const { queue, config } = require('aws-sqs-redis-helper');

async function sendTest() {
  await queue.producer.sendMessage(
    config.aws.sqs.notificationQueue,
    {
      type: 'TEST_MESSAGE',
      timestamp: new Date().toISOString(),
      data: { test: 'Hello from test!' }
    }
  );
  console.log('Message sent!');
}

sendTest().catch(console.error);
```

Run:
```bash
node send-test-message.js
```

Terminal 1 consumer should output:
```
Received message: { type: 'TEST_MESSAGE', ... }
Message processed and deleted
```

---

## Usage in Your Projects

### Example 1: Express API with Queue

```javascript
// app.js
const express = require('express');
const { queue, cache, config } = require('aws-sqs-redis-helper');

const app = express();
app.use(express.json());

// Endpoint to send notification
app.post('/send-email', async (req, res) => {
  try {
    const { email, subject } = req.body;

    // Send to queue (non-blocking)
    await queue.producer.sendMessage(
      config.aws.sqs.notificationQueue,
      {
        type: 'SEND_EMAIL',
        email,
        subject,
        timestamp: new Date().toISOString()
      }
    );

    // Respond immediately
    res.json({ status: 'Email queued for sending' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000, () => console.log('API running on port 3000'));
```

### Example 2: Consumer Worker

```javascript
// consumer.js
const { queue, config } = require('aws-sqs-redis-helper');

const emailHandler = async (message) => {
  console.log(`Sending email to: ${message.email}`);
  // Call your email service here
  // await sendEmail(message.email, message.subject);
};

// Start consuming
queue.consumer.startConsuming(
  config.aws.sqs.notificationQueue,
  emailHandler
);
```

### Example 3: Caching with TTL

```javascript
const { cache, config } = require('aws-sqs-redis-helper');

async function cachedUserLookup(userId) {
  // Try cache first
  const cached = await cache.manager.get(`user:${userId}`);
  if (cached) {
    console.log('From cache');
    return cached;
  }

  // Cache miss, fetch from DB
  const user = await database.getUser(userId); // Your DB call

  // Store in cache for 1 hour
  await cache.manager.setWithTTL(
    `user:${userId}`,
    user,
    config.cache.defaultTTL
  );

  return user;
}
```

### Example 4: Rate Limiting

```javascript
const { cache } = require('aws-sqs-redis-helper');

app.post('/api/submit', async (req, res) => {
  const userId = req.user.id;

  // Check rate limit: 5 requests per 60 seconds
  const allowed = await cache.rateLimiter.isAllowed(userId, 5, 60);

  if (!allowed) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  // Process request
  res.json({ status: 'Success' });
});
```

---

## Troubleshooting

### Redis Issues

#### Problem: `redis-cli: command not found`

**Solution:**
```bash
# Docker: use exec
docker exec -it redis-helper redis-cli ping

# OR install Redis locally
# macOS: brew install redis
# Ubuntu: sudo apt install redis-server
```

#### Problem: `ECONNREFUSED` - Redis Connection Failed

**Solution:**
```bash
# Check if Redis is running
redis-cli ping

# If not running, start it:
# Docker
docker run -d --name redis-helper -p 6379:6379 redis:alpine

# macOS
brew services start redis

# Ubuntu
sudo systemctl start redis-server
```

#### Problem: `Stream isn't writeable`

**Solution:**
Ensure `enableOfflineQueue` is set to `true` in Redis config.

### AWS Issues

#### Problem: `InvalidClientTokenId` - Wrong AWS Credentials

**Solution:**
```bash
# Verify credentials in .env
cat .env | grep AWS_

# Test with AWS CLI
aws sts get-caller-identity

# If not working, reconfigure
aws configure
```

#### Problem: `NonExistentQueue` - Queue Not Found

**Solution:**
```bash
# Verify queue URLs
aws sqs list-queues --region ap-southeast-2

# Check queue URL format
# Should be: https://sqs.REGION.amazonaws.com/ACCOUNT_ID/QUEUE_NAME

# Recreate if needed
aws sqs create-queue --queue-name SQS_NOTIFICATION_QUEUE --region ap-southeast-2
```

#### Problem: `AccessDenied` - Insufficient Permissions

**Solution:**
1. Go to AWS Console → IAM → Users
2. Select your user
3. Click **Add permissions**
4. Attach **AmazonSQSFullAccess** (or custom policy)

### Configuration Issues

#### Problem: `undefined config` - .env Not Loading

**Solution:**
```bash
# Verify .env exists in PROJECT root
ls -la .env

# Check it has content
cat .env

# Ensure variables are set correctly (no spaces)
```

#### Problem: `Cannot find module` - Helper Not Installed

**Solution:**
```bash
# Install dependencies
npm install

# Check installation
npm list aws-sqs-redis-helper

# If still missing, reinstall
npm install ../aws-sqs-redis-helper
```

### Performance Issues

#### Problem: Messages Processing Slowly

**Solutions:**
1. Increase `QUEUE_MAX_MESSAGES` to fetch more messages
2. Run multiple consumer instances
3. Optimize handler function
4. Check Redis performance: `redis-cli INFO stats`

#### Problem: High Memory Usage

**Solutions:**
1. Reduce `CACHE_DEFAULT_TTL`
2. Clear old cache: `redis-cli FLUSHDB`
3. Implement cache eviction policy

---

## Quick Reference Commands

```bash
# Redis commands
redis-cli ping                    # Check Redis is running
redis-cli KEYS *                  # List all keys in cache
redis-cli GET key-name            # Get specific key
redis-cli DEL key-name            # Delete key
redis-cli FLUSHDB                 # Clear all cache

# AWS SQS commands
aws sqs list-queues --region ap-southeast-2
aws sqs get-queue-url --queue-name SQS_NOTIFICATION_QUEUE --region ap-southeast-2
aws sqs send-message --queue-url QUEUE_URL --message-body "test"
aws sqs receive-message --queue-url QUEUE_URL
aws sqs get-queue-attributes --queue-url QUEUE_URL --attribute-names All

# Helper Module commands
node test-helper.js              # Run full test suite
node test-consumer.js            # Run manual consumer
```

---

**Setup Complete!** Your helper module is ready to use. Start building! 🚀
