import { ReminderType } from '../types/Common';
import { Appointment } from '../models/Appointment';

export interface INotificationService {
  scheduleReminder(_appointment: Appointment, _reminderType: ReminderType): Promise<void>;
  sendReminder(_appointmentId: string, _reminderType: ReminderType): Promise<void>;
  cancelReminders(_appointmentId: string): Promise<void>;
}

export class NotificationService implements INotificationService {
  async scheduleReminder(_appointment: Appointment, _reminderType: ReminderType): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async sendReminder(_appointmentId: string, _reminderType: ReminderType): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async cancelReminders(_appointmentId: string): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }
}