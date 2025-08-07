import { ConversationStateManager } from '../ConversationStateManager';
import { ConversationStateModel } from '../../models/ConversationState';
import { IConversationStateRepository } from '../../repositories/ConversationStateRepository';
import { ConversationState } from '../../types/NLP';

describe('ConversationStateManager', () => {
  let manager: ConversationStateManager;
  let mockRepository: jest.Mocked<IConversationStateRepository>;

  beforeEach(() => {
    mockRepository = {
      findByPhoneNumber: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findExpired: jest.fn(),
      deleteExpired: jest.fn(),
      getStatistics: jest.fn(),
    } as jest.Mocked<IConversationStateRepository>;

    manager = new ConversationStateManager(mockRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getState', () => {
    it('should return conversation state when found and not expired', async () => {
      const mockState = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
        lastActivity: new Date(), // Recent activity
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(mockState);

      const result = await manager.getState('1234567890');

      expect(result).toEqual({
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
        lastActivity: expect.any(Date),
        appointmentId: undefined,
      });
    });

    it('should return null when state not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);

      const result = await manager.getState('1234567890');

      expect(result).toBeNull();
    });

    it('should clear and return null when state is expired', async () => {
      const expiredState = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
        lastActivity: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(expiredState);
      mockRepository.delete.mockResolvedValue();

      const result = await manager.getState('1234567890');

      expect(result).toBeNull();
      expect(mockRepository.delete).toHaveBeenCalledWith('1234567890');
    });
  });

  describe('updateState', () => {
    it('should update conversation state', async () => {
      const updates: Partial<ConversationState> = {
        currentFlow: 'booking',
        step: 'datetime',
        collectedData: { service: 'consultation', date: '2023-01-02' },
      };

      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        ...updates,
      }));

      await manager.updateState('1234567890', updates);

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        currentFlow: 'booking',
        step: 'datetime',
        collectedData: { service: 'consultation', date: '2023-01-02' },
      });
    });

    it('should handle partial updates', async () => {
      const updates: Partial<ConversationState> = {
        step: 'confirmation',
      };

      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'confirmation',
        collectedData: {},
      }));

      await manager.updateState('1234567890', updates);

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        step: 'confirmation',
      });
    });
  });

  describe('clearState', () => {
    it('should clear conversation state', async () => {
      mockRepository.delete.mockResolvedValue();

      await manager.clearState('1234567890');

      expect(mockRepository.delete).toHaveBeenCalledWith('1234567890');
    });

    it('should handle non-existent state gracefully', async () => {
      const error = new Error('Record to delete does not exist');
      mockRepository.delete.mockRejectedValue(error);

      await expect(manager.clearState('1234567890')).resolves.not.toThrow();
    });
  });

  describe('createState', () => {
    it('should create new conversation state', async () => {
      const mockCreated = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'initial',
        collectedData: {},
        customerId: 'customer-1',
      });

      mockRepository.create.mockResolvedValue(mockCreated);

      const result = await manager.createState('1234567890', 'booking', 'customer-1');

      expect(result).toEqual({
        currentFlow: 'booking',
        step: 'initial',
        collectedData: {},
        lastActivity: expect.any(Date),
        appointmentId: undefined,
      });

      expect(mockRepository.create).toHaveBeenCalledWith({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'initial',
        collectedData: {},
        customerId: 'customer-1',
      });
    });
  });

  describe('setStep', () => {
    it('should update conversation step', async () => {
      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'datetime',
        collectedData: {},
      }));

      await manager.setStep('1234567890', 'datetime');

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        step: 'datetime',
      });
    });
  });

  describe('setFlow', () => {
    it('should update conversation flow and reset step and data', async () => {
      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'cancellation',
        step: 'initial',
        collectedData: {},
      }));

      await manager.setFlow('1234567890', 'cancellation');

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        currentFlow: 'cancellation',
        step: 'initial',
        collectedData: {},
      });
    });
  });

  describe('setData', () => {
    it('should set data in conversation state', async () => {
      const existingState = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(existingState);
      mockRepository.update.mockResolvedValue(existingState);

      await manager.setData('1234567890', 'date', '2023-01-02');

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        collectedData: { service: 'consultation', date: '2023-01-02' },
      });
    });

    it('should throw error when state not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);

      await expect(manager.setData('1234567890', 'date', '2023-01-02'))
        .rejects.toThrow('No conversation state found for phone number: 1234567890');
    });
  });

  describe('getData', () => {
    it('should get data from conversation state', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation', date: '2023-01-02' },
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.getData('1234567890', 'service');

      expect(result).toBe('consultation');
    });

    it('should return undefined when state not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);

      const result = await manager.getData('1234567890', 'service');

      expect(result).toBeUndefined();
    });

    it('should return undefined when key not found', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.getData('1234567890', 'nonexistent');

      expect(result).toBeUndefined();
    });
  });

  describe('hasData', () => {
    it('should return true when data exists', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.hasData('1234567890', 'service');

      expect(result).toBe(true);
    });

    it('should return false when data does not exist', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.hasData('1234567890', 'date');

      expect(result).toBe(false);
    });

    it('should return false when state not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);

      const result = await manager.hasData('1234567890', 'service');

      expect(result).toBe(false);
    });
  });

  describe('clearData', () => {
    it('should clear all data from conversation state', async () => {
      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: {},
      }));

      await manager.clearData('1234567890');

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        collectedData: {},
      });
    });
  });

  describe('isExpired', () => {
    it('should return false for non-expired state', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: {},
        lastActivity: new Date(), // Recent activity
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.isExpired('1234567890');

      expect(result).toBe(false);
    });

    it('should return true for expired state', async () => {
      const state = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: {},
        lastActivity: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(state);

      const result = await manager.isExpired('1234567890');

      expect(result).toBe(true);
    });

    it('should return true when state not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);

      const result = await manager.isExpired('1234567890');

      expect(result).toBe(true);
    });
  });

  describe('cleanupExpired', () => {
    it('should clean up expired conversation states', async () => {
      mockRepository.deleteExpired.mockResolvedValue(5);

      const result = await manager.cleanupExpired(30);

      expect(result).toBe(5);
      expect(mockRepository.deleteExpired).toHaveBeenCalledWith(30);
    });

    it('should use default timeout when not provided', async () => {
      mockRepository.deleteExpired.mockResolvedValue(3);

      const result = await manager.cleanupExpired();

      expect(result).toBe(3);
      expect(mockRepository.deleteExpired).toHaveBeenCalledWith(30);
    });
  });

  describe('getOrCreateState', () => {
    it('should return existing state when found', async () => {
      const existingState = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'booking',
        step: 'service',
        collectedData: { service: 'consultation' },
        lastActivity: new Date(),
      });

      mockRepository.findByPhoneNumber.mockResolvedValue(existingState);

      const result = await manager.getOrCreateState('1234567890', 'inquiry');

      expect(result.currentFlow).toBe('booking');
      expect(result.step).toBe('service');
      expect(mockRepository.create).not.toHaveBeenCalled();
    });

    it('should create new state when not found', async () => {
      mockRepository.findByPhoneNumber.mockResolvedValue(null);
      
      const newState = new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'inquiry',
        step: 'initial',
        collectedData: {},
      });

      mockRepository.create.mockResolvedValue(newState);

      const result = await manager.getOrCreateState('1234567890', 'inquiry', 'customer-1');

      expect(result.currentFlow).toBe('inquiry');
      expect(result.step).toBe('initial');
      expect(mockRepository.create).toHaveBeenCalledWith({
        phoneNumber: '1234567890',
        currentFlow: 'inquiry',
        step: 'initial',
        collectedData: {},
        customerId: 'customer-1',
      });
    });
  });

  describe('resetState', () => {
    it('should reset conversation state to initial inquiry flow', async () => {
      mockRepository.update.mockResolvedValue(new ConversationStateModel({
        phoneNumber: '1234567890',
        currentFlow: 'inquiry',
        step: 'initial',
        collectedData: {},
      }));

      await manager.resetState('1234567890');

      expect(mockRepository.update).toHaveBeenCalledWith('1234567890', {
        currentFlow: 'inquiry',
        step: 'initial',
        collectedData: {},
        appointmentId: undefined,
      });
    });
  });

  describe('getStatistics', () => {
    it('should return conversation state statistics', async () => {
      const mockStats = {
        total: 10,
        byFlow: { booking: 5, inquiry: 3, cancellation: 2 },
        byStep: { initial: 4, service: 3, datetime: 2, confirmation: 1 },
        expired: 2,
      };

      mockRepository.getStatistics.mockResolvedValue(mockStats);

      const result = await manager.getStatistics();

      expect(result).toEqual(mockStats);
    });
  });

  describe('startPeriodicCleanup', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should start periodic cleanup', () => {
      const interval = manager.startPeriodicCleanup(60);

      expect(interval).toBeDefined();
      expect(typeof interval).toBe('object');

      clearInterval(interval);
    });
  });
});