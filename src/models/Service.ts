import { Validators } from '../utils/Validators';

export interface Service {
  id: string;
  name: string;
  description: string;
  duration: number; // in minutes
  price?: number;
  isActive: boolean;
  bufferTime: number; // minutes between appointments
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateServiceRequest {
  name: string;
  description: string;
  duration: number;
  price?: number;
  bufferTime?: number;
}

export interface UpdateServiceRequest {
  name?: string;
  description?: string;
  duration?: number;
  price?: number;
  isActive?: boolean;
  bufferTime?: number;
}

export class ServiceModel implements Service {
  id: string;
  name: string;
  description: string;
  duration: number;
  price?: number;
  isActive: boolean;
  bufferTime: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<Service>) {
    this.id = data.id || '';
    this.name = data.name || '';
    this.description = data.description || '';
    this.duration = data.duration || 60;
    this.price = data.price;
    this.isActive = data.isActive ?? true;
    this.bufferTime = data.bufferTime || 15;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  validate(): boolean {
    const errors = this.getValidationErrors();
    return errors.length === 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];

    if (!this.name || this.name.trim().length === 0) {
      errors.push('Service name is required');
    } else if (this.name.length < 2 || this.name.length > 100) {
      errors.push('Service name must be between 2 and 100 characters');
    }

    if (!this.description || this.description.trim().length === 0) {
      errors.push('Service description is required');
    } else if (this.description.length > 500) {
      errors.push('Service description must not exceed 500 characters');
    }

    if (!Validators.isValidServiceDuration(this.duration)) {
      errors.push('Service duration must be between 1 and 480 minutes (8 hours)');
    }

    if (this.price !== undefined && (this.price < 0 || this.price > 10000)) {
      errors.push('Service price must be between 0 and 10000');
    }

    if (this.bufferTime < 0 || this.bufferTime > 120) {
      errors.push('Buffer time must be between 0 and 120 minutes');
    }

    return errors;
  }

  getTotalDuration(): number {
    return this.duration + this.bufferTime;
  }

  isAvailable(): boolean {
    return this.isActive;
  }

  deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  activate(): void {
    this.isActive = true;
    this.updatedAt = new Date();
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      duration: this.duration,
      price: this.price,
      isActive: this.isActive,
      bufferTime: this.bufferTime,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  static fromCreateRequest(request: CreateServiceRequest): ServiceModel {
    return new ServiceModel({
      name: request.name,
      description: request.description,
      duration: request.duration,
      price: request.price,
      bufferTime: request.bufferTime || 15,
    });
  }

  applyUpdate(update: UpdateServiceRequest): void {
    if (update.name !== undefined) this.name = update.name;
    if (update.description !== undefined) this.description = update.description;
    if (update.duration !== undefined) this.duration = update.duration;
    if (update.price !== undefined) this.price = update.price;
    if (update.isActive !== undefined) this.isActive = update.isActive;
    if (update.bufferTime !== undefined) this.bufferTime = update.bufferTime;
    this.updatedAt = new Date();
  }
}