/**
 * ============================================================
 * SQS CONSUMER HELPER
 * ============================================================
 * 
 * Receives and processes messages from AWS SQS queues.
 * Runs as a background worker.
 */

const AWS = require('aws-sdk');
const universalConfig = require('../config/universal-config');

class SQSConsumer {
  constructor(overrideConfig = {}) {
    const awsConfig = {
      ...universalConfig.aws,
      ...overrideConfig
    };

    // Create AWS SQS client
    this.sqs = new AWS.SQS({
      region: awsConfig.region,
      accessKeyId: awsConfig.accessKeyId,
      secretAccessKey: awsConfig.secretAccessKey
    });

    // Store queue config
    this.queueConfig = universalConfig.queue;
    this.isRunning = false;

    console.log(`✅ SQS Consumer initialized`);
  }

  /**
   * START CONSUMING MESSAGES
   * 
   * Polls the queue continuously and processes messages.
   * This runs forever until stopConsuming() is called.
   * 
   * @param {string} queueUrl - Queue URL to listen to
   * @param {function} handler - Function to process each message
   * @param {object} options - Override queue settings (optional)
   * 
   * EXAMPLE:
   * const handler = async (message) => {
   *   console.log('Processing:', message.type);
   *   // Do work here
   * };
   * 
   * await consumer.startConsuming(
   *   config.aws.sqs.notificationQueue,
   *   handler
   * );
   */
  async startConsuming(queueUrl, handler, options = {}) {
    this.isRunning = true;

    // Merge config with overrides
    const config = {
      maxMessages: options.maxMessages || this.queueConfig.maxMessages,
      waitTimeSeconds: options.waitTimeSeconds || this.queueConfig.waitTimeSeconds,
      retryDelayMs: options.retryDelayMs || this.queueConfig.retryDelayMs
    };

    console.log(`🔄 Consumer started`);
    console.log(`   Queue: ${queueUrl.split('/').pop()}`);
    console.log(`   Max Messages: ${config.maxMessages}`);
    console.log(`   Wait Time: ${config.waitTimeSeconds}s`);

    /**
     * INFINITE LOOP: Keeps running until stopConsuming() is called
     * This is the main consumer loop
     */
    while (this.isRunning) {
      try {
        // Prepare request parameters
        const params = {
          QueueUrl: queueUrl,
          MaxNumberOfMessages: config.maxMessages,
          WaitTimeSeconds: config.waitTimeSeconds  // Long polling
        };

        // Request messages from AWS SQS
        const data = await this.sqs.receiveMessage(params).promise();

        // Check if messages were received
        if (data.Messages) {
          console.log(`📥 Received ${data.Messages.length} message(s)`);

          // Process each message one by one
          for (const message of data.Messages) {
            await this.processMessage(message, queueUrl, handler);
          }
        } else {
          console.log(`⏳ No messages, waiting...`);
        }

      } catch (error) {
        console.error(`❌ Error polling queue:`, error.message);
        // Wait before retrying to avoid hammering the API
        await new Promise(resolve => setTimeout(resolve, config.retryDelayMs));
      }
    }
  }

  /**
   * PROCESS INDIVIDUAL MESSAGE
   * Internal function to handle a single message.
   * 
   * @private
   */
  async processMessage(message, queueUrl, handler) {
    try {
      // Parse message body (convert JSON string to object)
      const messageBody = JSON.parse(message.Body);

      console.log(`⚙️  Processing message: ${messageBody.type || 'UNKNOWN'}`);

      // Call the handler function provided by the project
      if (handler && typeof handler === 'function') {
        await handler(messageBody);
      }

      // Delete message from queue (mark as processed)
      await this.deleteMessage(message.ReceiptHandle, queueUrl);
      console.log(`✅ Message processed and deleted`);

    } catch (error) {
      console.error(`❌ Error processing message:`, error.message);
      // Message stays in queue for retry
      // After maxReceiveCount, it goes to DLQ (Dead Letter Queue)
    }
  }

  /**
   * DELETE MESSAGE FROM QUEUE
   * Tells SQS the message was processed and can be removed.
   * 
   * @private
   */
  async deleteMessage(receiptHandle, queueUrl) {
    try {
      await this.sqs.deleteMessage({
        QueueUrl: queueUrl,
        ReceiptHandle: receiptHandle
      }).promise();

    } catch (error) {
      console.error(`❌ Error deleting message:`, error.message);
    }
  }

  /**
   * STOP CONSUMING
   * Gracefully stops the consumer loop.
   */
  stopConsuming() {
    this.isRunning = false;
    console.log(`🛑 Consumer stopped`);
  }
}

module.exports = new SQSConsumer();
