import { Validators } from '../utils/Validators';

export interface Customer {
  id: string;
  phoneNumber: string;
  name?: string;
  email?: string;
  preferredLanguage: string;
  createdAt: Date;
  lastContact: Date;
}

export interface CreateCustomerRequest {
  phoneNumber: string;
  name?: string;
  email?: string;
  preferredLanguage?: string;
}

export interface UpdateCustomerRequest {
  name?: string;
  email?: string;
  preferredLanguage?: string;
}

export class CustomerModel implements Customer {
  id: string;
  phoneNumber: string;
  name?: string;
  email?: string;
  preferredLanguage: string;
  createdAt: Date;
  lastContact: Date;

  constructor(data: Partial<Customer>) {
    this.id = data.id || '';
    this.phoneNumber = data.phoneNumber || '';
    this.name = data.name;
    this.email = data.email;
    this.preferredLanguage = data.preferredLanguage || 'en';
    this.createdAt = data.createdAt || new Date();
    this.lastContact = data.lastContact || new Date();
  }

  validate(): boolean {
    const errors = this.getValidationErrors();
    return errors.length === 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];

    if (!this.phoneNumber) {
      errors.push('Phone number is required');
    } else if (!Validators.isValidPhoneNumber(this.phoneNumber)) {
      errors.push('Phone number format is invalid');
    }

    if (!this.preferredLanguage) {
      errors.push('Preferred language is required');
    } else if (!this.isValidLanguageCode(this.preferredLanguage)) {
      errors.push('Invalid language code');
    }

    if (this.email && !Validators.isValidEmail(this.email)) {
      errors.push('Email format is invalid');
    }

    if (this.name && (this.name.length < 2 || this.name.length > 100)) {
      errors.push('Name must be between 2 and 100 characters');
    }

    return errors;
  }

  private isValidLanguageCode(code: string): boolean {
    const validCodes = ['en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ar'];
    return validCodes.includes(code.toLowerCase());
  }

  updateLastContact(): void {
    this.lastContact = new Date();
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      phoneNumber: this.phoneNumber,
      name: this.name,
      email: this.email,
      preferredLanguage: this.preferredLanguage,
      createdAt: this.createdAt.toISOString(),
      lastContact: this.lastContact.toISOString(),
    };
  }

  static fromCreateRequest(request: CreateCustomerRequest): CustomerModel {
    return new CustomerModel({
      phoneNumber: request.phoneNumber,
      name: request.name,
      email: request.email,
      preferredLanguage: request.preferredLanguage || 'en',
    });
  }

  applyUpdate(update: UpdateCustomerRequest): void {
    if (update.name !== undefined) this.name = update.name;
    if (update.email !== undefined) this.email = update.email;
    if (update.preferredLanguage !== undefined) this.preferredLanguage = update.preferredLanguage;
  }
}