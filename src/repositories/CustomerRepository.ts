import { PrismaClient } from '@prisma/client';
import { CustomerModel, CreateCustomerRequest, UpdateCustomerRequest } from '../models/Customer';
import { db } from '../utils/Database';

export interface ICustomerRepository {
  findById(id: string): Promise<CustomerModel | null>;
  findByPhoneNumber(phoneNumber: string): Promise<CustomerModel | null>;
  create(customer: CreateCustomerRequest): Promise<CustomerModel>;
  update(id: string, updates: UpdateCustomerRequest): Promise<CustomerModel>;
  delete(id: string): Promise<void>;
  findAll(limit?: number, offset?: number): Promise<CustomerModel[]>;
}

export class CustomerRepository implements ICustomerRepository {
  constructor(private prisma: PrismaClient = db) {}

  async findById(id: string): Promise<CustomerModel | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
    });

    return customer ? new CustomerModel({
      ...customer,
      name: customer.name || undefined,
      email: customer.email || undefined,
    }) : null;
  }

  async findByPhoneNumber(phoneNumber: string): Promise<CustomerModel | null> {
    const customer = await this.prisma.customer.findUnique({
      where: { phoneNumber },
    });

    return customer ? new CustomerModel({
      ...customer,
      name: customer.name || undefined,
      email: customer.email || undefined,
    }) : null;
  }

  async create(request: CreateCustomerRequest): Promise<CustomerModel> {
    const customer = CustomerModel.fromCreateRequest(request);
    
    if (!customer.validate()) {
      throw new Error(`Invalid customer data: ${customer.getValidationErrors().join(', ')}`);
    }

    const created = await this.prisma.customer.create({
      data: {
        phoneNumber: customer.phoneNumber,
        name: customer.name,
        email: customer.email,
        preferredLanguage: customer.preferredLanguage,
      },
    });

    return new CustomerModel({
      ...created,
      name: created.name || undefined,
      email: created.email || undefined,
    });
  }

  async update(id: string, updates: UpdateCustomerRequest): Promise<CustomerModel> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Customer with ID ${id} not found`);
    }

    existing.applyUpdate(updates);
    
    if (!existing.validate()) {
      throw new Error(`Invalid customer data: ${existing.getValidationErrors().join(', ')}`);
    }

    const updated = await this.prisma.customer.update({
      where: { id },
      data: {
        name: existing.name,
        email: existing.email,
        preferredLanguage: existing.preferredLanguage,
        lastContact: existing.lastContact,
      },
    });

    return new CustomerModel({
      ...updated,
      name: updated.name || undefined,
      email: updated.email || undefined,
    });
  }

  async delete(id: string): Promise<void> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error(`Customer with ID ${id} not found`);
    }

    await this.prisma.customer.delete({
      where: { id },
    });
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<CustomerModel[]> {
    const customers = await this.prisma.customer.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
    });

    return customers.map((customer: any) => new CustomerModel({
      ...customer,
      name: customer.name || undefined,
      email: customer.email || undefined,
    }));
  }

  async updateLastContact(phoneNumber: string): Promise<void> {
    await this.prisma.customer.update({
      where: { phoneNumber },
      data: { lastContact: new Date() },
    });
  }

  async findOrCreate(phoneNumber: string, name?: string): Promise<CustomerModel> {
    let customer = await this.findByPhoneNumber(phoneNumber);
    
    if (!customer) {
      customer = await this.create({
        phoneNumber,
        name,
      });
    } else {
      // Update last contact
      await this.updateLastContact(phoneNumber);
      customer.updateLastContact();
    }

    return customer;
  }
}