import { PrismaClient } from '@prisma/client';
import { AppointmentModel, CreateAppointmentRequest, UpdateAppointmentRequest, AppointmentStatus } from '../models/Appointment';
import { db } from '../utils/Database';

export interface IAppointmentRepository {
  findById(id: string): Promise<AppointmentModel | null>;
  findByCustomerId(customerId: string): Promise<AppointmentModel[]>;
  findByPhoneNumber(phoneNumber: string): Promise<AppointmentModel[]>;
  create(appointment: CreateAppointmentRequest): Promise<AppointmentModel>;
  update(id: string, updates: UpdateAppointmentRequest): Promise<AppointmentModel>;
  delete(id: string): Promise<void>;
  findConflicting(startTime: Date, endTime: Date, excludeId?: string): Promise<AppointmentModel[]>;
  findUpcoming(limit?: number): Promise<AppointmentModel[]>;
  findNeedingReminders(): Promise<AppointmentModel[]>;
}

export class AppointmentRepository implements IAppointmentRepository {
  constructor(private prisma: PrismaClient = db) {}

  async findById(id: string): Promise<AppointmentModel | null> {
    const appointment = await this.prisma.appointment.findUnique({
      where: { id },
      include: {
        customer: true,
        service: true,
      },
    });

    return appointment ? new AppointmentModel({
      ...appointment,
      status: appointment.status.toLowerCase() as AppointmentStatus,
      notes: appointment.notes || undefined,
      remindersSent: appointment.remindersSent.map((r: any) => r === 'TWENTY_FOUR_HOUR' ? '24h' : '2h') as any[],
    }) : null;
  }

  async findByCustomerId(customerId: string): Promise<AppointmentModel[]> {
    const appointments = await this.prisma.appointment.findMany({
      where: { customerId },
      include: {
        customer: true,
        service: true,
      },
      orderBy: { startTime: 'desc' },
    });

    return appointments.map((appointment: any) => new AppointmentModel({
      ...appointment,
      remindersSent: appointment.remindersSent as any[],
    }));
  }

