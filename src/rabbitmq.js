const amqp = require('amqplib');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672';
const QUEUE_NAME = 'logs';

let connection = null;
let channel = null;

async function getChannel() {
  if (channel) {
    return channel;
  }

  try {
    connection = await amqp.connect(RABBITMQ_URL);
    channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME, {
      durable: true
    });

    console.log('RabbitMQ connected and queue asserted');
    return channel;
  } catch (error) {
    console.error('Failed to connect to RabbitMQ:', error);
    throw error;
  }
}

async function publishLog(logEntry) {
  try {
    const ch = await getChannel();
    const message = JSON.stringify(logEntry);
    
    ch.sendToQueue(QUEUE_NAME, Buffer.from(message), {
      persistent: true
    });

    console.log('Published log:', logEntry);
  } catch (error) {
    console.error('Failed to publish log:', error);
    throw error;
  }
}

async function consumeAllLogs() {
  try {
    const ch = await getChannel();
    const logs = [];

    const queueInfo = await ch.checkQueue(QUEUE_NAME);
    const messageCount = queueInfo.messageCount;

    console.log(`Consuming ${messageCount} messages from queue`);

    for (let i = 0; i < messageCount; i++) {
      const msg = await ch.get(QUEUE_NAME, { noAck: false });
      
      if (msg) {
        const logEntry = JSON.parse(msg.content.toString());
        logs.push(logEntry);
        ch.ack(msg);
      }
    }

    console.log(`Consumed ${logs.length} logs`);
    return logs;
  } catch (error) {
    console.error('Failed to consume logs:', error);
    throw error;
  }
}

process.on('SIGINT', async () => {
  console.log('Closing RabbitMQ connection...');
  if (channel) await channel.close();
  if (connection) await connection.close();
  process.exit(0);
});

module.exports = { publishLog, consumeAllLogs };