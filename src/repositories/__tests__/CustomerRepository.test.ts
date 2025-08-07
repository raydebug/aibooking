import { CustomerRepository } from '../CustomerRepository';
import { CustomerModel } from '../../models/Customer';

// Mock Prisma Client
const mockPrisma = {
  customer: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findMany: jest.fn(),
  },
};

describe('CustomerRepository', () => {
  let repository: CustomerRepository;

  beforeEach(() => {
    repository = new CustomerRepository(mockPrisma as any);
    jest.clearAllMocks();
  });

  describe('findById', () => {
    it('should return customer when found', async () => {
      const mockCustomer = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
        createdAt: new Date(),
        lastContact: new Date(),
      };

      mockPrisma.customer.findUnique.mockResolvedValue(mockCustomer);

      const result = await repository.findById('cust-123');

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result?.id).toBe('cust-123');
      expect(mockPrisma.customer.findUnique).toHaveBeenCalledWith({
        where: { id: 'cust-123' },
      });
    });

    it('should return null when customer not found', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue(null);

      const result = await repository.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('findByPhoneNumber', () => {
    it('should return customer when found by phone number', async () => {
      const mockCustomer = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
        createdAt: new Date(),
        lastContact: new Date(),
      };

      mockPrisma.customer.findUnique.mockResolvedValue(mockCustomer);

      const result = await repository.findByPhoneNumber('+1234567890');

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result?.phoneNumber).toBe('+1234567890');
      expect(mockPrisma.customer.findUnique).toHaveBeenCalledWith({
        where: { phoneNumber: '+1234567890' },
      });
    });
  });

  describe('create', () => {
    it('should create and return new customer', async () => {
      const createRequest = {
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
      };

      const mockCreated = {
        id: 'cust-123',
        ...createRequest,
        createdAt: new Date(),
        lastContact: new Date(),
      };

      mockPrisma.customer.create.mockResolvedValue(mockCreated);

      const result = await repository.create(createRequest);

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result.phoneNumber).toBe(createRequest.phoneNumber);
      expect(mockPrisma.customer.create).toHaveBeenCalledWith({
        data: {
          phoneNumber: createRequest.phoneNumber,
          name: createRequest.name,
          email: createRequest.email,
          preferredLanguage: createRequest.preferredLanguage,
        },
      });
    });

    it('should throw error for invalid customer data', async () => {
      const invalidRequest = {
        phoneNumber: 'invalid-phone',
        preferredLanguage: 'en',
      };

      await expect(repository.create(invalidRequest)).rejects.toThrow('Invalid customer data');
    });
  });

  describe('update', () => {
    it('should update and return customer', async () => {
      const existingCustomer = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
        createdAt: new Date(),
        lastContact: new Date(),
      };

      const updateRequest = {
        name: 'Jane Doe',
        email: 'jane@example.com',
      };

      const updatedCustomer = {
        ...existingCustomer,
        ...updateRequest,
      };

      mockPrisma.customer.findUnique.mockResolvedValue(existingCustomer);
      mockPrisma.customer.update.mockResolvedValue(updatedCustomer);

      const result = await repository.update('cust-123', updateRequest);

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result.name).toBe(updateRequest.name);
      expect(result.email).toBe(updateRequest.email);
    });

    it('should throw error when customer not found', async () => {
      mockPrisma.customer.findUnique.mockResolvedValue(null);

      await expect(repository.update('nonexistent', { name: 'Test' }))
        .rejects.toThrow('Customer with ID nonexistent not found');
    });
  });

  describe('findOrCreate', () => {
    it('should return existing customer when found', async () => {
      const existingCustomer = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
        createdAt: new Date(),
        lastContact: new Date(),
      };

      mockPrisma.customer.findUnique.mockResolvedValue(existingCustomer);
      mockPrisma.customer.update.mockResolvedValue(existingCustomer);

      const result = await repository.findOrCreate('+1234567890', 'John Doe');

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result.phoneNumber).toBe('+1234567890');
      expect(mockPrisma.customer.update).toHaveBeenCalledWith({
        where: { phoneNumber: '+1234567890' },
        data: { lastContact: expect.any(Date) },
      });
    });

    it('should create new customer when not found', async () => {
      const newCustomer = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: null,
        preferredLanguage: 'en',
        createdAt: new Date(),
        lastContact: new Date(),
      };

      mockPrisma.customer.findUnique.mockResolvedValue(null);
      mockPrisma.customer.create.mockResolvedValue(newCustomer);

      const result = await repository.findOrCreate('+1234567890', 'John Doe');

      expect(result).toBeInstanceOf(CustomerModel);
      expect(result.phoneNumber).toBe('+1234567890');
      expect(mockPrisma.customer.create).toHaveBeenCalled();
    });
  });
});