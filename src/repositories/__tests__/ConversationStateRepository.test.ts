import { ConversationStateRepository } from '../ConversationStateRepository';
import { ConversationStateModel, CreateConversationStateRequest, UpdateConversationStateRequest } from '../../models/ConversationState';
import { DatabaseConnection } from '../../utils/Database';

// Mock the DatabaseConnection
jest.mock('../../utils/Database');

describe('ConversationStateRepository', () => {
  let repository: ConversationStateRepository;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      conversationState: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
    };

    (DatabaseConnection.getInstance as jest.Mock).mockReturnValue(mockPrisma);
    repository = new ConversationStateRepository();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByPhoneNumber', () => {
    it('should find conversation state by phone number', async () => {
      const mockData = {
        id: 'state-1',
        phoneNumber: '1234567890',
        customerId: 'customer-1',
        currentFlow: 'BOOKING', // Prisma enum value
        step: 'service',
        collectedData: { service: 'consultation' },
        lastActivity: new Date('2023-01-01T10:00:00Z'),
        appointmentId: 'appointment-1',
        createdAt: new Date('2023-01-01T09:00:00Z'),
        updatedAt: new Date('2023-01-01T10:00:00Z'),
      };

      mockPrisma.conversationState.findUnique.mockResolvedValue(mockData);

      const result = await repository.findByPhoneNumber('1234567890');

      expect(result).toBeInstanceOf(ConversationStateModel);
      expect(result?.phoneNumber).toBe('1234567890');
      expect(result?.currentFlow).toBe('booking'); // Model enum value
      expect(result?.step).toBe('service');
      expect(result?.collectedData).toEqual({ service: 'consultation' });
      expect(mockPrisma.conversationState.findUnique).toHaveBeenCalledWith({
        where: { phoneNumber: '1234567890' },
      });
    });

    it('should return null when conversation state not found', async () => {
      mockPrisma.conversationState.findUnique.mockResolvedValue(null);

      const result = await repository.findByPhoneNumber('1234567890');

      expect(result).toBeNull();
    });

    it('should handle database errors', async () => {
      const error = new Error('Database connection failed');
      mockPrisma.conversationState.findUnique.mockRejectedValue(error);

      await expect(repository.findByPhoneNumber('1234567890')).rejects.toThrow('Database connection failed');
    });
  });

  describe('create', () => {
    it('should create a new conversation state', async () => {
      const request: CreateConversationStateRequest = {
        phoneNumber: '1234567890',
        customerId: 'customer-1',
        currentFlow: 'booking',
        step: 'initial',
        collectedData: {},
      };

      const mockCreated = {
        id: 'state-1',
        phoneNumber: '1234567890',
        customerId: 'customer-1',
        currentFlow: 'BOOKING', // Prisma enum value
        step: 'initial',
        collectedData: {},
        lastActivity: new Date('2023-01-01T10:00:00Z'),
        appointmentId: null,
        createdAt: new Date('2023-01-01T10:00:00Z'),
        updatedAt: new Date('2023-01-01T10:00:00Z'),
      };

      mockPrisma.conversationState.create.mockResolvedValue(mockCreated);

      const result = await repository.create(request);

      expect(result).toBeInstanceOf(ConversationStateModel);
      expect(result.phoneNumber).toBe('1234567890');
      expect(result.currentFlow).toBe('booking'); // Model enum value
      expect(mockPrisma.conversationState.create).toHaveBeenCalledWith({
        data: {
          phoneNumber: '1234567890',
          customerId: 'customer-1',
          currentFlow: 'BOOKING', // Prisma enum value
          step: 'initial',
          collectedData: {},
          appointmentId: null,
        },
      });
    });

    it('should create conversation state with default values', async () => {
      const request: CreateConversationStateRequest = {
        phoneNumber: '1234567890',
        currentFlow: 'inquiry',
      };

      const mockCreated = {
        id: 'state-1',
        phoneNumber: '1234567890',
        customerId: null,
        currentFlow: 'INQUIRY', // Prisma enum value
        step: 'initial',
        collectedData: {},
        lastActivity: new Date('2023-01-01T10:00:00Z'),
        appointmentId: null,
        createdAt: new Date('2023-01-01T10:00:00Z'),
        updatedAt: new Date('2023-01-01T10:00:00Z'),
      };

      mockPrisma.conversationState.create.mockResolvedValue(mockCreated);

      const result = await repository.create(request);

      expect(result.step).toBe('initial');
      expect(result.collectedData).toEqual({});
      expect(mockPrisma.conversationState.create).toHaveBeenCalledWith({
        data: {
          phoneNumber: '1234567890',
          customerId: null,
          currentFlow: 'INQUIRY', // Prisma enum value
          step: 'initial',
          collectedData: {},
          appointmentId: null,
        },
      });
    });
  });

  describe('update', () => {
    it('should update conversation state', async () => {
      const updates: UpdateConversationStateRequest = {
        currentFlow: 'booking',
        step: 'datetime',
        collectedData: { service: 'consultation', date: '2023-01-02' },
      };

      const mockUpdated = {
        id: 'state-1',
        phoneNumber: '1234567890',
        customerId: 'customer-1',
        currentFlow: 'BOOKING', // Prisma enum value
        step: 'datetime',
        collectedData: { service: 'consultation', date: '2023-01-02' },
        lastActivity: new Date('2023-01-01T11:00:00Z'),
        appointmentId: null,
        createdAt: new Date('2023-01-01T10:00:00Z'),
        updatedAt: new Date('2023-01-01T11:00:00Z'),
      };

      mockPrisma.conversationState.update.mockResolvedValue(mockUpdated);

      const result = await repository.update('1234567890', updates);

      expect(result).toBeInstanceOf(ConversationStateModel);
      expect(result.step).toBe('datetime');
      expect(result.collectedData).toEqual({ service: 'consultation', date: '2023-01-02' });
      expect(mockPrisma.conversationState.update).toHaveBeenCalledWith({
        where: { phoneNumber: '1234567890' },
        data: expect.objectContaining({
          currentFlow: 'BOOKING', // Prisma enum value
          step: 'datetime',
          collectedData: { service: 'consultation', date: '2023-01-02' },
          updatedAt: expect.any(Date),
          lastActivity: expect.any(Date),
        }),
      });
    });

    it('should update only provided fields', async () => {
      const updates: UpdateConversationStateRequest = {
        step: 'confirmation',
      };

      const mockUpdated = {
        id: 'state-1',
        phoneNumber: '1234567890',
        customerId: 'customer-1',
        currentFlow: 'BOOKING', // Prisma enum value
        step: 'confirmation',
        collectedData: { service: 'consultation' },
        lastActivity: new Date('2023-01-01T11:00:00Z'),
        appointmentId: null,
        createdAt: new Date('2023-01-01T10:00:00Z'),
        updatedAt: new Date('2023-01-01T11:00:00Z'),
      };

      mockPrisma.conversationState.update.mockResolvedValue(mockUpdated);

      await repository.update('1234567890', updates);

      expect(mockPrisma.conversationState.update).toHaveBeenCalledWith({
        where: { phoneNumber: '1234567890' },
        data: expect.objectContaining({
          step: 'confirmation',
          updatedAt: expect.any(Date),
          lastActivity: expect.any(Date),
        }),
      });
    });
  });

  describe('delete', () => {
    it('should delete conversation state', async () => {
      mockPrisma.conversationState.delete.mockResolvedValue({});

      await repository.delete('1234567890');

      expect(mockPrisma.conversationState.delete).toHaveBeenCalledWith({
        where: { phoneNumber: '1234567890' },
      });
    });

    it('should handle deletion errors', async () => {
      const error = new Error('Record not found');
      mockPrisma.conversationState.delete.mockRejectedValue(error);

      await expect(repository.delete('1234567890')).rejects.toThrow('Record not found');
    });
  });

  describe('findExpired', () => {
    it('should find expired conversation states', async () => {
      const mockExpiredStates = [
        {
          id: 'state-1',
          phoneNumber: '1234567890',
          customerId: 'customer-1',
          currentFlow: 'BOOKING', // Prisma enum value
          step: 'service',
          collectedData: {},
          lastActivity: new Date('2023-01-01T09:00:00Z'),
          appointmentId: null,
          createdAt: new Date('2023-01-01T09:00:00Z'),
          updatedAt: new Date('2023-01-01T09:00:00Z'),
        },
      ];

      mockPrisma.conversationState.findMany.mockResolvedValue(mockExpiredStates);

      const result = await repository.findExpired(30);

      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(ConversationStateModel);
      expect(result[0]?.phoneNumber).toBe('1234567890');
      expect(mockPrisma.conversationState.findMany).toHaveBeenCalledWith({
        where: {
          lastActivity: {
            lt: expect.any(Date),
          },
          currentFlow: {
            not: 'INQUIRY', // Prisma enum value
          },
        },
      });
    });

    it('should use default timeout when not provided', async () => {
      mockPrisma.conversationState.findMany.mockResolvedValue([]);

      await repository.findExpired();

      expect(mockPrisma.conversationState.findMany).toHaveBeenCalledWith({
        where: {
          lastActivity: {
            lt: expect.any(Date),
          },
          currentFlow: {
            not: 'INQUIRY', // Prisma enum value
          },
        },
      });
    });
  });

  describe('deleteExpired', () => {
    it('should delete expired conversation states', async () => {
      mockPrisma.conversationState.deleteMany.mockResolvedValue({ count: 3 });

      const result = await repository.deleteExpired(30);

      expect(result).toBe(3);
      expect(mockPrisma.conversationState.deleteMany).toHaveBeenCalledWith({
        where: {
          lastActivity: {
            lt: expect.any(Date),
          },
          currentFlow: {
            not: 'INQUIRY', // Prisma enum value
          },
        },
      });
    });

    it('should return 0 when no expired states found', async () => {
      mockPrisma.conversationState.deleteMany.mockResolvedValue({ count: 0 });

      const result = await repository.deleteExpired(30);

      expect(result).toBe(0);
    });
  });

  describe('getStatistics', () => {
    it('should return conversation state statistics', async () => {
      mockPrisma.conversationState.count.mockResolvedValueOnce(10).mockResolvedValueOnce(2);
      mockPrisma.conversationState.groupBy
        .mockResolvedValueOnce([
          { currentFlow: 'BOOKING', _count: 5 }, // Prisma enum values
          { currentFlow: 'INQUIRY', _count: 3 },
          { currentFlow: 'CANCELLATION', _count: 2 },
        ])
        .mockResolvedValueOnce([
          { step: 'initial', _count: 4 },
          { step: 'service', _count: 3 },
          { step: 'datetime', _count: 2 },
          { step: 'confirmation', _count: 1 },
        ]);

      const result = await repository.getStatistics();

      expect(result).toEqual({
        total: 10,
        byFlow: {
          booking: 5, // Model enum values
          inquiry: 3,
          cancellation: 2,
        },
        byStep: {
          initial: 4,
          service: 3,
          datetime: 2,
          confirmation: 1,
        },
        expired: 2,
      });
    });

    it('should handle empty statistics', async () => {
      mockPrisma.conversationState.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
      mockPrisma.conversationState.groupBy.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      const result = await repository.getStatistics();

      expect(result).toEqual({
        total: 0,
        byFlow: {},
        byStep: {},
        expired: 0,
      });
    });
  });
});