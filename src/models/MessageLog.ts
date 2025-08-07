export type MessageDirection = 'inbound' | 'outbound';

export interface MessageLog {
  id: string;
  phoneNumber: string;
  direction: MessageDirection;
  messageType: string;
  content: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  processed: boolean;
  error?: string;
}

export interface CreateMessageLogRequest {
  phoneNumber: string;
  direction: MessageDirection;
  messageType: string;
  content: string;
  metadata?: Record<string, any>;
}

export class MessageLogModel implements MessageLog {
  id: string;
  phoneNumber: string;
  direction: MessageDirection;
  messageType: string;
  content: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  processed: boolean;
  error?: string;

  constructor(data: Partial<MessageLog>) {
    this.id = data.id || '';
    this.phoneNumber = data.phoneNumber || '';
    this.direction = data.direction || 'inbound';
    this.messageType = data.messageType || 'text';
    this.content = data.content || '';
    this.metadata = data.metadata;
    this.timestamp = data.timestamp || new Date();
    this.processed = data.processed ?? false;
    this.error = data.error;
  }

  validate(): boolean {
    return !!(
      this.phoneNumber &&
      this.direction &&
      this.messageType &&
      this.content
    );
  }

  markProcessed(): void {
    this.processed = true;
  }

  setError(error: string): void {
    this.error = error;
    this.processed = true;
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      phoneNumber: this.phoneNumber,
      direction: this.direction,
      messageType: this.messageType,
      content: this.content,
      metadata: this.metadata,
      timestamp: this.timestamp.toISOString(),
      processed: this.processed,
      error: this.error,
    };
  }

  static fromCreateRequest(request: CreateMessageLogRequest): MessageLogModel {
    return new MessageLogModel({
      phoneNumber: request.phoneNumber,
      direction: request.direction,
      messageType: request.messageType,
      content: request.content,
      metadata: request.metadata,
    });
  }
}