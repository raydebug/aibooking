// NLP-related type definitions

export interface Intent {
  name: string;
  confidence: number;
  parameters: Record<string, any>;
}

export interface Entity {
  type: 'datetime' | 'service' | 'person_name' | 'phone_number';
  value: string;
  confidence: number;
}

export interface ConversationContext {
  phoneNumber: string;
  currentFlow: 'booking' | 'rescheduling' | 'cancellation' | 'inquiry';
  step: string;
  collectedData: Record<string, any>;
  lastActivity: Date;
  appointmentId?: string;
}

export interface ConversationState {
  currentFlow: 'booking' | 'rescheduling' | 'cancellation' | 'inquiry';
  step: string;
  collectedData: Record<string, any>;
  lastActivity: Date;
  appointmentId?: string;
}