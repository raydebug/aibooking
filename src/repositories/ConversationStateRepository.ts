import { PrismaClient } from '@prisma/client';
import { ConversationStateModel, CreateConversationStateRequest, UpdateConversationStateRequest, ConversationFlowMapping, PrismaToModelFlowMapping } from '../models/ConversationState';
import { DatabaseConnection } from '../utils/Database';
import { Logger } from '../utils/Logger';

export interface IConversationStateRepository {
  findByPhoneNumber(phoneNumber: string): Promise<ConversationStateModel | null>;
  create(request: CreateConversationStateRequest): Promise<ConversationStateModel>;
  update(phoneNumber: string, updates: UpdateConversationStateRequest): Promise<ConversationStateModel>;
  delete(phoneNumber: string): Promise<void>;
  findExpired(timeoutMinutes?: number): Promise<ConversationStateModel[]>;
  deleteExpired(timeoutMinutes?: number): Promise<number>;
  getStatistics(): Promise<{
    total: number;
    byFlow: Record<string, number>;
    byStep: Record<string, number>;
    expired: number;
  }>;
}

export class ConversationStateRepository implements IConversationStateRepository {
  private readonly prisma: PrismaClient;
  private readonly logger: Logger;

  constructor() {
    this.prisma = DatabaseConnection.getInstance();
    this.logger = new Logger();
  }

