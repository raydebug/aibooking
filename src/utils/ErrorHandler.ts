import { WhatsAppError, MessageContext } from '../types/WhatsApp';
import { AlternativeOptions, FallbackResponse } from '../types/Common';
import { ConversationContext } from '../types/NLP';

export interface AppointmentConflict {
  requestedTime: Date;
  conflictingAppointmentId: string;
  reason: string;
}

export interface IErrorHandler {
  handleWhatsAppError(_error: WhatsAppError, _context: MessageContext): Promise<void>;
  handleAppointmentConflict(_conflict: AppointmentConflict): Promise<AlternativeOptions>;
  handleNLPFailure(_message: string, _context: ConversationContext): Promise<FallbackResponse>;
}

export class ErrorHandler implements IErrorHandler {
  async handleWhatsAppError(_error: WhatsAppError, _context: MessageContext): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async handleAppointmentConflict(_conflict: AppointmentConflict): Promise<AlternativeOptions> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async handleNLPFailure(_message: string, _context: ConversationContext): Promise<FallbackResponse> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }
}