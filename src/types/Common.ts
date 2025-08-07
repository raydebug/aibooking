// Common type definitions

export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  isAvailable: boolean;
  serviceId?: string;
}

export interface CreateAppointmentRequest {
  customerId: string;
  serviceId: string;
  startTime: Date;
  endTime: Date;
  notes?: string;
}

export interface UpdateAppointmentRequest {
  startTime?: Date;
  endTime?: Date;
  serviceId?: string;
  notes?: string;
  status?: 'confirmed' | 'pending' | 'cancelled' | 'completed';
}

export type ReminderType = '24h' | '2h';

export interface AlternativeOptions {
  timeSlots: TimeSlot[];
  message: string;
}

export interface FallbackResponse {
  message: string;
  options?: string[];
}