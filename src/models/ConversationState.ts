import { Validators } from '../utils/Validators';

export type ConversationFlow = 'booking' | 'rescheduling' | 'cancellation' | 'inquiry';

// Mapping between model enum and Prisma enum
export const ConversationFlowMapping = {
  booking: 'BOOKING' as const,
  rescheduling: 'RESCHEDULING' as const,
  cancellation: 'CANCELLATION' as const,
  inquiry: 'INQUIRY' as const,
} as const;

export const PrismaToModelFlowMapping = {
  BOOKING: 'booking' as const,
  RESCHEDULING: 'rescheduling' as const,
  CANCELLATION: 'cancellation' as const,
  INQUIRY: 'inquiry' as const,
} as const;

export interface ConversationState {
  id?: string;
  phoneNumber: string;
  customerId?: string;
  currentFlow: ConversationFlow;
  step: string;
  collectedData: Record<string, any>;
  lastActivity: Date;
  appointmentId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateConversationStateRequest {
  phoneNumber: string;
  customerId?: string;
  currentFlow: ConversationFlow;
  step?: string;
  collectedData?: Record<string, any>;
  appointmentId?: string;
}

export interface UpdateConversationStateRequest {
  currentFlow?: ConversationFlow;
  step?: string;
  collectedData?: Record<string, any>;
  appointmentId?: string;
}

export class ConversationStateModel implements ConversationState {
  id?: string;
  phoneNumber: string;
  customerId?: string;
  currentFlow: ConversationFlow;
  step: string;
  collectedData: Record<string, any>;
  lastActivity: Date;
  appointmentId?: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<ConversationState>) {
    this.id = data.id;
    this.phoneNumber = data.phoneNumber || '';
    this.customerId = data.customerId;
    this.currentFlow = data.currentFlow || 'inquiry';
    this.step = data.step || 'initial';
    this.collectedData = data.collectedData || {};
    this.lastActivity = data.lastActivity || new Date();
    this.appointmentId = data.appointmentId;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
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

    if (!this.currentFlow) {
      errors.push('Current flow is required');
    } else if (!this.isValidFlow(this.currentFlow)) {
      errors.push('Invalid conversation flow');
    }

    if (!this.step) {
      errors.push('Step is required');
    }

    return errors;
  }

  private isValidFlow(flow: string): boolean {
    const validFlows: ConversationFlow[] = ['booking', 'rescheduling', 'cancellation', 'inquiry'];
    return validFlows.includes(flow as ConversationFlow);
  }

  updateActivity(): void {
    this.lastActivity = new Date();
    this.updatedAt = new Date();
  }

  isExpired(timeoutMinutes: number = 30): boolean {
    const now = new Date();
    const diffMinutes = (now.getTime() - this.lastActivity.getTime()) / (1000 * 60);
    return diffMinutes > timeoutMinutes;
  }

  setStep(step: string): void {
    this.step = step;
    this.updateActivity();
  }

  setFlow(flow: ConversationFlow): void {
    this.currentFlow = flow;
    this.step = 'initial';
    this.collectedData = {};
    this.updateActivity();
  }

  setData(key: string, value: any): void {
    this.collectedData[key] = value;
    this.updateActivity();
  }

  getData(key: string): any {
    return this.collectedData[key];
  }

  hasData(key: string): boolean {
    return key in this.collectedData && this.collectedData[key] !== undefined;
  }

  clearData(): void {
    this.collectedData = {};
    this.updateActivity();
  }

  getProgress(): number {
    const totalSteps = this.getTotalStepsForFlow();
    const currentStepIndex = this.getStepIndex();
    return totalSteps > 0 ? Math.round((currentStepIndex / totalSteps) * 100) : 0;
  }

  private getTotalStepsForFlow(): number {
    switch (this.currentFlow) {
      case 'booking':
        return 5; // initial -> service -> datetime -> confirmation -> complete
      case 'rescheduling':
        return 4; // initial -> datetime -> confirmation -> complete
      case 'cancellation':
        return 3; // initial -> confirmation -> complete
      case 'inquiry':
        return 2; // initial -> response
      default:
        return 1;
    }
  }

  private getStepIndex(): number {
    const stepOrder: Record<string, number> = {
      initial: 0,
      service: 1,
      datetime: 2,
      confirmation: 3,
      complete: 4,
      response: 1,
    };
    return stepOrder[this.step] || 0;
  }

  isComplete(): boolean {
    return this.step === 'complete';
  }

  canTimeout(): boolean {
    return !this.isComplete() && this.currentFlow !== 'inquiry';
  }

  reset(): void {
    this.currentFlow = 'inquiry';
    this.step = 'initial';
    this.collectedData = {};
    this.appointmentId = undefined;
    this.updateActivity();
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      phoneNumber: this.phoneNumber,
      customerId: this.customerId,
      currentFlow: this.currentFlow,
      step: this.step,
      collectedData: this.collectedData,
      lastActivity: this.lastActivity.toISOString(),
      appointmentId: this.appointmentId,
      progress: this.getProgress(),
      isExpired: this.isExpired(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  static fromCreateRequest(request: CreateConversationStateRequest): ConversationStateModel {
    return new ConversationStateModel({
      phoneNumber: request.phoneNumber,
      customerId: request.customerId,
      currentFlow: request.currentFlow,
      step: request.step || 'initial',
      collectedData: request.collectedData || {},
      appointmentId: request.appointmentId,
    });
  }

  applyUpdate(update: UpdateConversationStateRequest): void {
    if (update.currentFlow !== undefined) this.currentFlow = update.currentFlow;
    if (update.step !== undefined) this.step = update.step;
    if (update.collectedData !== undefined) this.collectedData = update.collectedData;
    if (update.appointmentId !== undefined) this.appointmentId = update.appointmentId;
    this.updateActivity();
  }
}