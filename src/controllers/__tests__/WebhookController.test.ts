import { Request, Response } from 'express';
import { WebhookController } from '../WebhookController';
import { WhatsAppWebhookPayload, WhatsAppMessage } from '../../types/WhatsApp';
import { WebhookSecurity } from '../../utils/WebhookSecurity';
import axios from 'axios';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock WebhookSecurity
jest.mock('../../utils/WebhookSecurity');

// Mock environment variables
const originalEnv = process.env;

describe('WebhookController', () => {
  let controller: WebhookController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    jest.resetModules();
    process.env = {
      ...originalEnv,
      WHATSAPP_ACCESS_TOKEN: 'test-access-token',
      WHATSAPP_PHONE_NUMBER_ID: 'test-phone-id',
      WHATSAPP_WEBHOOK_VERIFY_TOKEN: 'test-verify-token',
      WHATSAPP_WEBHOOK_SECRET: 'test-webhook-secret',
    };

    // Mock WebhookSecurity methods
    (WebhookSecurity.validateEnvironment as jest.Mock).mockReturnValue({
      isValid: true,
      missingVars: [],
    });
    (WebhookSecurity.verifySignature as jest.Mock).mockReturnValue(true);
    (WebhookSecurity.verifyChallenge as jest.Mock).mockReturnValue('test-challenge');
    (WebhookSecurity.checkRateLimit as jest.Mock).mockReturnValue({
      allowed: true,
      remaining: 29,
      resetTime: Date.now() + 60000,
    });
    (WebhookSecurity.isValidWhatsAppNumber as jest.Mock).mockReturnValue(true);
    (WebhookSecurity.sanitizePhoneNumber as jest.Mock).mockImplementation((phone) => {
      // Remove non-digits and add country code if needed
      const digits = phone.replace(/\D/g, '');
      if (digits.length === 10) {
        return `1${digits}`;
      }
      return digits;
    });

    controller = new WebhookController();

    mockRequest = {
      query: {},
      headers: {},
      body: {},
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };

    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('constructor', () => {
    it('should initialize with environment variables', () => {
      expect(() => new WebhookController()).not.toThrow();
    });

    it('should throw error when required environment variables are missing', () => {
      (WebhookSecurity.validateEnvironment as jest.Mock).mockReturnValue({
        isValid: false,
        missingVars: ['WHATSAPP_ACCESS_TOKEN'],
      });

      expect(() => new WebhookController()).toThrow('Missing required environment variables');
    });
  });

  describe('handleWebhookVerification', () => {
    it('should verify webhook challenge successfully', () => {
      mockRequest.query = {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'test-verify-token',
        'hub.challenge': 'test-challenge',
      };

      controller.handleWebhookVerification(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.send).toHaveBeenCalledWith('test-challenge');
    });

    it('should reject invalid verification token', () => {
      mockRequest.query = {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'wrong-token',
        'hub.challenge': 'test-challenge',
      };

      // Mock verifyChallenge to return null for invalid token
      (WebhookSecurity.verifyChallenge as jest.Mock).mockReturnValue(null);

      controller.handleWebhookVerification(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.send).toHaveBeenCalledWith('Forbidden');
    });

    it('should reject invalid mode', () => {
      mockRequest.query = {
        'hub.mode': 'invalid',
        'hub.verify_token': 'test-verify-token',
        'hub.challenge': 'test-challenge',
      };

      // Mock verifyChallenge to return null for invalid mode
      (WebhookSecurity.verifyChallenge as jest.Mock).mockReturnValue(null);

      controller.handleWebhookVerification(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.send).toHaveBeenCalledWith('Forbidden');
    });
  });

  describe('handleWebhookMessage', () => {
    const validPayload: WhatsAppWebhookPayload = {
      object: 'whatsapp_business_account',
      entry: [
        {
          id: 'entry-id',
          changes: [
            {
              field: 'messages',
              value: {
                messaging_product: 'whatsapp',
                metadata: {
                  display_phone_number: '1234567890',
                  phone_number_id: 'phone-id',
                },
                messages: [
                  {
                    from: '1234567890',
                    id: 'msg-id',
                    timestamp: '1640995200',
                    type: 'text',
                    text: {
                      body: 'Hello',
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    it('should process valid webhook message', async () => {
      mockRequest.body = validPayload;
      mockRequest.headers = {
        'x-hub-signature-256': 'sha256=valid-signature',
      };

      // Mock signature verification to return true
      (WebhookSecurity.verifySignature as jest.Mock).mockReturnValue(true);

      await controller.handleWebhookMessage(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.send).toHaveBeenCalledWith('OK');
    });

    it('should reject invalid signature', async () => {
      mockRequest.body = validPayload;
      mockRequest.headers = {
        'x-hub-signature-256': 'sha256=invalid-signature',
      };

      // Mock signature verification to return false
      (WebhookSecurity.verifySignature as jest.Mock).mockReturnValue(false);

      await controller.handleWebhookMessage(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.send).toHaveBeenCalledWith('Forbidden');
    });

    it('should reject invalid payload structure', async () => {
      mockRequest.body = { invalid: 'payload' };
      mockRequest.headers = {
        'x-hub-signature-256': 'sha256=valid-signature',
      };

      // Mock signature verification to return true
      (WebhookSecurity.verifySignature as jest.Mock).mockReturnValue(true);

      await controller.handleWebhookMessage(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.send).toHaveBeenCalledWith('Bad Request');
    });
  });

  describe('handleIncomingMessage', () => {
    it('should parse and return messages from payload', async () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry-id',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'phone-id',
                  },
                  messages: [
                    {
                      from: '1234567890',
                      id: 'msg-id',
                      timestamp: '1640995200',
                      type: 'text',
                      text: {
                        body: 'Hello',
                      },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const result = await controller.handleIncomingMessage(payload);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'text',
        content: 'Hello',
      });
    });

    it('should return empty array for payload with no messages', async () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [],
      };

      const result = await controller.handleIncomingMessage(payload);

      expect(result).toEqual([]);
    });
  });

  describe('verifyWebhook', () => {
    it('should return true for correct token', () => {
      const result = controller.verifyWebhook('test-verify-token');

      expect(result).toBe(true);
    });

    it('should return false for incorrect token', () => {
      const result = controller.verifyWebhook('wrong-token');

      expect(result).toBe(false);
    });
  });

  describe('sendMessage', () => {
    it('should send text message successfully', async () => {
      const message: WhatsAppMessage = {
        type: 'text',
        content: 'Hello, how can I help you?',
      };

      mockedAxios.post.mockResolvedValue({
        status: 200,
        data: {
          messages: [{ id: 'sent-msg-id' }],
        },
      });

      await controller.sendMessage('1234567890', message);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://graph.facebook.com/v18.0/test-phone-id/messages',
        {
          messaging_product: 'whatsapp',
          to: '11234567890', // sanitized with country code
          type: 'text',
          text: {
            body: 'Hello, how can I help you?',
          },
        },
        {
          headers: {
            'Authorization': 'Bearer test-access-token',
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );
    });

    it('should throw error for invalid phone number', async () => {
      const message: WhatsAppMessage = {
        type: 'text',
        content: 'Hello',
      };

      // Mock isValidWhatsAppNumber to return false for invalid phone
      (WebhookSecurity.isValidWhatsAppNumber as jest.Mock).mockReturnValue(false);

      await expect(controller.sendMessage('invalid', message)).rejects.toThrow(
        'Invalid WhatsApp phone number'
      );
    });

    it('should throw error when WhatsApp API returns error', async () => {
      const message: WhatsAppMessage = {
        type: 'text',
        content: 'Hello',
      };

      mockedAxios.post.mockResolvedValue({
        status: 400,
        statusText: 'Bad Request',
      });

      await expect(controller.sendMessage('1234567890', message)).rejects.toThrow(
        'WhatsApp API error: 400 Bad Request'
      );
    });
  });

  describe('sendTextMessage', () => {
    it('should send text message', async () => {
      mockedAxios.post.mockResolvedValue({
        status: 200,
        data: { messages: [{ id: 'sent-msg-id' }] },
      });

      await controller.sendTextMessage('1234567890', 'Hello World');

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          type: 'text',
          text: { body: 'Hello World' },
        }),
        expect.any(Object)
      );
    });
  });

  describe('sendButtonMessage', () => {
    it('should send button message', async () => {
      mockedAxios.post.mockResolvedValue({
        status: 200,
        data: { messages: [{ id: 'sent-msg-id' }] },
      });

      const buttons = [
        { id: 'yes', title: 'Yes' },
        { id: 'no', title: 'No' },
      ];

      await controller.sendButtonMessage('1234567890', 'Choose an option', buttons);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          type: 'interactive',
          interactive: expect.objectContaining({
            type: 'button',
            body: { text: 'Choose an option' },
            action: {
              buttons: [
                { type: 'reply', reply: { id: 'yes', title: 'Yes' } },
                { type: 'reply', reply: { id: 'no', title: 'No' } },
              ],
            },
          }),
        }),
        expect.any(Object)
      );
    });
  });

  describe('getWebhookInfo', () => {
    it('should return webhook configuration info', () => {
      const info = controller.getWebhookInfo();

      expect(info).toEqual({
        phoneNumberId: 'test-phone-id',
        hasAccessToken: true,
        hasVerifyToken: true,
        hasWebhookSecret: true,
      });
    });
  });
});