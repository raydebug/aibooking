import axios from 'axios';
import { Request, Response } from 'express';
import {
  WhatsAppWebhookPayload,
  WhatsAppMessage,
  ParsedWhatsAppMessage,
  WhatsAppOutgoingMessage,
} from '../types/WhatsApp';
import { WhatsAppSerializer } from '../utils/WhatsAppSerializer';
import { WebhookSecurity } from '../utils/WebhookSecurity';
import { MessageLogModel } from '../models/MessageLog';
import { Logger } from '../utils/Logger';

export interface IWebhookController {
  handleIncomingMessage(payload: WhatsAppWebhookPayload): Promise<ParsedWhatsAppMessage[]>;
  verifyWebhook(token: string): boolean;
  sendMessage(phoneNumber: string, message: WhatsAppMessage): Promise<void>;
  handleWebhookVerification(req: Request, res: Response): void;
  handleWebhookMessage(req: Request, res: Response): Promise<void>;
}

export class WebhookController implements IWebhookController {
  private readonly logger: Logger;
  private readonly accessToken: string;
  private readonly phoneNumberId: string;
  private readonly verifyToken: string;
  private readonly webhookSecret?: string;

  constructor() {
    this.logger = new Logger();
    
    // Load configuration from environment
    this.accessToken = process.env['WHATSAPP_ACCESS_TOKEN'] || '';
    this.phoneNumberId = process.env['WHATSAPP_PHONE_NUMBER_ID'] || '';
    this.verifyToken = process.env['WHATSAPP_WEBHOOK_VERIFY_TOKEN'] || '';
    this.webhookSecret = process.env['WHATSAPP_WEBHOOK_SECRET'];

    // Validate required configuration
    const validation = WebhookSecurity.validateEnvironment();
    if (!validation.isValid) {
      throw new Error(`Missing required environment variables: ${validation.missingVars.join(', ')}`);
    }
  }

  /**
   * Handle webhook verification challenge
   */
  handleWebhookVerification(req: Request, res: Response): void {
    try {
      const mode = req.query['hub.mode'] as string;
      const token = req.query['hub.verify_token'] as string;
      const challenge = req.query['hub.challenge'] as string;

      this.logger.info('Webhook verification attempt', { mode, token: token ? '[REDACTED]' : 'missing' });

      const challengeResponse = WebhookSecurity.verifyChallenge(
        mode,
        token,
        challenge,
        this.verifyToken
      );

      if (challengeResponse) {
        this.logger.info('Webhook verification successful');
        res.status(200).send(challengeResponse);
      } else {
        this.logger.warn('Webhook verification failed', { mode, token: token ? '[REDACTED]' : 'missing' });
        res.status(403).send('Forbidden');
      }
    } catch (error) {
      this.logger.error('Error during webhook verification', error as Error);
      res.status(500).send('Internal Server Error');
    }
  }

  /**
   * Handle incoming webhook messages
   */
  async handleWebhookMessage(req: Request, res: Response): Promise<void> {
    try {
      const signature = req.headers['x-hub-signature-256'] as string;
      const rawBody = JSON.stringify(req.body);

      // Verify signature if webhook secret is configured
      if (this.webhookSecret) {
        const isValidSignature = WebhookSecurity.verifySignature(
          rawBody,
          signature,
          this.webhookSecret
        );

        if (!isValidSignature) {
          this.logger.warn('Invalid webhook signature');
          res.status(403).send('Forbidden');
          return;
        }
      }

      // Validate payload structure
      if (!WhatsAppSerializer.validateWebhookPayload(req.body)) {
        this.logger.warn('Invalid webhook payload structure');
        res.status(400).send('Bad Request');
        return;
      }

      // Rate limiting check
      const phoneNumbers = WhatsAppSerializer.extractPhoneNumbers(req.body);
      for (const phoneNumber of phoneNumbers) {
        const rateLimit = WebhookSecurity.checkRateLimit(phoneNumber, 30, 60000); // 30 messages per minute
        if (!rateLimit.allowed) {
          this.logger.warn('Rate limit exceeded', { phoneNumber });
          res.status(429).send('Too Many Requests');
          return;
        }
      }

      // Process the webhook payload
      const messages = await this.handleIncomingMessage(req.body);

      this.logger.info('Webhook processed successfully', { 
        messageCount: messages.length,
        phoneNumbers 
      });

      res.status(200).send('OK');
    } catch (error) {
      this.logger.error('Error processing webhook message', error as Error);
      res.status(500).send('Internal Server Error');
    }
  }

