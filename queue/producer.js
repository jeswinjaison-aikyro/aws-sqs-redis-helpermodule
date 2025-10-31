/**
 * ============================================================
 * SQS PRODUCER HELPER
 * ============================================================
 * 
 * Sends messages to AWS SQS queues.
 * Uses the universal config system for all credentials.
 */

const AWS = require('aws-sdk');
const universalConfig = require('../config/universal-config');

class SQSProducer {
  constructor(overrideConfig = {}) {
    /**
     * MERGE CONFIGS:
     * This allows projects to override specific settings if needed,
     * but defaults to universal config.
     */
    const awsConfig = {
      ...universalConfig.aws,
      ...overrideConfig
    };

    // Create AWS SQS client with credentials from config
    this.sqs = new AWS.SQS({
      region: awsConfig.region,
      accessKeyId: awsConfig.accessKeyId,
      secretAccessKey: awsConfig.secretAccessKey
    });

    // Store queue URLs for easy access
    this.queueUrls = universalConfig.aws.sqs;

    console.log(`✅ SQS Producer initialized`);
  }

  /**
   * SEND SINGLE MESSAGE
   * 
   * @param {string} queueUrl - Full URL of SQS queue
   * @param {object} messageBody - Message content (will be stringified)
   * @returns {object} AWS response with MessageId
   * 
   * EXAMPLE:
   * await producer.sendMessage(
   *   config.aws.sqs.notificationQueue,
   *   { type: 'SEND_EMAIL', email: 'user@example.com' }
   * );
   */
  async sendMessage(queueUrl, messageBody) {
    try {
      // Validate queue URL
      if (!queueUrl) {
        throw new Error('Queue URL is required');
      }

      // Prepare SQS message parameters
      const params = {
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify(messageBody),  // Convert to JSON string
        MessageAttributes: {
          timestamp: {
            StringValue: new Date().toISOString(),
            DataType: 'String'
          },
          messageId: {
            StringValue: `msg-${Date.now()}`,
            DataType: 'String'
          }
        }
      };

      // Send message to AWS SQS
      const result = await this.sqs.sendMessage(params).promise();

      console.log(`✅ Message sent to SQS`);
      console.log(`   Queue: ${queueUrl.split('/').pop()}`);
      console.log(`   MessageId: ${result.MessageId}`);

      return result;

    } catch (error) {
      console.error(`❌ Error sending message to SQS:`, error.message);
      throw error;
    }
  }

  /**
   * SEND BATCH MESSAGES
   * More efficient for sending multiple messages at once.
   * 
   * @param {string} queueUrl - Queue URL
   * @param {array} messages - Array of message objects
   * @returns {object} AWS batch response
   * 
   * EXAMPLE:
   * await producer.sendBatch(
   *   config.aws.sqs.notificationQueue,
   *   [
   *     { type: 'EMAIL', email: 'user1@example.com' },
   *     { type: 'EMAIL', email: 'user2@example.com' }
   *   ]
   * );
   */
  async sendBatch(queueUrl, messages) {
    try {
      // Convert messages to SQS batch format
      const entries = messages.map((msg, index) => ({
        Id: `${index}`,
        MessageBody: JSON.stringify(msg)
      }));

      const params = {
        QueueUrl: queueUrl,
        Entries: entries
      };

      // Send batch to AWS SQS
      const result = await this.sqs.sendMessageBatch(params).promise();

      console.log(`✅ Batch sent to SQS`);
      console.log(`   Successful: ${result.Successful.length}`);
      console.log(`   Failed: ${result.Failed.length}`);

      return result;

    } catch (error) {
      console.error(`❌ Error sending batch:`, error.message);
      throw error;
    }
  }

  /**
   * GET QUEUE ATTRIBUTES (for monitoring)
   * Shows queue statistics like message count, delays, etc.
   */
  async getQueueAttributes(queueUrl) {
    try {
      const params = {
        QueueUrl: queueUrl,
        AttributeNames: ['All']
      };

      const result = await this.sqs.getQueueAttributes(params).promise();

      console.log(`ℹ️  Queue Attributes:`);
      console.log(`   Messages Available: ${result.Attributes.ApproximateNumberOfMessages}`);
      console.log(`   Messages in Flight: ${result.Attributes.ApproximateNumberOfMessagesNotVisible}`);

      return result.Attributes;

    } catch (error) {
      console.error(`❌ Error getting queue attributes:`, error.message);
      throw error;
    }
  }
}

// Export a singleton instance (same instance used everywhere)
module.exports = new SQSProducer();
