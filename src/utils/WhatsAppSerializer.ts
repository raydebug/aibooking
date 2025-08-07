import {
  WhatsAppWebhookPayload,
  WhatsAppIncomingMessage,
  WhatsAppOutgoingMessage,
  WhatsAppMessage,
  ParsedWhatsAppMessage,
  InteractiveMessage,
  TemplateMessage,
  WhatsAppInteractiveMessage,
  WhatsAppTemplateMessage,
} from '../types/WhatsApp';

export class WhatsAppSerializer {
  /**
   * Parse incoming WhatsApp webhook payload to extract messages
   */
  static parseWebhookPayload(payload: WhatsAppWebhookPayload): ParsedWhatsAppMessage[] {
    const messages: ParsedWhatsAppMessage[] = [];

    if (!payload.entry || payload.entry.length === 0) {
      return messages;
    }

    for (const entry of payload.entry) {
      if (!entry.changes || entry.changes.length === 0) {
        continue;
      }

      for (const change of entry.changes) {
        if (change.field !== 'messages' || !change.value.messages) {
          continue;
        }

        for (const message of change.value.messages) {
          const parsed = this.parseIncomingMessage(message);
          if (parsed) {
            messages.push(parsed);
          }
        }
      }
    }

    return messages;
  }

  /**
   * Parse a single incoming WhatsApp message
   */
  static parseIncomingMessage(message: WhatsAppIncomingMessage): ParsedWhatsAppMessage | null {
    try {
      const baseMessage = {
        messageId: message.id,
        from: message.from,
        timestamp: new Date(parseInt(message.timestamp) * 1000),
        context: message.context ? {
          messageId: message.context.id,
          from: message.context.from,
        } : undefined,
      };

      switch (message.type) {
        case 'text':
          if (!message.text?.body) return null;
          return {
            ...baseMessage,
            type: 'text',
            content: message.text.body.trim(),
          };

        case 'interactive':
          if (!message.interactive) return null;
          
          if (message.interactive.type === 'button_reply' && message.interactive.button_reply) {
            return {
              ...baseMessage,
              type: 'interactive',
              content: message.interactive.button_reply.title,
              interactiveResponse: {
                type: 'button_reply',
                id: message.interactive.button_reply.id,
                title: message.interactive.button_reply.title,
              },
            };
          }

          if (message.interactive.type === 'list_reply' && message.interactive.list_reply) {
            return {
              ...baseMessage,
              type: 'interactive',
              content: message.interactive.list_reply.title,
              interactiveResponse: {
                type: 'list_reply',
                id: message.interactive.list_reply.id,
                title: message.interactive.list_reply.title,
                description: message.interactive.list_reply.description,
              },
            };
          }
          break;

        case 'button':
          if (!message.button) return null;
          return {
            ...baseMessage,
            type: 'button',
            content: message.button.text,
          };

        default:
          // For unsupported message types, return basic info
          return {
            ...baseMessage,
            type: 'text',
            content: `[${message.type.toUpperCase()} MESSAGE]`,
          };
      }

      return null;
    } catch (error) {
      console.error('Error parsing WhatsApp message:', error);
      return null;
    }
  }

  /**
   * Serialize outgoing message to WhatsApp API format
   */
  static serializeOutgoingMessage(
    phoneNumber: string,
    message: WhatsAppMessage
  ): WhatsAppOutgoingMessage {
    const baseMessage: WhatsAppOutgoingMessage = {
      messaging_product: 'whatsapp',
      to: phoneNumber,
      type: message.type,
    };

    switch (message.type) {
      case 'text':
        return {
          ...baseMessage,
          text: {
            body: message.content as string,
          },
        };

      case 'interactive':
        const interactiveContent = message.content as InteractiveMessage;
        return {
          ...baseMessage,
          interactive: this.serializeInteractiveMessage(interactiveContent),
        };

      case 'template':
        const templateContent = message.content as TemplateMessage;
        return {
          ...baseMessage,
          template: this.serializeTemplateMessage(templateContent),
        };

      default:
        throw new Error(`Unsupported message type: ${message.type}`);
    }
  }

