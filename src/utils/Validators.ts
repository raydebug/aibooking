export class Validators {
  static isValidPhoneNumber(phoneNumber: string): boolean {
    // Basic phone number validation - will be enhanced in later tasks
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phoneNumber);
  }

  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static isValidDate(date: Date): boolean {
    return date instanceof Date && !isNaN(date.getTime());
  }

  static isValidTimeSlot(startTime: Date, endTime: Date): boolean {
    return this.isValidDate(startTime) && 
           this.isValidDate(endTime) && 
           startTime < endTime;
  }

  static isValidServiceDuration(duration: number): boolean {
    return duration > 0 && duration <= 480; // Max 8 hours
  }

  static sanitizeInput(input: string): string {
    return input.trim().replace(/[<>]/g, '');
  }
}