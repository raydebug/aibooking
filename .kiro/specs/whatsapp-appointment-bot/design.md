# Design Document

## Overview

The WhatsApp AI Appointment Bot is a conversational AI system that integrates with WhatsApp Business API to handle appointment bookings through natural language interactions. The system uses a microservices architecture with separate components for message handling, natural language processing, appointment management, calendar integration, and notification services.

## Architecture

The system follows a microservices architecture with the following high-level components:

```mermaid
graph TB
    WA[WhatsApp Business API] --> WH[Webhook Handler]
    WH --> MR[Message Router]
    MR --> NLP[NLP Service]
    MR --> CS[Conversation State Manager]
    NLP --> IM[Intent Manager]
    IM --> AS[Appointment Service]
    AS --> DB[(Database)]
    AS --> CS
    AS --> CI[Calendar Integration]
    AS --> NS[Notification Service]
    NS --> WA
    CI --> EC[External Calendar APIs]
```

### Core Services

1. **Webhook Handler**: Receives and validates incoming WhatsApp messages
2. **Message Router**: Routes messages to appropriate handlers based on conversation state
3. **NLP Service**: Processes natural language to extract intents and entities
4. **Intent Manager**: Manages conversation flows and business logic
5. **Appointment Service**: Handles CRUD operations for appointments
6. **Calendar Integration**: Syncs with external calendar systems
7. **Notification Service**: Manages reminders and confirmations
8. **Conversation State Manager**: Maintains conversation context and state

## Components and Interfaces

### WhatsApp Integration Layer

**WebhookController**
```typescript
interface WebhookController {
  handleIncomingMessage(payload: WhatsAppWebhookPayload): Promise<void>
  verifyWebhook(token: string): boolean
  sendMessage(phoneNumber: string, message: WhatsAppMessage): Promise<void>
}
```

**WhatsAppMessage Types**
```typescript
interface WhatsAppMessage {
  type: 'text' | 'interactive' | 'template'
  content: string | InteractiveMessage | TemplateMessage
}

interface InteractiveMessage {
  type: 'button' | 'list'
  header?: string
  body: string
  footer?: string
  action: ButtonAction | ListAction
}
```

### Natural Language Processing

**NLPService**
```typescript
interface NLPService {
  extractIntent(message: string, context: ConversationContext): Promise<Intent>
  extractEntities(message: string): Promise<Entity[]>
  generateResponse(intent: Intent, entities: Entity[], context: ConversationContext): Promise<string>
}

interface Intent {
  name: string
  confidence: number
  parameters: Record<string, any>
}

interface Entity {
  type: 'datetime' | 'service' | 'person_name' | 'phone_number'
  value: string
  confidence: number
}
```

### Appointment Management

**AppointmentService**
```typescript
interface AppointmentService {
  checkAvailability(serviceId: string, date: Date, duration: number): Promise<TimeSlot[]>
  createAppointment(appointment: CreateAppointmentRequest): Promise<Appointment>
  updateAppointment(id: string, updates: UpdateAppointmentRequest): Promise<Appointment>
  cancelAppointment(id: string, reason?: string): Promise<void>
  getAppointmentsByPhone(phoneNumber: string): Promise<Appointment[]>
}

interface Appointment {
  id: string
  customerId: string
  serviceId: string
  startTime: Date
  endTime: Date
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed'
  notes?: string
  remindersSent: ReminderType[]
}
```

### Conversation Management

**ConversationStateManager**
```typescript
interface ConversationStateManager {
  getState(phoneNumber: string): Promise<ConversationState>
  updateState(phoneNumber: string, state: Partial<ConversationState>): Promise<void>
  clearState(phoneNumber: string): Promise<void>
}

interface ConversationState {
  currentFlow: 'booking' | 'rescheduling' | 'cancellation' | 'inquiry'
  step: string
  collectedData: Record<string, any>
  lastActivity: Date
  appointmentId?: string
}
```

## Data Models

### Core Entities

**Customer**
```typescript
interface Customer {
  id: string
  phoneNumber: string
  name?: string
  email?: string
  preferredLanguage: string
  createdAt: Date
  lastContact: Date
}
```

**Service**
```typescript
interface Service {
  id: string
  name: string
  description: string
  duration: number // in minutes
  price?: number
  isActive: boolean
  bufferTime: number // minutes between appointments
}
```

**BusinessHours**
```typescript
interface BusinessHours {
  dayOfWeek: number // 0-6 (Sunday-Saturday)
  openTime: string // HH:mm format
  closeTime: string // HH:mm format
  isOpen: boolean
}
```

**TimeSlot**
```typescript
interface TimeSlot {
  startTime: Date
  endTime: Date
  isAvailable: boolean
  serviceId?: string
}
```

### Database Schema

The system uses a relational database with the following main tables:

- `customers`: Customer information and contact details
- `services`: Available services and their configurations
- `appointments`: Appointment records with status tracking
- `business_hours`: Operating hours configuration
- `conversation_states`: Active conversation contexts
- `message_logs`: Audit trail of all interactions
- `calendar_integrations`: External calendar sync configurations

## Error Handling

### Error Categories

1. **WhatsApp API Errors**: Rate limiting, invalid tokens, message delivery failures
2. **NLP Processing Errors**: Intent recognition failures, entity extraction errors
3. **Appointment Conflicts**: Double booking attempts, invalid time slots
4. **Calendar Integration Errors**: Sync failures, authentication issues
5. **Database Errors**: Connection failures, constraint violations

### Error Response Strategy

```typescript
interface ErrorHandler {
  handleWhatsAppError(error: WhatsAppError, context: MessageContext): Promise<void>
  handleAppointmentConflict(conflict: AppointmentConflict): Promise<AlternativeOptions>
  handleNLPFailure(message: string, context: ConversationContext): Promise<FallbackResponse>
}
```

**Fallback Mechanisms**:
- When NLP fails, provide menu-based options
- When calendar integration fails, maintain local booking records
- When WhatsApp delivery fails, retry with exponential backoff
- When appointment conflicts occur, suggest alternative times

## Testing Strategy

### Unit Testing
- Test individual service methods with mocked dependencies
- Validate NLP intent recognition with test datasets
- Test appointment scheduling logic with various scenarios
- Verify error handling for each component

### Integration Testing
- Test WhatsApp webhook integration with mock payloads
- Validate end-to-end conversation flows
- Test calendar synchronization with test calendar accounts
- Verify database operations and data consistency

### End-to-End Testing
- Simulate complete booking conversations via WhatsApp
- Test reminder delivery and customer responses
- Validate appointment lifecycle from booking to completion
- Test error scenarios and recovery mechanisms

### Performance Testing
- Load testing for concurrent WhatsApp conversations
- Response time testing for NLP processing
- Database performance under high appointment volume
- WhatsApp API rate limit handling

### Test Data Management
- Create test customer profiles and phone numbers
- Set up test business hours and service configurations
- Mock external calendar APIs for consistent testing
- Maintain test conversation scenarios for regression testing

## Security Considerations

- Validate all WhatsApp webhook signatures
- Encrypt sensitive customer data at rest
- Implement rate limiting for API endpoints
- Secure calendar integration credentials
- Log security events and suspicious activities
- Implement data retention policies for conversation logs