  /**
   * Serialize interactive message
   */
  private static serializeInteractiveMessage(message: InteractiveMessage): WhatsAppInteractiveMessage {
    const interactive: WhatsAppInteractiveMessage = {
      type: message.type,
      body: {
        text: message.body,
      },
      action: {},
    };

    if (message.header) {
      interactive.header = {
        type: 'text',
        text: message.header,
      };
    }

    if (message.footer) {
      interactive.footer = {
        text: message.footer,
      };
    }

    if (message.type === 'button' && 'buttons' in message.action) {
      interactive.action.buttons = message.action.buttons.map(button => ({
        type: 'reply',
        reply: {
          id: button.reply.id,
          title: button.reply.title,
        },
      }));
    }

    if (message.type === 'list' && 'button' in message.action && 'sections' in message.action) {
      interactive.action.button = message.action.button;
      interactive.action.sections = message.action.sections.map(section => ({
        title: section.title,
        rows: section.rows.map(row => ({
          id: row.id,
          title: row.title,
          description: row.description,
        })),
      }));
    }

    return interactive;
  }

  /**
   * Serialize template message
   */
  private static serializeTemplateMessage(message: TemplateMessage): WhatsAppTemplateMessage {
    return {
      name: message.name,
      language: {
        code: message.language.code,
      },
      components: message.components?.map(component => ({
        type: component.type as 'header' | 'body' | 'footer' | 'button',
        parameters: component.parameters.map(param => ({
          type: param.type as 'text' | 'currency' | 'date_time' | 'image' | 'document',
          text: param.text,
        })),
      })),
    };
  }

  /**
   * Create a simple text message
   */
  static createTextMessage(text: string): WhatsAppMessage {
    return {
      type: 'text',
      content: text,
    };
  }

  /**
   * Create a button message
   */
  static createButtonMessage(
    body: string,
    buttons: Array<{ id: string; title: string }>,
    header?: string,
    footer?: string
  ): WhatsAppMessage {
    return {
      type: 'interactive',
      content: {
        type: 'button',
        header,
        body,
        footer,
        action: {
          buttons: buttons.map(button => ({
            type: 'reply',
            reply: {
              id: button.id,
              title: button.title,
            },
          })),
        },
      },
    };
  }

  /**
   * Create a list message
   */
  static createListMessage(
    body: string,
    buttonText: string,
    sections: Array<{
      title: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    }>,
    header?: string,
    footer?: string
  ): WhatsAppMessage {
    return {
      type: 'interactive',
      content: {
        type: 'list',
        header,
        body,
        footer,
        action: {
          button: buttonText,
          sections: sections.map(section => ({
            title: section.title,
            rows: section.rows,
          })),
        },
      },
    };
  }

  /**
   * Validate incoming webhook payload structure
   */
  static validateWebhookPayload(payload: any): payload is WhatsAppWebhookPayload {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    if (!payload.object || !Array.isArray(payload.entry)) {
      return false;
    }

    // Basic structure validation
    for (const entry of payload.entry) {
      if (!entry.id || !Array.isArray(entry.changes)) {
        return false;
      }

      for (const change of entry.changes) {
        if (!change.field || !change.value) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Extract phone numbers from webhook payload
   */
  static extractPhoneNumbers(payload: WhatsAppWebhookPayload): string[] {
    const phoneNumbers: string[] = [];

    for (const entry of payload.entry) {
      for (const change of entry.changes) {
        if (change.field === 'messages' && change.value.messages) {
          for (const message of change.value.messages) {
            if (message.from && !phoneNumbers.includes(message.from)) {
              phoneNumbers.push(message.from);
            }
          }
        }
      }
    }

    return phoneNumbers;
  }
}