  async findByPhoneNumber(phoneNumber: string): Promise<AppointmentModel[]> {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        customer: {
          phoneNumber,
        },
      },
      include: {
        customer: true,
        service: true,
      },
      orderBy: { startTime: 'desc' },
    });

    return appointments.map((appointment: any) => new AppointmentModel({
      ...appointment,
      remindersSent: appointment.remindersSent as any[],
    }));
  }

  async create(request: CreateAppointmentRequest): Promise<AppointmentModel> {
    const appointment = AppointmentModel.fromCreateRequest(request);
    
    if (!appointment.validate()) {
      throw new Error(`Invalid appointment data: ${appointment.getValidationErrors().join(', ')}`);
    }

    // Check for conflicts
    const conflicts = await this.findConflicting(appointment.startTime, appointment.endTime);
    if (conflicts.length > 0) {
      throw new Error('Appointment time conflicts with existing booking');
    }

    const created = await this.prisma.appointment.create({
      data: {
        customerId: appointment.customerId,
        serviceId: appointment.serviceId,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        notes: appointment.notes,
        status: appointment.status.toUpperCase() as any,
        remindersSent: appointment.remindersSent.map(r => r === '24h' ? 'TWENTY_FOUR_HOUR' : 'TWO_HOUR') as any,
      },
      include: {
        customer: true,
        service: true,
      },
    });

    return new AppointmentModel({
      ...created,
      status: created.status.toLowerCase() as AppointmentStatus,
      notes: created.notes || undefined,
      remindersSent: created.remindersSent.map((r: any) => r === 'TWENTY_FOUR_HOUR' ? '24h' : '2h') as any[],
    });
  }

  async update(id: string, updates: UpdateAppointmentRequest): Promise<AppointmentModel> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Appointment with ID ${id} not found`);
    }

    existing.applyUpdate(updates);
    
    if (!existing.validate()) {
      throw new Error(`Invalid appointment data: ${existing.getValidationErrors().join(', ')}`);
    }

    // Check for conflicts if time is being updated
    if (updates.startTime || updates.endTime) {
      const conflicts = await this.findConflicting(existing.startTime, existing.endTime, id);
      if (conflicts.length > 0) {
        throw new Error('Updated appointment time conflicts with existing booking');
      }
    }

    const updated = await this.prisma.appointment.update({
      where: { id },
      data: {
        startTime: existing.startTime,
        endTime: existing.endTime,
        serviceId: existing.serviceId,
        notes: existing.notes,
        status: existing.status.toUpperCase() as any,
        remindersSent: existing.remindersSent.map(r => r === '24h' ? 'TWENTY_FOUR_HOUR' : 'TWO_HOUR') as any,
      },
      include: {
        customer: true,
        service: true,
      },
    });

    return new AppointmentModel({
      ...updated,
      status: updated.status.toLowerCase() as AppointmentStatus,
      notes: updated.notes || undefined,
      remindersSent: updated.remindersSent.map((r: any) => r === 'TWENTY_FOUR_HOUR' ? '24h' : '2h') as any[],
    });
  }

  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Appointment with ID ${id} not found`);
    }

    await this.prisma.appointment.delete({
      where: { id },
    });
  }

  async findConflicting(startTime: Date, endTime: Date, excludeId?: string): Promise<AppointmentModel[]> {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        AND: [
          {
            OR: [
              {
                AND: [
                  { startTime: { lte: startTime } },
                  { endTime: { gt: startTime } },
                ],
              },
              {
                AND: [
                  { startTime: { lt: endTime } },
                  { endTime: { gte: endTime } },
                ],
              },
              {
                AND: [
                  { startTime: { gte: startTime } },
                  { endTime: { lte: endTime } },
                ],
              },
            ],
          },
          {
            status: {
              in: ['PENDING', 'CONFIRMED'],
            },
          },
          ...(excludeId ? [{ id: { not: excludeId } }] : []),
        ],
      },
      include: {
        customer: true,
        service: true,
      },
    });

    return appointments.map((appointment: any) => new AppointmentModel({
      ...appointment,
      status: appointment.status.toLowerCase() as AppointmentStatus,
      remindersSent: appointment.remindersSent as any[],
    }));
  }

  async findUpcoming(limit: number = 50): Promise<AppointmentModel[]> {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        startTime: { gte: new Date() },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      include: {
        customer: true,
        service: true,
      },
      orderBy: { startTime: 'asc' },
      take: limit,
    });

    return appointments.map((appointment: any) => new AppointmentModel({
      ...appointment,
      status: appointment.status.toLowerCase() as AppointmentStatus,
      remindersSent: appointment.remindersSent as any[],
    }));
  }

  async findNeedingReminders(): Promise<AppointmentModel[]> {
    const now = new Date();
    const twentyFourHoursFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const appointments = await this.prisma.appointment.findMany({
      where: {
        AND: [
          { status: { in: ['PENDING', 'CONFIRMED'] } },
          { startTime: { gte: now } },
          {
            OR: [
              // Need 24h reminder
              {
                AND: [
                  { startTime: { lte: twentyFourHoursFromNow } },
                  { startTime: { gt: twoHoursFromNow } },
                  { NOT: { remindersSent: { has: 'TWENTY_FOUR_HOUR' } } },
                ],
              },
              // Need 2h reminder
              {
                AND: [
                  { startTime: { lte: twoHoursFromNow } },
                  { startTime: { gt: now } },
                  { NOT: { remindersSent: { has: 'TWO_HOUR' } } },
                ],
              },
            ],
          },
        ],
      },
      include: {
        customer: true,
        service: true,
      },
      orderBy: { startTime: 'asc' },
    });

    return appointments.map((appointment: any) => new AppointmentModel({
      ...appointment,
      status: appointment.status.toLowerCase() as AppointmentStatus,
      remindersSent: appointment.remindersSent as any[],
    }));
  }

  async markReminderSent(id: string, reminderType: '24h' | '2h'): Promise<void> {
    const appointment = await this.findById(id);
    if (!appointment) {
      throw new Error(`Appointment with ID ${id} not found`);
    }

    appointment.addReminderSent(reminderType);

    await this.prisma.appointment.update({
      where: { id },
      data: {
        remindersSent: appointment.remindersSent.map(r => r === '24h' ? 'TWENTY_FOUR_HOUR' : 'TWO_HOUR') as any,
      },
    });
  }
}