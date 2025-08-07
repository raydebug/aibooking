import { CustomerModel, CreateCustomerRequest, UpdateCustomerRequest } from '../Customer';

describe('CustomerModel', () => {
  describe('constructor', () => {
    it('should create a customer with default values', () => {
      const customer = new CustomerModel({});
      
      expect(customer.id).toBe('');
      expect(customer.phoneNumber).toBe('');
      expect(customer.preferredLanguage).toBe('en');
      expect(customer.createdAt).toBeInstanceOf(Date);
      expect(customer.lastContact).toBeInstanceOf(Date);
    });

    it('should create a customer with provided values', () => {
      const data = {
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'es',
      };

      const customer = new CustomerModel(data);

      expect(customer.id).toBe(data.id);
      expect(customer.phoneNumber).toBe(data.phoneNumber);
      expect(customer.name).toBe(data.name);
      expect(customer.email).toBe(data.email);
      expect(customer.preferredLanguage).toBe(data.preferredLanguage);
    });
  });

  describe('validate', () => {
    it('should return true for valid customer', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        preferredLanguage: 'en',
      });

      expect(customer.validate()).toBe(true);
    });

    it('should return false for customer without phone number', () => {
      const customer = new CustomerModel({
        preferredLanguage: 'en',
      });

      expect(customer.validate()).toBe(false);
    });

    it('should return false for customer with invalid phone number', () => {
      const customer = new CustomerModel({
        phoneNumber: 'invalid-phone',
        preferredLanguage: 'en',
      });

      expect(customer.validate()).toBe(false);
    });

    it('should return false for customer with invalid email', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        email: 'invalid-email',
        preferredLanguage: 'en',
      });

      expect(customer.validate()).toBe(false);
    });
  });

  describe('getValidationErrors', () => {
    it('should return empty array for valid customer', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        preferredLanguage: 'en',
      });

      expect(customer.getValidationErrors()).toEqual([]);
    });

    it('should return errors for invalid customer', () => {
      const customer = new CustomerModel({
        phoneNumber: 'invalid',
        email: 'invalid-email',
        preferredLanguage: 'invalid-lang',
        name: 'A',
      });

      const errors = customer.getValidationErrors();
      expect(errors).toContain('Phone number format is invalid');
      expect(errors).toContain('Email format is invalid');
      expect(errors).toContain('Invalid language code');
      expect(errors).toContain('Name must be between 2 and 100 characters');
    });
  });

  describe('updateLastContact', () => {
    it('should update last contact time', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        lastContact: new Date('2023-01-01'),
      });

      const originalTime = customer.lastContact;
      customer.updateLastContact();

      expect(customer.lastContact).not.toEqual(originalTime);
      expect(customer.lastContact.getTime()).toBeGreaterThan(originalTime.getTime());
    });
  });

  describe('fromCreateRequest', () => {
    it('should create customer from create request', () => {
      const request: CreateCustomerRequest = {
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'es',
      };

      const customer = CustomerModel.fromCreateRequest(request);

      expect(customer.phoneNumber).toBe(request.phoneNumber);
      expect(customer.name).toBe(request.name);
      expect(customer.email).toBe(request.email);
      expect(customer.preferredLanguage).toBe(request.preferredLanguage);
    });

    it('should use default language when not provided', () => {
      const request: CreateCustomerRequest = {
        phoneNumber: '+1234567890',
      };

      const customer = CustomerModel.fromCreateRequest(request);

      expect(customer.preferredLanguage).toBe('en');
    });
  });

  describe('applyUpdate', () => {
    it('should apply updates to customer', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
      });

      const update: UpdateCustomerRequest = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        preferredLanguage: 'es',
      };

      customer.applyUpdate(update);

      expect(customer.name).toBe(update.name);
      expect(customer.email).toBe(update.email);
      expect(customer.preferredLanguage).toBe(update.preferredLanguage);
    });

    it('should only update provided fields', () => {
      const customer = new CustomerModel({
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
      });

      const update: UpdateCustomerRequest = {
        name: 'Jane Doe',
      };

      customer.applyUpdate(update);

      expect(customer.name).toBe(update.name);
      expect(customer.email).toBe('john@example.com'); // unchanged
      expect(customer.preferredLanguage).toBe('en'); // unchanged
    });
  });

  describe('toJSON', () => {
    it('should return JSON representation', () => {
      const customer = new CustomerModel({
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
      });

      const json = customer.toJSON();

      expect(json).toEqual({
        id: 'cust-123',
        phoneNumber: '+1234567890',
        name: 'John Doe',
        email: 'john@example.com',
        preferredLanguage: 'en',
        createdAt: customer.createdAt.toISOString(),
        lastContact: customer.lastContact.toISOString(),
      });
    });
  });
});