  /**
   * Process incoming WhatsApp messages
   */
  async handleIncomingMessage(payload: WhatsAppWebhookPayload): Promise<ParsedWhatsAppMessage[]> {
    try {
      const messages = WhatsAppSerializer.parseWebhookPayload(payload);
      
      if (messages.length === 0) {
        this.logger.info('No messages found in webhook payload');
        return [];
      }

      // Log all incoming messages
      for (const message of messages) {
        try {
          // Log message for audit trail
          MessageLogModel.fromCreateRequest({
            phoneNumber: message.from,
            direction: 'inbound',
            messageType: message.type,
            content: message.content,
            metadata: {
              messageId: message.messageId,
              timestamp: message.timestamp.toISOString(),
              interactiveResponse: message.interactiveResponse,
              context: message.context,
            },
          });

          // In a real implementation, you would save this to the database
          this.logger.info('Incoming message logged', {
            from: message.from,
            type: message.type,
            messageId: message.messageId,
          });
        } catch (logError) {
          this.logger.error('Error logging incoming message', logError as Error);
        }
      }

      return messages;
    } catch (error) {
      this.logger.error('Error handling incoming message', error as Error);
      throw error;
    }
  }

  /**
   * Verify webhook token (for backward compatibility)
   */
  verifyWebhook(token: string): boolean {
    return token === this.verifyToken;
  }

  /**
   * Send message to WhatsApp user
   */
  async sendMessage(phoneNumber: string, message: WhatsAppMessage): Promise<void> {
    try {
      // Validate phone number
      if (!WebhookSecurity.isValidWhatsAppNumber(phoneNumber)) {
        throw new Error(`Invalid WhatsApp phone number: ${phoneNumber}`);
      }

      // Sanitize phone number
      const sanitizedNumber = WebhookSecurity.sanitizePhoneNumber(phoneNumber);

      // Serialize message to WhatsApp API format
      const outgoingMessage = WhatsAppSerializer.serializeOutgoingMessage(
        sanitizedNumber,
        message
      );

      // Send message via WhatsApp API
      const response = await this.sendToWhatsAppAPI(outgoingMessage);

      // Log outgoing message for audit trail
      MessageLogModel.fromCreateRequest({
        phoneNumber: sanitizedNumber,
        direction: 'outbound',
        messageType: message.type,
        content: typeof message.content === 'string' ? message.content : JSON.stringify(message.content),
        metadata: {
          whatsappMessageId: response.messages?.[0]?.id,
          timestamp: new Date().toISOString(),
        },
      });

      this.logger.info('Message sent successfully', {
        to: sanitizedNumber,
        type: message.type,
        whatsappMessageId: response.messages?.[0]?.id,
      });
    } catch (error) {
      this.logger.error('Error sending message', error as Error, { phoneNumber, messageType: message.type });
      throw error;
    }
  }

  /**
   * Send message to WhatsApp Business API
   */
  private async sendToWhatsAppAPI(message: WhatsAppOutgoingMessage): Promise<any> {
    const url = `https://graph.facebook.com/v18.0/${this.phoneNumberId}/messages`;
    
    const response = await axios.post(url, message, {
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000, // 10 second timeout
    });

    if (response.status !== 200) {
      throw new Error(`WhatsApp API error: ${response.status} ${response.statusText}`);
    }

    return response.data;
  }

  /**
   * Send a simple text message
   */
  async sendTextMessage(phoneNumber: string, text: string): Promise<void> {
    const message = WhatsAppSerializer.createTextMessage(text);
    await this.sendMessage(phoneNumber, message);
  }

  /**
   * Send a button message
   */
  async sendButtonMessage(
    phoneNumber: string,
    body: string,
    buttons: Array<{ id: string; title: string }>,
    header?: string,
    footer?: string
  ): Promise<void> {
    const message = WhatsAppSerializer.createButtonMessage(body, buttons, header, footer);
    await this.sendMessage(phoneNumber, message);
  }

  /**
   * Send a list message
   */
  async sendListMessage(
    phoneNumber: string,
    body: string,
    buttonText: string,
    sections: Array<{
      title: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    }>,
    header?: string,
    footer?: string
  ): Promise<void> {
    const message = WhatsAppSerializer.createListMessage(
      body,
      buttonText,
      sections,
      header,
      footer
    );
    await this.sendMessage(phoneNumber, message);
  }

  /**
   * Get webhook configuration info
   */
  getWebhookInfo(): {
    phoneNumberId: string;
    hasAccessToken: boolean;
    hasVerifyToken: boolean;
    hasWebhookSecret: boolean;
  } {
    return {
      phoneNumberId: this.phoneNumberId,
      hasAccessToken: !!this.accessToken,
      hasVerifyToken: !!this.verifyToken,
      hasWebhookSecret: !!this.webhookSecret,
    };
  }
}