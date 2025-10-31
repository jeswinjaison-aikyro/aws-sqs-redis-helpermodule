const { queue, config } = require('./index');

const handler = async (message) => {
  console.log('Received message:', message);
};

queue.consumer.startConsuming(
  config.aws.sqs.notificationQueue,  // Your queue URL from config
  handler
);
