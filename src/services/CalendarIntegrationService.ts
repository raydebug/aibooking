import { Appointment } from '../models/Appointment';

export interface ICalendarIntegrationService {
  createCalendarEvent(_appointment: Appointment): Promise<string>;
  updateCalendarEvent(_appointmentId: string, _appointment: Appointment): Promise<void>;
  deleteCalendarEvent(_appointmentId: string): Promise<void>;
  syncAppointments(): Promise<void>;
  checkConflicts(_appointment: Appointment): Promise<boolean>;
}

export class CalendarIntegrationService implements ICalendarIntegrationService {
  async createCalendarEvent(_appointment: Appointment): Promise<string> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async updateCalendarEvent(_appointmentId: string, _appointment: Appointment): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async deleteCalendarEvent(_appointmentId: string): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async syncAppointments(): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async checkConflicts(_appointment: Appointment): Promise<boolean> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }
}