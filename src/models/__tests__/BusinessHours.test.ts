import { BusinessHoursModel, CreateBusinessHoursRequest } from '../BusinessHours';

describe('BusinessHoursModel', () => {
  describe('constructor', () => {
    it('should create business hours with default values', () => {
      const businessHours = new BusinessHoursModel({});
      
      expect(businessHours.dayOfWeek).toBe(0);
      expect(businessHours.openTime).toBe('09:00');
      expect(businessHours.closeTime).toBe('17:00');
      expect(businessHours.isOpen).toBe(true);
      expect(businessHours.createdAt).toBeInstanceOf(Date);
      expect(businessHours.updatedAt).toBeInstanceOf(Date);
    });

    it('should create business hours with provided values', () => {
      const data = {
        id: 'bh-123',
        dayOfWeek: 1,
        openTime: '08:00',
        closeTime: '18:00',
        isOpen: false,
      };

      const businessHours = new BusinessHoursModel(data);

      expect(businessHours.id).toBe(data.id);
      expect(businessHours.dayOfWeek).toBe(data.dayOfWeek);
      expect(businessHours.openTime).toBe(data.openTime);
      expect(businessHours.closeTime).toBe(data.closeTime);
      expect(businessHours.isOpen).toBe(data.isOpen);
    });
  });

  describe('validate', () => {
    it('should return true for valid business hours', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1,
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.validate()).toBe(true);
    });

    it('should return false for invalid day of week', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 7, // Invalid: should be 0-6
        openTime: '09:00',
        closeTime: '17:00',
      });

      expect(businessHours.validate()).toBe(false);
    });

    it('should return false for invalid time format', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1,
        openTime: '25:00', // Invalid hour
        closeTime: '17:00',
      });

      expect(businessHours.validate()).toBe(false);
    });

    it('should return false when open time is after close time', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1,
        openTime: '18:00',
        closeTime: '09:00',
      });

      expect(businessHours.validate()).toBe(false);
    });
  });

  describe('getValidationErrors', () => {
    it('should return empty array for valid business hours', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1,
        openTime: '09:00',
        closeTime: '17:00',
      });

      expect(businessHours.getValidationErrors()).toEqual([]);
    });

    it('should return errors for invalid business hours', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 8,
        openTime: '25:00',
        closeTime: '08:00',
      });

      const errors = businessHours.getValidationErrors();
      expect(errors).toContain('Day of week must be between 0 (Sunday) and 6 (Saturday)');
      expect(errors).toContain('Open time must be in HH:mm format (e.g., 09:00)');
    });
  });

  describe('isOpenAt', () => {
    it('should return true when time is within business hours', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.isOpenAt('12:00')).toBe(true);
    });

    it('should return false when time is before opening', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.isOpenAt('08:00')).toBe(false);
    });

    it('should return false when time is after closing', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.isOpenAt('18:00')).toBe(false);
    });

    it('should return false when business is closed', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: false,
      });

      expect(businessHours.isOpenAt('12:00')).toBe(false);
    });
  });

  describe('isOpenAtDateTime', () => {
    it('should return true when datetime matches day and time', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1, // Monday
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      // Create a Monday at 12:00
      const monday = new Date('2024-01-01T12:00:00'); // This is a Monday
      monday.setDate(monday.getDate() + (1 - monday.getDay())); // Ensure it's Monday

      expect(businessHours.isOpenAtDateTime(monday)).toBe(true);
    });

    it('should return false when day does not match', () => {
      const businessHours = new BusinessHoursModel({
        dayOfWeek: 1, // Monday
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      // Create a Tuesday at 12:00
      const tuesday = new Date('2024-01-02T12:00:00'); // This is a Tuesday

      expect(businessHours.isOpenAtDateTime(tuesday)).toBe(false);
    });
  });

  describe('getDayName', () => {
    it('should return correct day names', () => {
      expect(new BusinessHoursModel({ dayOfWeek: 0 }).getDayName()).toBe('Sunday');
      expect(new BusinessHoursModel({ dayOfWeek: 1 }).getDayName()).toBe('Monday');
      expect(new BusinessHoursModel({ dayOfWeek: 6 }).getDayName()).toBe('Saturday');
    });
  });

  describe('getOperatingHours', () => {
    it('should return formatted operating hours when open', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.getOperatingHours()).toBe('09:00 - 17:00');
    });

    it('should return "Closed" when not open', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: false,
      });

      expect(businessHours.getOperatingHours()).toBe('Closed');
    });
  });

  describe('getTotalHours', () => {
    it('should calculate total hours correctly', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: true,
      });

      expect(businessHours.getTotalHours()).toBe(8);
    });

    it('should return 0 when closed', () => {
      const businessHours = new BusinessHoursModel({
        openTime: '09:00',
        closeTime: '17:00',
        isOpen: false,
      });

      expect(businessHours.getTotalHours()).toBe(0);
    });
  });

  describe('createDefaultWeek', () => {
    it('should create default business hours for all days', () => {
      const defaultWeek = BusinessHoursModel.createDefaultWeek();

      expect(defaultWeek).toHaveLength(7);
      expect(defaultWeek[0]?.dayOfWeek).toBe(0); // Sunday
      expect(defaultWeek[1]?.dayOfWeek).toBe(1); // Monday
      expect(defaultWeek[6]?.dayOfWeek).toBe(6); // Saturday

      // Check that weekdays are open by default
      expect(defaultWeek[1]?.isOpen).toBe(true); // Monday
      expect(defaultWeek[2]?.isOpen).toBe(true); // Tuesday

      // Check that weekend days are closed by default
      expect(defaultWeek[0]?.isOpen).toBe(false); // Sunday
      expect(defaultWeek[6]?.isOpen).toBe(false); // Saturday
    });
  });

  describe('fromCreateRequest', () => {
    it('should create business hours from create request', () => {
      const request: CreateBusinessHoursRequest = {
        dayOfWeek: 1,
        openTime: '08:00',
        closeTime: '18:00',
        isOpen: true,
      };

      const businessHours = BusinessHoursModel.fromCreateRequest(request);

      expect(businessHours.dayOfWeek).toBe(request.dayOfWeek);
      expect(businessHours.openTime).toBe(request.openTime);
      expect(businessHours.closeTime).toBe(request.closeTime);
      expect(businessHours.isOpen).toBe(request.isOpen);
    });
  });

  describe('close and open', () => {
    it('should close business hours', () => {
      const businessHours = new BusinessHoursModel({
        isOpen: true,
      });

      businessHours.close();

      expect(businessHours.isOpen).toBe(false);
    });

    it('should open business hours', () => {
      const businessHours = new BusinessHoursModel({
        isOpen: false,
      });

      businessHours.open();

      expect(businessHours.isOpen).toBe(true);
    });
  });
});