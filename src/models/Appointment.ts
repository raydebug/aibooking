import { ReminderType } from '../types/Common';
import { Validators } from '../utils/Validators';

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export interface Appointment {
  id: string;
  customerId: string;
  serviceId: string;
  startTime: Date;
  endTime: Date;
  status: AppointmentStatus;
  notes?: string;
  remindersSent: ReminderType[];
  createdAt: Date;
  updatedAt: Date;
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
  status?: AppointmentStatus;
}

export class AppointmentModel implements Appointment {
  id: string;
  customerId: string;
  serviceId: string;
  startTime: Date;
  endTime: Date;
  status: AppointmentStatus;
  notes?: string;
  remindersSent: ReminderType[];
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<Appointment>) {
    this.id = data.id || '';
    this.customerId = data.customerId || '';
    this.serviceId = data.serviceId || '';
    this.startTime = data.startTime || new Date();
    this.endTime = data.endTime || new Date();
    this.status = data.status || 'pending';
    this.notes = data.notes;
    this.remindersSent = data.remindersSent || [];
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  validate(): boolean {
    const errors = this.getValidationErrors();
    return errors.length === 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];

    if (!this.customerId) {
      errors.push('Customer ID is required');
    }

    if (!this.serviceId) {
      errors.push('Service ID is required');
    }

    if (!Validators.isValidDate(this.startTime)) {
      errors.push('Start time is invalid');
    }

    if (!Validators.isValidDate(this.endTime)) {
      errors.push('End time is invalid');
    }

    if (!Validators.isValidTimeSlot(this.startTime, this.endTime)) {
      errors.push('Start time must be before end time');
    }

    if (this.startTime < new Date()) {
      errors.push('Appointment cannot be scheduled in the past');
    }

    const duration = this.getDuration();
    if (duration < 15) {
      errors.push('Appointment duration must be at least 15 minutes');
    }

    if (duration > 480) {
      errors.push('Appointment duration cannot exceed 8 hours');
    }

    if (this.notes && this.notes.length > 1000) {
      errors.push('Notes cannot exceed 1000 characters');
    }

    if (!this.isValidStatus(this.status)) {
      errors.push('Invalid appointment status');
    }

    return errors;
  }

  private isValidStatus(status: string): boolean {
    const validStatuses: AppointmentStatus[] = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'];
    return validStatuses.includes(status as AppointmentStatus);
  }

  getDuration(): number {
    return Math.floor((this.endTime.getTime() - this.startTime.getTime()) / (1000 * 60));
  }

  isUpcoming(): boolean {
    return this.startTime > new Date() && (this.status === 'pending' || this.status === 'confirmed');
  }

  isPast(): boolean {
    return this.endTime < new Date();
  }

  canBeCancelled(): boolean {
    return this.isUpcoming() && this.status !== 'cancelled';
  }

  canBeRescheduled(): boolean {
    return this.isUpcoming() && (this.status === 'pending' || this.status === 'confirmed');
  }

  confirm(): void {
    if (this.status === 'pending') {
      this.status = 'confirmed';
      this.updatedAt = new Date();
    }
  }

  cancel(): void {
    if (this.canBeCancelled()) {
      this.status = 'cancelled';
      this.updatedAt = new Date();
    }
  }

  complete(): void {
    if (this.status === 'confirmed' && this.isPast()) {
      this.status = 'completed';
      this.updatedAt = new Date();
    }
  }

  markNoShow(): void {
    if (this.status === 'confirmed' && this.isPast()) {
      this.status = 'no_show';
      this.updatedAt = new Date();
    }
  }

  addReminderSent(reminderType: ReminderType): void {
    if (!this.remindersSent.includes(reminderType)) {
      this.remindersSent.push(reminderType);
      this.updatedAt = new Date();
    }
  }

  needsReminder(reminderType: ReminderType): boolean {
    if (this.remindersSent.includes(reminderType)) {
      return false;
    }

    const now = new Date();
    const hoursUntilAppointment = (this.startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    switch (reminderType) {
      case '24h':
        return hoursUntilAppointment <= 24 && hoursUntilAppointment > 2;
      case '2h':
        return hoursUntilAppointment <= 2 && hoursUntilAppointment > 0;
      default:
        return false;
    }
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      customerId: this.customerId,
      serviceId: this.serviceId,
      startTime: this.startTime.toISOString(),
      endTime: this.endTime.toISOString(),
      status: this.status,
      notes: this.notes,
      remindersSent: this.remindersSent,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  static fromCreateRequest(request: CreateAppointmentRequest): AppointmentModel {
    return new AppointmentModel({
      customerId: request.customerId,
      serviceId: request.serviceId,
      startTime: request.startTime,
      endTime: request.endTime,
      notes: request.notes,
    });
  }

  applyUpdate(update: UpdateAppointmentRequest): void {
    if (update.startTime !== undefined) this.startTime = update.startTime;
    if (update.endTime !== undefined) this.endTime = update.endTime;
    if (update.serviceId !== undefined) this.serviceId = update.serviceId;
    if (update.notes !== undefined) this.notes = update.notes;
    if (update.status !== undefined) this.status = update.status;
    this.updatedAt = new Date();
  }
}