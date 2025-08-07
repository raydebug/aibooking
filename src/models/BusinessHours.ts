export interface BusinessHours {
  id?: string;
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  openTime: string; // HH:mm format
  closeTime: string; // HH:mm format
  isOpen: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBusinessHoursRequest {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOpen?: boolean;
}

export interface UpdateBusinessHoursRequest {
  openTime?: string;
  closeTime?: string;
  isOpen?: boolean;
}

export class BusinessHoursModel implements BusinessHours {
  id?: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<BusinessHours>) {
    this.id = data.id;
    this.dayOfWeek = data.dayOfWeek || 0;
    this.openTime = data.openTime || '09:00';
    this.closeTime = data.closeTime || '17:00';
    this.isOpen = data.isOpen ?? true;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  validate(): boolean {
    const errors = this.getValidationErrors();
    return errors.length === 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];

    if (this.dayOfWeek < 0 || this.dayOfWeek > 6) {
      errors.push('Day of week must be between 0 (Sunday) and 6 (Saturday)');
    }

    if (!this.isValidTimeFormat(this.openTime)) {
      errors.push('Open time must be in HH:mm format (e.g., 09:00)');
    }

    if (!this.isValidTimeFormat(this.closeTime)) {
      errors.push('Close time must be in HH:mm format (e.g., 17:00)');
    }

    if (this.isValidTimeFormat(this.openTime) && this.isValidTimeFormat(this.closeTime)) {
      if (this.openTime >= this.closeTime) {
        errors.push('Open time must be before close time');
      }
    }

    return errors;
  }

  private isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  }

  isOpenAt(time: string): boolean {
    if (!this.isOpen) return false;
    if (!this.isValidTimeFormat(time)) return false;
    return time >= this.openTime && time <= this.closeTime;
  }

  isOpenAtDateTime(dateTime: Date): boolean {
    if (!this.isOpen) return false;
    
    const dayOfWeek = dateTime.getDay();
    if (dayOfWeek !== this.dayOfWeek) return false;

    const timeString = this.formatTimeFromDate(dateTime);
    return this.isOpenAt(timeString);
  }

  private formatTimeFromDate(date: Date): string {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  getDayName(): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[this.dayOfWeek] || 'Unknown';
  }

  getOperatingHours(): string {
    if (!this.isOpen) {
      return 'Closed';
    }
    return `${this.openTime} - ${this.closeTime}`;
  }

  getTotalHours(): number {
    if (!this.isOpen) return 0;

    const openTimeParts = this.openTime.split(':').map(Number);
    const closeTimeParts = this.closeTime.split(':').map(Number);

    if (openTimeParts.length !== 2 || closeTimeParts.length !== 2) return 0;

    const [openHour, openMinute] = openTimeParts;
    const [closeHour, closeMinute] = closeTimeParts;

    if (openHour === undefined || openMinute === undefined || 
        closeHour === undefined || closeMinute === undefined) return 0;

    const openMinutes = openHour * 60 + openMinute;
    const closeMinutes = closeHour * 60 + closeMinute;

    return (closeMinutes - openMinutes) / 60;
  }

  close(): void {
    this.isOpen = false;
    this.updatedAt = new Date();
  }

  open(): void {
    this.isOpen = true;
    this.updatedAt = new Date();
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      dayOfWeek: this.dayOfWeek,
      dayName: this.getDayName(),
      openTime: this.openTime,
      closeTime: this.closeTime,
      isOpen: this.isOpen,
      operatingHours: this.getOperatingHours(),
      totalHours: this.getTotalHours(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  static fromCreateRequest(request: CreateBusinessHoursRequest): BusinessHoursModel {
    return new BusinessHoursModel({
      dayOfWeek: request.dayOfWeek,
      openTime: request.openTime,
      closeTime: request.closeTime,
      isOpen: request.isOpen ?? true,
    });
  }

  applyUpdate(update: UpdateBusinessHoursRequest): void {
    if (update.openTime !== undefined) this.openTime = update.openTime;
    if (update.closeTime !== undefined) this.closeTime = update.closeTime;
    if (update.isOpen !== undefined) this.isOpen = update.isOpen;
    this.updatedAt = new Date();
  }

  static createDefaultWeek(): BusinessHoursModel[] {
    const defaultHours: CreateBusinessHoursRequest[] = [
      { dayOfWeek: 0, openTime: '10:00', closeTime: '16:00', isOpen: false }, // Sunday
      { dayOfWeek: 1, openTime: '09:00', closeTime: '17:00', isOpen: true },  // Monday
      { dayOfWeek: 2, openTime: '09:00', closeTime: '17:00', isOpen: true },  // Tuesday
      { dayOfWeek: 3, openTime: '09:00', closeTime: '17:00', isOpen: true },  // Wednesday
      { dayOfWeek: 4, openTime: '09:00', closeTime: '17:00', isOpen: true },  // Thursday
      { dayOfWeek: 5, openTime: '09:00', closeTime: '17:00', isOpen: true },  // Friday
      { dayOfWeek: 6, openTime: '10:00', closeTime: '16:00', isOpen: false }, // Saturday
    ];

    return defaultHours.map(hours => BusinessHoursModel.fromCreateRequest(hours));
  }
}