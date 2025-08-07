import { ConversationState } from '../types/NLP';
import { ConversationStateModel, ConversationFlow, CreateConversationStateRequest, UpdateConversationStateRequest } from '../models/ConversationState';
import { ConversationStateRepository, IConversationStateRepository } from '../repositories/ConversationStateRepository';
import { Logger } from '../utils/Logger';

export interface IConversationStateManager {
  getState(phoneNumber: string): Promise<ConversationState | null>;
  updateState(phoneNumber: string, state: Partial<ConversationState>): Promise<void>;
  clearState(phoneNumber: string): Promise<void>;
  createState(phoneNumber: string, flow: ConversationFlow, customerId?: string): Promise<ConversationState>;
  setStep(phoneNumber: string, step: string): Promise<void>;
  setFlow(phoneNumber: string, flow: ConversationFlow): Promise<void>;
  setData(phoneNumber: string, key: string, value: any): Promise<void>;
  getData(phoneNumber: string, key: string): Promise<any>;
  hasData(phoneNumber: string, key: string): Promise<boolean>;
  clearData(phoneNumber: string): Promise<void>;
  isExpired(phoneNumber: string, timeoutMinutes?: number): Promise<boolean>;
  cleanupExpired(timeoutMinutes?: number): Promise<number>;
  getOrCreateState(phoneNumber: string, defaultFlow?: ConversationFlow, customerId?: string): Promise<ConversationState>;
}

export class ConversationStateManager implements IConversationStateManager {
  private readonly repository: IConversationStateRepository;
  private readonly logger: Logger;
  private readonly defaultTimeout: number = 30; // minutes

  constructor(repository?: IConversationStateRepository) {
    this.repository = repository || new ConversationStateRepository();
    this.logger = new Logger();
  }

