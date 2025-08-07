import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { WebhookController } from './controllers/WebhookController';
import { DatabaseConnection } from './utils/Database';
import { Logger } from './utils/Logger';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env['PORT'] || 3000;
const logger = new Logger();

// Initialize webhook controller
let webhookController: WebhookController;

try {
  webhookController = new WebhookController();
  logger.info('WebhookController initialized successfully');
} catch (error) {
  logger.error('Failed to initialize WebhookController', error);
  process.exit(1);
}

// Middleware
app.use(helmet());
app.use(cors());

// Raw body parser for webhook signature verification
app.use('/webhook', express.raw({ type: 'application/json' }), (req, res, next) => {
  // Store raw body for signature verification
  (req as any).rawBody = req.body;
  // Parse JSON for easier handling
  req.body = JSON.parse(req.body.toString());
  next();
});

// Regular JSON parser for other endpoints
app.use(express.json());

// Health check endpoint
app.get('/health', async (_req, res) => {
  try {
    const dbHealthy = await DatabaseConnection.healthCheck();
    const webhookInfo = webhookController.getWebhookInfo();
    
    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      database: dbHealthy ? 'connected' : 'disconnected',
      webhook: {
        configured: webhookInfo.hasAccessToken && webhookInfo.hasVerifyToken,
        phoneNumberId: webhookInfo.phoneNumberId,
      },
    });
  } catch (error) {
    logger.error('Health check failed', error);
    res.status(500).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
    });
  }
});

// WhatsApp webhook endpoints
app.get('/webhook', (req, res) => {
  webhookController.handleWebhookVerification(req, res);
});

app.post('/webhook', async (req, res) => {
  await webhookController.handleWebhookMessage(req, res);
});

// Test endpoint for sending messages (development only)
if (process.env['NODE_ENV'] === 'development') {
  app.post('/test/send-message', async (req, res) => {
    try {
      const { phoneNumber, message } = req.body;
      
      if (!phoneNumber || !message) {
        return res.status(400).json({ error: 'phoneNumber and message are required' });
      }

      await webhookController.sendTextMessage(phoneNumber, message);
      
      res.status(200).json({ 
        success: true, 
        message: 'Message sent successfully' 
      });
    } catch (error) {
      logger.error('Error sending test message', error);
      res.status(500).json({ 
        error: 'Failed to send message',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}

// Error handling middleware
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', error, { 
    method: req.method, 
    url: req.url,
    body: req.body 
  });
  
  res.status(500).json({
    error: 'Internal Server Error',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
    timestamp: new Date().toISOString(),
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await DatabaseConnection.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await DatabaseConnection.disconnect();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  logger.info(`WhatsApp Appointment Bot server running on port ${PORT}`);
});

export default app;