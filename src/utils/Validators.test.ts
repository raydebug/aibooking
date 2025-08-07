import { Validators } from './Validators';

describe('Validators', () => {
  describe('isValidPhoneNumber', () => {
    it('should validate correct phone numbers', () => {
      expect(Validators.isValidPhoneNumber('+1234567890')).toBe(true);
      expect(Validators.isValidPhoneNumber('1234567890')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(Validators.isValidPhoneNumber('')).toBe(false);
      expect(Validators.isValidPhoneNumber('abc')).toBe(false);
      expect(Validators.isValidPhoneNumber('+0123')).toBe(false);
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct email addresses', () => {
      expect(Validators.isValidEmail('test@example.com')).toBe(true);
      expect(Validators.isValidEmail('user.name@domain.co.uk')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(Validators.isValidEmail('')).toBe(false);
      expect(Validators.isValidEmail('invalid-email')).toBe(false);
      expect(Validators.isValidEmail('test@')).toBe(false);
    });
  });

  describe('isValidDate', () => {
    it('should validate correct dates', () => {
      expect(Validators.isValidDate(new Date())).toBe(true);
      expect(Validators.isValidDate(new Date('2024-01-01'))).toBe(true);
    });

    it('should reject invalid dates', () => {
      expect(Validators.isValidDate(new Date('invalid'))).toBe(false);
    });
  });

  describe('sanitizeInput', () => {
    it('should sanitize input by removing dangerous characters', () => {
      expect(Validators.sanitizeInput('  hello world  ')).toBe('hello world');
      expect(Validators.sanitizeInput('<script>alert("xss")</script>')).toBe('scriptalert("xss")/script');
    });
  });
});