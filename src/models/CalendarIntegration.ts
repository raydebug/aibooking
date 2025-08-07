export type CalendarProvider = 'google' | 'outlook' | 'apple';
export type CalendarSyncStatus = 'pending' | 'synced' | 'error';

export interface CalendarIntegration {
  id: string;
  provider: CalendarProvider;
  accessToken: string;
  refreshToken?: string;
  calendarId: string;
  isActive: boolean;
  lastSync?: Date;
  syncStatus: CalendarSyncStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCalendarIntegrationRequest {
  provider: CalendarProvider;
  accessToken: string;
  refreshToken?: string;
  calendarId: string;
}

export interface UpdateCalendarIntegrationRequest {
  accessToken?: string;
  refreshToken?: string;
  calendarId?: string;
  isActive?: boolean;
  syncStatus?: CalendarSyncStatus;
}

export class CalendarIntegrationModel implements CalendarIntegration {
  id: string;
  provider: CalendarProvider;
  accessToken: string;
  refreshToken?: string;
  calendarId: string;
  isActive: boolean;
  lastSync?: Date;
  syncStatus: CalendarSyncStatus;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<CalendarIntegration>) {
    this.id = data.id || '';
    this.provider = data.provider || 'google';
    this.accessToken = data.accessToken || '';
    this.refreshToken = data.refreshToken;
    this.calendarId = data.calendarId || '';
    this.isActive = data.isActive ?? true;
    this.lastSync = data.lastSync;
    this.syncStatus = data.syncStatus || 'pending';
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  validate(): boolean {
    const errors = this.getValidationErrors();
    return errors.length === 0;
  }

  getValidationErrors(): string[] {
    const errors: string[] = [];

    if (!this.provider) {
      errors.push('Calendar provider is required');
    } else if (!this.isValidProvider(this.provider)) {
      errors.push('Invalid calendar provider');
    }

    if (!this.accessToken) {
      errors.push('Access token is required');
    }

    if (!this.calendarId) {
      errors.push('Calendar ID is required');
    }

    if (!this.isValidSyncStatus(this.syncStatus)) {
      errors.push('Invalid sync status');
    }

    return errors;
  }

  private isValidProvider(provider: string): boolean {
    const validProviders: CalendarProvider[] = ['google', 'outlook', 'apple'];
    return validProviders.includes(provider as CalendarProvider);
  }

  private isValidSyncStatus(status: string): boolean {
    const validStatuses: CalendarSyncStatus[] = ['pending', 'synced', 'error'];
    return validStatuses.includes(status as CalendarSyncStatus);
  }

  updateSync(status: CalendarSyncStatus): void {
    this.syncStatus = status;
    this.lastSync = new Date();
    this.updatedAt = new Date();
  }

  activate(): void {
    this.isActive = true;
    this.updatedAt = new Date();
  }

  deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  updateTokens(accessToken: string, refreshToken?: string): void {
    this.accessToken = accessToken;
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }
    this.updatedAt = new Date();
  }

  needsTokenRefresh(): boolean {
    // This would typically check token expiration
    // For now, we'll assume tokens need refresh if sync status is error
    return this.syncStatus === 'error';
  }

  toJSON(): Record<string, any> {
    return {
      id: this.id,
      provider: this.provider,
      calendarId: this.calendarId,
      isActive: this.isActive,
      lastSync: this.lastSync?.toISOString(),
      syncStatus: this.syncStatus,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      // Note: We don't include tokens in JSON for security
    };
  }

  static fromCreateRequest(request: CreateCalendarIntegrationRequest): CalendarIntegrationModel {
    return new CalendarIntegrationModel({
      provider: request.provider,
      accessToken: request.accessToken,
      refreshToken: request.refreshToken,
      calendarId: request.calendarId,
    });
  }

  applyUpdate(update: UpdateCalendarIntegrationRequest): void {
    if (update.accessToken !== undefined) this.accessToken = update.accessToken;
    if (update.refreshToken !== undefined) this.refreshToken = update.refreshToken;
    if (update.calendarId !== undefined) this.calendarId = update.calendarId;
    if (update.isActive !== undefined) this.isActive = update.isActive;
    if (update.syncStatus !== undefined) this.syncStatus = update.syncStatus;
    this.updatedAt = new Date();
  }
}