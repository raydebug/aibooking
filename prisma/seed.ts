import { PrismaClient } from '@prisma/client';
import { BusinessHoursModel } from '../src/models/BusinessHours';
import { ServiceModel } from '../src/models/Service';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create default business hours
  console.log('📅 Creating default business hours...');
  const defaultBusinessHours = BusinessHoursModel.createDefaultWeek();
  
  for (const businessHour of defaultBusinessHours) {
    await prisma.businessHours.upsert({
      where: { dayOfWeek: businessHour.dayOfWeek },
      update: {
        openTime: businessHour.openTime,
        closeTime: businessHour.closeTime,
        isOpen: businessHour.isOpen,
      },
      create: {
        dayOfWeek: businessHour.dayOfWeek,
        openTime: businessHour.openTime,
        closeTime: businessHour.closeTime,
        isOpen: businessHour.isOpen,
      },
    });
  }

  // Create default services
  console.log('🛠️ Creating default services...');
  const defaultServices = [
    {
      name: 'Consultation',
      description: 'Initial consultation to discuss your needs and requirements',
      duration: 30,
      price: 50.00,
      bufferTime: 15,
    },
    {
      name: 'Standard Service',
      description: 'Our standard service offering with comprehensive support',
      duration: 60,
      price: 100.00,
      bufferTime: 15,
    },
    {
      name: 'Premium Service',
      description: 'Premium service with extended support and additional features',
      duration: 90,
      price: 150.00,
      bufferTime: 30,
    },
    {
      name: 'Follow-up Meeting',
      description: 'Follow-up meeting to review progress and next steps',
      duration: 45,
      price: 75.00,
      bufferTime: 15,
    },
  ];

  for (const serviceData of defaultServices) {
    const service = ServiceModel.fromCreateRequest(serviceData);
    
    await prisma.service.upsert({
      where: { name: service.name },
      update: {
        description: service.description,
        duration: service.duration,
        price: service.price,
        bufferTime: service.bufferTime,
        isActive: service.isActive,
      },
      create: {
        name: service.name,
        description: service.description,
        duration: service.duration,
        price: service.price,
        bufferTime: service.bufferTime,
        isActive: service.isActive,
      },
    });
  }

  console.log('✅ Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during database seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });