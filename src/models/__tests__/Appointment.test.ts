import { AppointmentModel, CreateAppointmentRequest, UpdateAppointmentRequest } from '../Appointment';

describe('AppointmentModel', () => {
  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
  const futureEndDate = new Date(futureDate.getTime() + 60 * 60 * 1000); // 1 hour later

  describe('constructor', () => {
    it('should create appointment with default values', () => {
      const appointment = new AppointmentModel({});
      
      expect(appointment.id).toBe('');
      expect(appointment.customerId).toBe('');
      expect(appointment.serviceId).toBe('');
      expect(appointment.status).toBe('pending');
      expect(appointment.remindersSent).toEqual([]);
      expect(appointment.createdAt).toBeInstanceOf(Date);
      expect(appointment.updatedAt).toBeInstanceOf(Date);
    });

    it('should create appointment with provided values', () => {
      const data = {
        id: 'appt-123',
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'confirmed' as const,
        notes: 'Test appointment',
      };

      const appointment = new AppointmentModel(data);

      expect(appointment.id).toBe(data.id);
      expect(appointment.customerId).toBe(data.customerId);
      expect(appointment.serviceId).toBe(data.serviceId);
      expect(appointment.startTime).toBe(data.startTime);
      expect(appointment.endTime).toBe(data.endTime);
      expect(appointment.status).toBe(data.status);
      expect(appointment.notes).toBe(data.notes);
    });
  });

  describe('validate', () => {
    it('should return true for valid appointment', () => {
      const appointment = new AppointmentModel({
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: futureDate,
        endTime: futureEndDate,
      });

      expect(appointment.validate()).toBe(true);
    });

    it('should return false for appointment without customer ID', () => {
      const appointment = new AppointmentModel({
        serviceId: 'serv-123',
        startTime: futureDate,
        endTime: futureEndDate,
      });

      expect(appointment.validate()).toBe(false);
    });

    it('should return false for appointment with end time before start time', () => {
      const appointment = new AppointmentModel({
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: futureEndDate,
        endTime: futureDate,
      });

      expect(appointment.validate()).toBe(false);
    });

    it('should return false for appointment in the past', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const pastEndDate = new Date(pastDate.getTime() + 60 * 60 * 1000);

      const appointment = new AppointmentModel({
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: pastDate,
        endTime: pastEndDate,
      });

      expect(appointment.validate()).toBe(false);
    });
  });

  describe('getDuration', () => {
    it('should return duration in minutes', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
      });

      expect(appointment.getDuration()).toBe(60);
    });
  });

  describe('isUpcoming', () => {
    it('should return true for future confirmed appointment', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'confirmed',
      });

      expect(appointment.isUpcoming()).toBe(true);
    });

    it('should return false for past appointment', () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const pastEndDate = new Date(pastDate.getTime() + 60 * 60 * 1000);

      const appointment = new AppointmentModel({
        startTime: pastDate,
        endTime: pastEndDate,
        status: 'confirmed',
      });

      expect(appointment.isUpcoming()).toBe(false);
    });

    it('should return false for cancelled appointment', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'cancelled',
      });

      expect(appointment.isUpcoming()).toBe(false);
    });
  });

  describe('canBeCancelled', () => {
    it('should return true for upcoming appointment', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'confirmed',
      });

      expect(appointment.canBeCancelled()).toBe(true);
    });

    it('should return false for already cancelled appointment', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'cancelled',
      });

      expect(appointment.canBeCancelled()).toBe(false);
    });
  });

  describe('confirm', () => {
    it('should confirm pending appointment', () => {
      const appointment = new AppointmentModel({
        status: 'pending',
      });

      appointment.confirm();

      expect(appointment.status).toBe('confirmed');
    });

    it('should not change status if not pending', () => {
      const appointment = new AppointmentModel({
        status: 'cancelled',
      });

      appointment.confirm();

      expect(appointment.status).toBe('cancelled');
    });
  });

  describe('cancel', () => {
    it('should cancel upcoming appointment', () => {
      const appointment = new AppointmentModel({
        startTime: futureDate,
        endTime: futureEndDate,
        status: 'confirmed',
      });

      appointment.cancel();

      expect(appointment.status).toBe('cancelled');
    });
  });

  describe('needsReminder', () => {
    it('should return true for 24h reminder when appointment is within 24 hours', () => {
      const nearFutureDate = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12 hours from now
      const nearFutureEndDate = new Date(nearFutureDate.getTime() + 60 * 60 * 1000);

      const appointment = new AppointmentModel({
        startTime: nearFutureDate,
        endTime: nearFutureEndDate,
        remindersSent: [],
      });

      expect(appointment.needsReminder('24h')).toBe(true);
    });

    it('should return false for 24h reminder when already sent', () => {
      const nearFutureDate = new Date(Date.now() + 12 * 60 * 60 * 1000);
      const nearFutureEndDate = new Date(nearFutureDate.getTime() + 60 * 60 * 1000);

      const appointment = new AppointmentModel({
        startTime: nearFutureDate,
        endTime: nearFutureEndDate,
        remindersSent: ['24h'],
      });

      expect(appointment.needsReminder('24h')).toBe(false);
    });

    it('should return true for 2h reminder when appointment is within 2 hours', () => {
      const nearFutureDate = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour from now
      const nearFutureEndDate = new Date(nearFutureDate.getTime() + 60 * 60 * 1000);

      const appointment = new AppointmentModel({
        startTime: nearFutureDate,
        endTime: nearFutureEndDate,
        remindersSent: [],
      });

      expect(appointment.needsReminder('2h')).toBe(true);
    });
  });

  describe('addReminderSent', () => {
    it('should add reminder type to sent list', () => {
      const appointment = new AppointmentModel({
        remindersSent: [],
      });

      appointment.addReminderSent('24h');

      expect(appointment.remindersSent).toContain('24h');
    });

    it('should not add duplicate reminder types', () => {
      const appointment = new AppointmentModel({
        remindersSent: ['24h'],
      });

      appointment.addReminderSent('24h');

      expect(appointment.remindersSent.filter(r => r === '24h')).toHaveLength(1);
    });
  });

  describe('fromCreateRequest', () => {
    it('should create appointment from create request', () => {
      const request: CreateAppointmentRequest = {
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: futureDate,
        endTime: futureEndDate,
        notes: 'Test appointment',
      };

      const appointment = AppointmentModel.fromCreateRequest(request);

      expect(appointment.customerId).toBe(request.customerId);
      expect(appointment.serviceId).toBe(request.serviceId);
      expect(appointment.startTime).toBe(request.startTime);
      expect(appointment.endTime).toBe(request.endTime);
      expect(appointment.notes).toBe(request.notes);
    });
  });

  describe('applyUpdate', () => {
    it('should apply updates to appointment', () => {
      const appointment = new AppointmentModel({
        customerId: 'cust-123',
        serviceId: 'serv-123',
        startTime: futureDate,
        endTime: futureEndDate,
        notes: 'Original notes',
      });

      const newStartTime = new Date(futureDate.getTime() + 60 * 60 * 1000);
      const newEndTime = new Date(newStartTime.getTime() + 60 * 60 * 1000);

      const update: UpdateAppointmentRequest = {
        startTime: newStartTime,
        endTime: newEndTime,
        notes: 'Updated notes',
        status: 'confirmed',
      };

      appointment.applyUpdate(update);

      expect(appointment.startTime).toBe(update.startTime);
      expect(appointment.endTime).toBe(update.endTime);
      expect(appointment.notes).toBe(update.notes);
      expect(appointment.status).toBe(update.status);
    });
  });
});