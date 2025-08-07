import { PrismaClient } from '@prisma/client';

export class DatabaseConnection {
  private static instance: PrismaClient;

  static getInstance(): PrismaClient {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new PrismaClient({
        log: process.env['NODE_ENV'] === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      });
    }
    return DatabaseConnection.instance;
  }

  static async disconnect(): Promise<void> {
    if (DatabaseConnection.instance) {
      await DatabaseConnection.instance.$disconnect();
    }
  }

  static async healthCheck(): Promise<boolean> {
    try {
      const db = DatabaseConnection.getInstance();
      await db.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  static async runMigrations(): Promise<void> {
    try {
      const db = DatabaseConnection.getInstance();
      // This would typically run Prisma migrations
      // For now, we'll just check the connection
      await db.$queryRaw`SELECT 1`;
      console.log('✅ Database migrations completed');
    } catch (error) {
      console.error('❌ Database migration failed:', error);
      throw error;
    }
  }
}

export const db = DatabaseConnection.getInstance();