  /**
   * Get conversation state for a phone number
   */
  async getState(phoneNumber: string): Promise<ConversationState | null> {
    try {
      const state = await this.repository.findByPhoneNumber(phoneNumber);
      
      if (!state) {
        return null;
      }

      // Check if state is expired
      if (state.isExpired(this.defaultTimeout)) {
        this.logger.info('Conversation state expired, clearing', { phoneNumber });
        await this.clearState(phoneNumber);
        return null;
      }

      return this.modelToState(state);
    } catch (error) {
      this.logger.error('Error getting conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Update conversation state
   */
  async updateState(phoneNumber: string, state: Partial<ConversationState>): Promise<void> {
    try {
      const updates: UpdateConversationStateRequest = {};
      
      if (state.currentFlow !== undefined) updates.currentFlow = state.currentFlow;
      if (state.step !== undefined) updates.step = state.step;
      if (state.collectedData !== undefined) updates.collectedData = state.collectedData;
      if (state.appointmentId !== undefined) updates.appointmentId = state.appointmentId;

      await this.repository.update(phoneNumber, updates);
      
      this.logger.info('Conversation state updated', { 
        phoneNumber, 
        flow: state.currentFlow, 
        step: state.step 
      });
    } catch (error) {
      this.logger.error('Error updating conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Clear conversation state
   */
  async clearState(phoneNumber: string): Promise<void> {
    try {
      await this.repository.delete(phoneNumber);
      this.logger.info('Conversation state cleared', { phoneNumber });
    } catch (error) {
      // If the state doesn't exist, that's fine
      if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
        this.logger.debug('Attempted to clear non-existent conversation state', { phoneNumber });
        return;
      }
      
      this.logger.error('Error clearing conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Create a new conversation state
   */
  async createState(phoneNumber: string, flow: ConversationFlow, customerId?: string): Promise<ConversationState> {
    try {
      const request: CreateConversationStateRequest = {
        phoneNumber,
        currentFlow: flow,
        step: 'initial',
        collectedData: {},
        customerId,
      };

      const state = await this.repository.create(request);
      
      this.logger.info('Conversation state created', { 
        phoneNumber, 
        flow, 
        customerId 
      });

      return this.modelToState(state);
    } catch (error) {
      this.logger.error('Error creating conversation state', error as Error, { phoneNumber, flow });
      throw error;
    }
  }

  /**
   * Set conversation step
   */
  async setStep(phoneNumber: string, step: string): Promise<void> {
    try {
      await this.repository.update(phoneNumber, { step });
      this.logger.debug('Conversation step updated', { phoneNumber, step });
    } catch (error) {
      this.logger.error('Error setting conversation step', error as Error, { phoneNumber, step });
      throw error;
    }
  }

  /**
   * Set conversation flow
   */
  async setFlow(phoneNumber: string, flow: ConversationFlow): Promise<void> {
    try {
      await this.repository.update(phoneNumber, { 
        currentFlow: flow, 
        step: 'initial', 
        collectedData: {} 
      });
      
      this.logger.info('Conversation flow updated', { phoneNumber, flow });
    } catch (error) {
      this.logger.error('Error setting conversation flow', error as Error, { phoneNumber, flow });
      throw error;
    }
  }

  /**
   * Set data in conversation state
   */
  async setData(phoneNumber: string, key: string, value: any): Promise<void> {
    try {
      const currentState = await this.repository.findByPhoneNumber(phoneNumber);
      
      if (!currentState) {
        throw new Error(`No conversation state found for phone number: ${phoneNumber}`);
      }

      const updatedData = { ...currentState.collectedData, [key]: value };
      await this.repository.update(phoneNumber, { collectedData: updatedData });
      
      this.logger.debug('Conversation data updated', { phoneNumber, key });
    } catch (error) {
      this.logger.error('Error setting conversation data', error as Error, { phoneNumber, key });
      throw error;
    }
  }

  /**
   * Get data from conversation state
   */
  async getData(phoneNumber: string, key: string): Promise<any> {
    try {
      const state = await this.repository.findByPhoneNumber(phoneNumber);
      
      if (!state) {
        return undefined;
      }

      return state.collectedData[key];
    } catch (error) {
      this.logger.error('Error getting conversation data', error as Error, { phoneNumber, key });
      throw error;
    }
  }

  /**
   * Check if conversation state has specific data
   */
  async hasData(phoneNumber: string, key: string): Promise<boolean> {
    try {
      const state = await this.repository.findByPhoneNumber(phoneNumber);
      
      if (!state) {
        return false;
      }

      return key in state.collectedData && state.collectedData[key] !== undefined;
    } catch (error) {
      this.logger.error('Error checking conversation data', error as Error, { phoneNumber, key });
      throw error;
    }
  }

  /**
   * Clear all data from conversation state
   */
  async clearData(phoneNumber: string): Promise<void> {
    try {
      await this.repository.update(phoneNumber, { collectedData: {} });
      this.logger.debug('Conversation data cleared', { phoneNumber });
    } catch (error) {
      this.logger.error('Error clearing conversation data', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Check if conversation state is expired
   */
  async isExpired(phoneNumber: string, timeoutMinutes?: number): Promise<boolean> {
    try {
      const state = await this.repository.findByPhoneNumber(phoneNumber);
      
      if (!state) {
        return true; // Non-existent state is considered expired
      }

      return state.isExpired(timeoutMinutes || this.defaultTimeout);
    } catch (error) {
      this.logger.error('Error checking if conversation state is expired', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Clean up expired conversation states
   */
  async cleanupExpired(timeoutMinutes?: number): Promise<number> {
    try {
      const deletedCount = await this.repository.deleteExpired(timeoutMinutes || this.defaultTimeout);
      
      this.logger.info('Expired conversation states cleaned up', { 
        deletedCount, 
        timeoutMinutes: timeoutMinutes || this.defaultTimeout 
      });

      return deletedCount;
    } catch (error) {
      this.logger.error('Error cleaning up expired conversation states', error as Error);
      throw error;
    }
  }

  /**
   * Get existing state or create a new one
   */
  async getOrCreateState(phoneNumber: string, defaultFlow: ConversationFlow = 'inquiry', customerId?: string): Promise<ConversationState> {
    try {
      let state = await this.getState(phoneNumber);
      
      if (!state) {
        state = await this.createState(phoneNumber, defaultFlow, customerId);
      }

      return state;
    } catch (error) {
      this.logger.error('Error getting or creating conversation state', error as Error, { phoneNumber, defaultFlow });
      throw error;
    }
  }

  /**
   * Get conversation state statistics
   */
  async getStatistics(): Promise<{
    total: number;
    byFlow: Record<string, number>;
    byStep: Record<string, number>;
    expired: number;
  }> {
    try {
      return await this.repository.getStatistics();
    } catch (error) {
      this.logger.error('Error getting conversation state statistics', error as Error);
      throw error;
    }
  }

  /**
   * Reset conversation state to initial inquiry flow
   */
  async resetState(phoneNumber: string): Promise<void> {
    try {
      await this.repository.update(phoneNumber, {
        currentFlow: 'inquiry',
        step: 'initial',
        collectedData: {},
        appointmentId: undefined,
      });

      this.logger.info('Conversation state reset', { phoneNumber });
    } catch (error) {
      this.logger.error('Error resetting conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Convert ConversationStateModel to ConversationState
   */
  private modelToState(model: ConversationStateModel): ConversationState {
    return {
      currentFlow: model.currentFlow,
      step: model.step,
      collectedData: model.collectedData,
      lastActivity: model.lastActivity,
      appointmentId: model.appointmentId,
    };
  }

  /**
   * Schedule periodic cleanup of expired states
   */
  startPeriodicCleanup(intervalMinutes: number = 60): NodeJS.Timeout {
    const interval = setInterval(async () => {
      try {
        await this.cleanupExpired();
      } catch (error) {
        this.logger.error('Error during periodic cleanup', error as Error);
      }
    }, intervalMinutes * 60 * 1000);

    this.logger.info('Periodic cleanup started', { intervalMinutes });
    return interval;
  }
}