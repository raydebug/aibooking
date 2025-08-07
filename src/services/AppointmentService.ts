import { TimeSlot, CreateAppointmentRequest, UpdateAppointmentRequest } from '../types/Common';
import { Appointment } from '../models/Appointment';

export interface IAppointmentService {
  checkAvailability(_serviceId: string, _date: Date, _duration: number): Promise<TimeSlot[]>;
  createAppointment(_appointment: CreateAppointmentRequest): Promise<Appointment>;
  updateAppointment(_id: string, _updates: UpdateAppointmentRequest): Promise<Appointment>;
  cancelAppointment(_id: string, _reason?: string): Promise<void>;
  getAppointmentsByPhone(_phoneNumber: string): Promise<Appointment[]>;
}

export class AppointmentService implements IAppointmentService {
  async checkAvailability(_serviceId: string, _date: Date, _duration: number): Promise<TimeSlot[]> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async createAppointment(_appointment: CreateAppointmentRequest): Promise<Appointment> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async updateAppointment(_id: string, _updates: UpdateAppointmentRequest): Promise<Appointment> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async cancelAppointment(_id: string, _reason?: string): Promise<void> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async getAppointmentsByPhone(_phoneNumber: string): Promise<Appointment[]> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }
}