  /**
   * Find conversation state by phone number
   */
  async findByPhoneNumber(phoneNumber: string): Promise<ConversationStateModel | null> {
    try {
      const conversationState = await this.prisma.conversationState.findUnique({
        where: { phoneNumber },
      });

      if (!conversationState) {
        return null;
      }

      return new ConversationStateModel({
        id: conversationState.id,
        phoneNumber: conversationState.phoneNumber,
        customerId: conversationState.customerId || undefined,
        currentFlow: PrismaToModelFlowMapping[conversationState.currentFlow],
        step: conversationState.step,
        collectedData: conversationState.collectedData as Record<string, any>,
        lastActivity: conversationState.lastActivity,
        appointmentId: conversationState.appointmentId || undefined,
        createdAt: conversationState.createdAt,
        updatedAt: conversationState.updatedAt,
      });
    } catch (error) {
      this.logger.error('Error finding conversation state by phone number', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Create a new conversation state
   */
  async create(request: CreateConversationStateRequest): Promise<ConversationStateModel> {
    try {
      const conversationState = await this.prisma.conversationState.create({
        data: {
          phoneNumber: request.phoneNumber,
          customerId: request.customerId || null,
          currentFlow: ConversationFlowMapping[request.currentFlow],
          step: request.step || 'initial',
          collectedData: request.collectedData || {},
          appointmentId: request.appointmentId || null,
        },
      });

      this.logger.info('Conversation state created', {
        id: conversationState.id,
        phoneNumber: conversationState.phoneNumber,
        currentFlow: conversationState.currentFlow,
      });

      return new ConversationStateModel({
        id: conversationState.id,
        phoneNumber: conversationState.phoneNumber,
        customerId: conversationState.customerId || undefined,
        currentFlow: PrismaToModelFlowMapping[conversationState.currentFlow],
        step: conversationState.step,
        collectedData: conversationState.collectedData as Record<string, any>,
        lastActivity: conversationState.lastActivity,
        appointmentId: conversationState.appointmentId || undefined,
        createdAt: conversationState.createdAt,
        updatedAt: conversationState.updatedAt,
      });
    } catch (error) {
      this.logger.error('Error creating conversation state', error as Error, { phoneNumber: request.phoneNumber });
      throw error;
    }
  }

  /**
   * Update conversation state
   */
  async update(phoneNumber: string, updates: UpdateConversationStateRequest): Promise<ConversationStateModel> {
    try {
      const updateData: any = {
        updatedAt: new Date(),
        lastActivity: new Date(),
      };

      if (updates.currentFlow !== undefined) updateData.currentFlow = ConversationFlowMapping[updates.currentFlow];
      if (updates.step !== undefined) updateData.step = updates.step;
      if (updates.collectedData !== undefined) updateData.collectedData = updates.collectedData;
      if (updates.appointmentId !== undefined) updateData.appointmentId = updates.appointmentId;

      const conversationState = await this.prisma.conversationState.update({
        where: { phoneNumber },
        data: updateData,
      });

      this.logger.info('Conversation state updated', {
        id: conversationState.id,
        phoneNumber: conversationState.phoneNumber,
        currentFlow: conversationState.currentFlow,
        step: conversationState.step,
      });

      return new ConversationStateModel({
        id: conversationState.id,
        phoneNumber: conversationState.phoneNumber,
        customerId: conversationState.customerId || undefined,
        currentFlow: PrismaToModelFlowMapping[conversationState.currentFlow],
        step: conversationState.step,
        collectedData: conversationState.collectedData as Record<string, any>,
        lastActivity: conversationState.lastActivity,
        appointmentId: conversationState.appointmentId || undefined,
        createdAt: conversationState.createdAt,
        updatedAt: conversationState.updatedAt,
      });
    } catch (error) {
      this.logger.error('Error updating conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Delete conversation state
   */
  async delete(phoneNumber: string): Promise<void> {
    try {
      await this.prisma.conversationState.delete({
        where: { phoneNumber },
      });

      this.logger.info('Conversation state deleted', { phoneNumber });
    } catch (error) {
      this.logger.error('Error deleting conversation state', error as Error, { phoneNumber });
      throw error;
    }
  }

  /**
   * Find expired conversation states
   */
  async findExpired(timeoutMinutes: number = 30): Promise<ConversationStateModel[]> {
    try {
      const cutoffTime = new Date(Date.now() - timeoutMinutes * 60 * 1000);

      const expiredStates = await this.prisma.conversationState.findMany({
        where: {
          lastActivity: {
            lt: cutoffTime,
          },
          currentFlow: {
            not: 'INQUIRY', // Don't expire inquiry flows
          },
        },
      });

      return expiredStates.map(state => new ConversationStateModel({
        id: state.id,
        phoneNumber: state.phoneNumber,
        customerId: state.customerId || undefined,
        currentFlow: PrismaToModelFlowMapping[state.currentFlow],
        step: state.step,
        collectedData: state.collectedData as Record<string, any>,
        lastActivity: state.lastActivity,
        appointmentId: state.appointmentId || undefined,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
      }));
    } catch (error) {
      this.logger.error('Error finding expired conversation states', error as Error, { timeoutMinutes });
      throw error;
    }
  }

  /**
   * Delete expired conversation states
   */
  async deleteExpired(timeoutMinutes: number = 30): Promise<number> {
    try {
      const cutoffTime = new Date(Date.now() - timeoutMinutes * 60 * 1000);

      const result = await this.prisma.conversationState.deleteMany({
        where: {
          lastActivity: {
            lt: cutoffTime,
          },
          currentFlow: {
            not: 'INQUIRY', // Don't expire inquiry flows
          },
        },
      });

      this.logger.info('Expired conversation states deleted', { 
        count: result.count, 
        timeoutMinutes 
      });

      return result.count;
    } catch (error) {
      this.logger.error('Error deleting expired conversation states', error as Error, { timeoutMinutes });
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
      const [total, byFlow, byStep, expired] = await Promise.all([
        this.prisma.conversationState.count(),
        this.prisma.conversationState.groupBy({
          by: ['currentFlow'],
          _count: true,
        }),
        this.prisma.conversationState.groupBy({
          by: ['step'],
          _count: true,
        }),
        this.prisma.conversationState.count({
          where: {
            lastActivity: {
              lt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
            },
          },
        }),
      ]);

      const flowStats = byFlow.reduce((acc, item) => {
        // Convert Prisma enum back to model enum for statistics
        const modelFlow = PrismaToModelFlowMapping[item.currentFlow];
        acc[modelFlow] = item._count;
        return acc;
      }, {} as Record<string, number>);

      const stepStats = byStep.reduce((acc, item) => {
        acc[item.step] = item._count;
        return acc;
      }, {} as Record<string, number>);

      return {
        total,
        byFlow: flowStats,
        byStep: stepStats,
        expired,
      };
    } catch (error) {
      this.logger.error('Error getting conversation state statistics', error as Error);
      throw error;
    }
  }
}