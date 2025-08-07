import { Intent, Entity, ConversationContext } from '../types/NLP';

export interface INLPService {
  extractIntent(_message: string, _context: ConversationContext): Promise<Intent>;
  extractEntities(_message: string): Promise<Entity[]>;
  generateResponse(_intent: Intent, _entities: Entity[], _context: ConversationContext): Promise<string>;
}

export class NLPService implements INLPService {
  async extractIntent(_message: string, _context: ConversationContext): Promise<Intent> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async extractEntities(_message: string): Promise<Entity[]> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }

  async generateResponse(_intent: Intent, _entities: Entity[], _context: ConversationContext): Promise<string> {
    // Implementation will be added in later tasks
    throw new Error('Method not implemented.');
  }
}