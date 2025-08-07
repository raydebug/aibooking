// WhatsApp-related type definitions

export interface WhatsAppWebhookPayload {
  object: string;
  entry: WhatsAppEntry[];
}

export interface WhatsAppEntry {
  id: string;
  changes: WhatsAppChange[];
}

export interface WhatsAppChange {
  value: WhatsAppValue;
  field: string;
}

export interface WhatsAppValue {
  messaging_product: string;
  metadata: WhatsAppMetadata;
  contacts?: WhatsAppContact[];
  messages?: WhatsAppIncomingMessage[];
}

export interface WhatsAppMetadata {
  display_phone_number: string;
  phone_number_id: string;
}

export interface WhatsAppContact {
  profile: {
    name: string;
  };
  wa_id: string;
}

export interface WhatsAppIncomingMessage {
  from: string;
  id: string;
  timestamp: string;
  text?: {
    body: string;
  };
  interactive?: {
    type: 'button_reply' | 'list_reply';
    button_reply?: {
      id: string;
      title: string;
    };
    list_reply?: {
      id: string;
      title: string;
      description?: string;
    };
  };
  button?: {
    text: string;
    payload: string;
  };
  type: 'text' | 'interactive' | 'button' | 'image' | 'document' | 'audio' | 'video';
  context?: {
    from: string;
    id: string;
  };
}

export interface WhatsAppMessage {
  type: 'text' | 'interactive' | 'template';
  content: string | InteractiveMessage | TemplateMessage;
}

export interface InteractiveMessage {
  type: 'button' | 'list';
  header?: string;
  body: string;
  footer?: string;
  action: ButtonAction | ListAction;
}

export interface ButtonAction {
  buttons: Button[];
}

export interface ListAction {
  button: string;
  sections: ListSection[];
}

export interface Button {
  type: 'reply';
  reply: {
    id: string;
    title: string;
  };
}

export interface ListSection {
  title: string;
  rows: ListRow[];
}

export interface ListRow {
  id: string;
  title: string;
  description?: string;
}

export interface TemplateMessage {
  name: string;
  language: {
    code: string;
  };
  components?: TemplateComponent[];
}

export interface TemplateComponent {
  type: string;
  parameters: TemplateParameter[];
}

export interface TemplateParameter {
  type: string;
  text: string;
}

export interface MessageContext {
  phoneNumber: string;
  messageId: string;
  timestamp: Date;
}

export interface WhatsAppError {
  code: number;
  message: string;
  details?: any;
}

// Outgoing message types for WhatsApp API
export interface WhatsAppOutgoingMessage {
  messaging_product: 'whatsapp';
  to: string;
  type: 'text' | 'interactive' | 'template';
  text?: {
    body: string;
  };
  interactive?: WhatsAppInteractiveMessage;
  template?: WhatsAppTemplateMessage;
}

export interface WhatsAppInteractiveMessage {
  type: 'button' | 'list';
  header?: {
    type: 'text';
    text: string;
  };
  body: {
    text: string;
  };
  footer?: {
    text: string;
  };
  action: WhatsAppInteractiveAction;
}

export interface WhatsAppInteractiveAction {
  buttons?: WhatsAppButton[];
  button?: string;
  sections?: WhatsAppSection[];
}

export interface WhatsAppButton {
  type: 'reply';
  reply: {
    id: string;
    title: string;
  };
}

export interface WhatsAppSection {
  title: string;
  rows: WhatsAppRow[];
}

export interface WhatsAppRow {
  id: string;
  title: string;
  description?: string;
}

export interface WhatsAppTemplateMessage {
  name: string;
  language: {
    code: string;
  };
  components?: WhatsAppTemplateComponent[];
}

export interface WhatsAppTemplateComponent {
  type: 'header' | 'body' | 'footer' | 'button';
  parameters?: WhatsAppTemplateParameter[];
}

export interface WhatsAppTemplateParameter {
  type: 'text' | 'currency' | 'date_time' | 'image' | 'document';
  text?: string;
  currency?: {
    fallback_value: string;
    code: string;
    amount_1000: number;
  };
  date_time?: {
    fallback_value: string;
  };
  image?: {
    link: string;
  };
  document?: {
    link: string;
    filename: string;
  };
}

// Webhook verification
export interface WhatsAppWebhookVerification {
  'hub.mode': string;
  'hub.verify_token': string;
  'hub.challenge': string;
}

// Message status updates
export interface WhatsAppStatusUpdate {
  id: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  timestamp: string;
  recipient_id: string;
  errors?: WhatsAppError[];
}

// Parsed message for internal use
export interface ParsedWhatsAppMessage {
  messageId: string;
  from: string;
  timestamp: Date;
  type: 'text' | 'interactive' | 'button';
  content: string;
  interactiveResponse?: {
    type: 'button_reply' | 'list_reply';
    id: string;
    title: string;
    description?: string;
  };
  context?: {
    messageId: string;
    from: string;
  };
}