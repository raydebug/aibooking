import { WhatsAppSerializer } from '../WhatsAppSerializer';
import {
  WhatsAppWebhookPayload,
  WhatsAppIncomingMessage,
  WhatsAppMessage,
} from '../../types/WhatsApp';

describe('WhatsAppSerializer', () => {
  describe('parseWebhookPayload', () => {
    it('should parse a valid webhook payload with text message', () => {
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
                        body: 'Hello, I want to book an appointment',
                      },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.parseWebhookPayload(payload);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'text',
        content: 'Hello, I want to book an appointment',
      });
    });

    it('should parse interactive button reply message', () => {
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
                      type: 'interactive',
                      interactive: {
                        type: 'button_reply',
                        button_reply: {
                          id: 'book_appointment',
                          title: 'Book Appointment',
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.parseWebhookPayload(payload);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'interactive',
        content: 'Book Appointment',
        interactiveResponse: {
          type: 'button_reply',
          id: 'book_appointment',
          title: 'Book Appointment',
        },
      });
    });

    it('should return empty array for payload with no messages', () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [],
      };

      const result = WhatsAppSerializer.parseWebhookPayload(payload);

      expect(result).toEqual([]);
    });

    it('should handle payload with non-message changes', () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry-id',
            changes: [
              {
                field: 'message_template_status_update',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'phone-id',
                  },
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.parseWebhookPayload(payload);

      expect(result).toEqual([]);
    });
  });

  describe('parseIncomingMessage', () => {
    it('should parse text message correctly', () => {
      const message: WhatsAppIncomingMessage = {
        from: '1234567890',
        id: 'msg-id',
        timestamp: '1640995200',
        type: 'text',
        text: {
          body: '  Hello World  ',
        },
      };

      const result = WhatsAppSerializer.parseIncomingMessage(message);

      expect(result).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'text',
        content: 'Hello World',
      });
    });

    it('should return null for text message without body', () => {
      const message: WhatsAppIncomingMessage = {
        from: '1234567890',
        id: 'msg-id',
        timestamp: '1640995200',
        type: 'text',
      };

      const result = WhatsAppSerializer.parseIncomingMessage(message);

      expect(result).toBeNull();
    });

    it('should parse list reply message', () => {
      const message: WhatsAppIncomingMessage = {
        from: '1234567890',
        id: 'msg-id',
        timestamp: '1640995200',
        type: 'interactive',
        interactive: {
          type: 'list_reply',
          list_reply: {
            id: 'service_1',
            title: 'Consultation',
            description: '30 minute consultation',
          },
        },
      };

      const result = WhatsAppSerializer.parseIncomingMessage(message);

      expect(result).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'interactive',
        content: 'Consultation',
        interactiveResponse: {
          type: 'list_reply',
          id: 'service_1',
          title: 'Consultation',
          description: '30 minute consultation',
        },
      });
    });

    it('should handle unsupported message types', () => {
      const message: WhatsAppIncomingMessage = {
        from: '1234567890',
        id: 'msg-id',
        timestamp: '1640995200',
        type: 'image',
      };

      const result = WhatsAppSerializer.parseIncomingMessage(message);

      expect(result).toEqual({
        messageId: 'msg-id',
        from: '1234567890',
        timestamp: new Date(1640995200 * 1000),
        type: 'text',
        content: '[IMAGE MESSAGE]',
      });
    });
  });

  describe('serializeOutgoingMessage', () => {
    it('should serialize text message', () => {
      const message: WhatsAppMessage = {
        type: 'text',
        content: 'Hello, how can I help you?',
      };

      const result = WhatsAppSerializer.serializeOutgoingMessage('1234567890', message);

      expect(result).toEqual({
        messaging_product: 'whatsapp',
        to: '1234567890',
        type: 'text',
        text: {
          body: 'Hello, how can I help you?',
        },
      });
    });

    it('should serialize button message', () => {
      const message: WhatsAppMessage = {
        type: 'interactive',
        content: {
          type: 'button',
          body: 'What would you like to do?',
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'book',
                  title: 'Book Appointment',
                },
              },
              {
                type: 'reply',
                reply: {
                  id: 'cancel',
                  title: 'Cancel Appointment',
                },
              },
            ],
          },
        },
      };

      const result = WhatsAppSerializer.serializeOutgoingMessage('1234567890', message);

      expect(result).toEqual({
        messaging_product: 'whatsapp',
        to: '1234567890',
        type: 'interactive',
        interactive: {
          type: 'button',
          body: {
            text: 'What would you like to do?',
          },
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'book',
                  title: 'Book Appointment',
                },
              },
              {
                type: 'reply',
                reply: {
                  id: 'cancel',
                  title: 'Cancel Appointment',
                },
              },
            ],
          },
        },
      });
    });
  });

  describe('createTextMessage', () => {
    it('should create a text message', () => {
      const result = WhatsAppSerializer.createTextMessage('Hello World');

      expect(result).toEqual({
        type: 'text',
        content: 'Hello World',
      });
    });
  });

  describe('createButtonMessage', () => {
    it('should create a button message', () => {
      const buttons = [
        { id: 'yes', title: 'Yes' },
        { id: 'no', title: 'No' },
      ];

      const result = WhatsAppSerializer.createButtonMessage(
        'Do you want to continue?',
        buttons,
        'Confirmation',
        'Please choose an option'
      );

      expect(result).toEqual({
        type: 'interactive',
        content: {
          type: 'button',
          header: 'Confirmation',
          body: 'Do you want to continue?',
          footer: 'Please choose an option',
          action: {
            buttons: [
              {
                type: 'reply',
                reply: {
                  id: 'yes',
                  title: 'Yes',
                },
              },
              {
                type: 'reply',
                reply: {
                  id: 'no',
                  title: 'No',
                },
              },
            ],
          },
        },
      });
    });
  });

  describe('validateWebhookPayload', () => {
    it('should validate correct payload structure', () => {
      const payload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry-id',
            changes: [
              {
                field: 'messages',
                value: {
                  messaging_product: 'whatsapp',
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.validateWebhookPayload(payload);

      expect(result).toBe(true);
    });

    it('should reject invalid payload structure', () => {
      const payload = {
        object: 'whatsapp_business_account',
        // missing entry array
      };

      const result = WhatsAppSerializer.validateWebhookPayload(payload);

      expect(result).toBe(false);
    });

    it('should reject null payload', () => {
      const result = WhatsAppSerializer.validateWebhookPayload(null);

      expect(result).toBe(false);
    });
  });

  describe('extractPhoneNumbers', () => {
    it('should extract phone numbers from payload', () => {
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
                      from: '1111111111',
                      id: 'msg-1',
                      timestamp: '1640995200',
                      type: 'text',
                      text: { body: 'Hello' },
                    },
                    {
                      from: '2222222222',
                      id: 'msg-2',
                      timestamp: '1640995201',
                      type: 'text',
                      text: { body: 'Hi' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.extractPhoneNumbers(payload);

      expect(result).toEqual(['1111111111', '2222222222']);
    });

    it('should return empty array for payload with no messages', () => {
      const payload: WhatsAppWebhookPayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'entry-id',
            changes: [
              {
                field: 'message_template_status_update',
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '1234567890',
                    phone_number_id: 'phone-id',
                  },
                },
              },
            ],
          },
        ],
      };

      const result = WhatsAppSerializer.extractPhoneNumbers(payload);

      expect(result).toEqual([]);
    });
  });
});