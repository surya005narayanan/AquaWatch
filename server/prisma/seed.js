const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding AquaWatch database...');

  // Clean existing records if any
  await prisma.duplicateFlag.deleteMany();
  await prisma.reportHistory.deleteMany();
  await prisma.syncLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('admin123', 10);
  const workerHash = await bcrypt.hash('worker123', 10);
  const citizenHash = await bcrypt.hash('citizen123', 10);

  // 1. Create Users
  const admin = await prisma.user.create({
    data: {
      name: 'Sarah Connor (Admin)',
      email: 'admin@aquawatch.org',
      passwordHash,
      role: 'ADMINISTRATOR',
      phone: '+1 (555) 019-2834',
    },
  });

  const worker1 = await prisma.user.create({
    data: {
      name: 'Carlos Mendez (Plumbing Lead)',
      email: 'worker1@aquawatch.org',
      passwordHash: workerHash,
      role: 'MAINTENANCE',
      phone: '+1 (555) 014-9981',
    },
  });

  const worker2 = await prisma.user.create({
    data: {
      name: 'Aisha Patel (Field Tech)',
      email: 'worker2@aquawatch.org',
      passwordHash: workerHash,
      role: 'MAINTENANCE',
      phone: '+1 (555) 012-7723',
    },
  });

  const citizen = await prisma.user.create({
    data: {
      name: 'Elena Rostova',
      email: 'citizen@aquawatch.org',
      passwordHash: citizenHash,
      role: 'CITIZEN',
      phone: '+1 (555) 018-4412',
    },
  });

  console.log('✅ Seeded Users:');
  console.log('   Admin: admin@aquawatch.org / admin123');
  console.log('   Worker 1: worker1@aquawatch.org / worker123');
  console.log('   Worker 2: worker2@aquawatch.org / worker123');
  console.log('   Citizen: citizen@aquawatch.org / citizen123');

  // Baseline coordinates around a vibrant metro downtown area (e.g. 12.9716, 77.5946 or 37.7749, -122.4194)
  // Let's use 12.9716, 77.5946 (Bangalore / Metro coordinates)
  const baseLat = 12.9716;
  const baseLng = 77.5946;

  // 2. Create Reports across various lifecycle statuses
  const r1 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      userId: citizen.id,
      category: 'Pipe Leakage',
      description: 'Underground municipal pipe rupture causing pooling on the pedestrian sidewalk near the metro station entrance.',
      latitude: baseLat + 0.0012,
      longitude: baseLng + 0.0015,
      manualLocation: 'MG Road Metro Station, Gate 2',
      status: 'SUBMITTED',
      observedAt: new Date(Date.now() - 3600 * 1000 * 3), // 3 hours ago
      history: {
        create: {
          previousStatus: 'PENDING_SYNC',
          newStatus: 'SUBMITTED',
          remarks: 'Report received via citizen mobile PWA sync.',
          updatedById: citizen.id,
        },
      },
    },
  });

  const r2 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      userId: citizen.id,
      category: 'Damaged Public Water Line',
      description: 'Major fissure in the main supply conduit on 4th cross road. Clean drinking water gushing onto the street.',
      latitude: baseLat - 0.0025,
      longitude: baseLng + 0.0031,
      manualLocation: 'Corner of 4th Cross and 8th Main',
      status: 'UNDER_REVIEW',
      observedAt: new Date(Date.now() - 3600 * 1000 * 8), // 8 hours ago
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'PENDING_SYNC',
              newStatus: 'SUBMITTED',
              remarks: 'Initial submission',
              updatedById: citizen.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 8),
            },
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'UNDER_REVIEW',
              remarks: 'Administrator reviewing municipal zone schematics.',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 6),
            },
          ],
        },
      },
    },
  });

  const r3 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      category: 'Water Tank Overflow',
      description: 'Public utility overhead water tank valve stuck open, overflowing continuously for over two hours.',
      latitude: baseLat + 0.0041,
      longitude: baseLng - 0.0022,
      manualLocation: 'Central Civic Park Utility Block',
      status: 'VERIFIED',
      observedAt: new Date(Date.now() - 3600 * 1000 * 14),
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'PENDING_SYNC',
              newStatus: 'SUBMITTED',
              remarks: 'Submitted by citizen',
              timestamp: new Date(Date.now() - 3600 * 1000 * 14),
            },
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'UNDER_REVIEW',
              remarks: 'Verified by zone supervisor',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 12),
            },
            {
              previousStatus: 'UNDER_REVIEW',
              newStatus: 'VERIFIED',
              remarks: 'Confirmed high-priority gravity tank overflow',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 10),
            },
          ],
        },
      },
    },
  });

  const r4 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      userId: citizen.id,
      category: 'Pipe Leakage',
      description: 'Distribution line pressure joint spraying fine mist and puddle spreading towards commercial storefronts.',
      latitude: baseLat + 0.0008,
      longitude: baseLng - 0.0019,
      manualLocation: 'Market Avenue, Shop #45',
      status: 'ASSIGNED',
      assignedToId: worker1.id,
      observedAt: new Date(Date.now() - 3600 * 1000 * 20),
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'PENDING_SYNC',
              newStatus: 'SUBMITTED',
              timestamp: new Date(Date.now() - 3600 * 1000 * 20),
            },
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'VERIFIED',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 18),
            },
            {
              previousStatus: 'VERIFIED',
              newStatus: 'ASSIGNED',
              remarks: `Assigned to ${worker1.name} for urgent coupling clamp replacement.`,
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 16),
            },
          ],
        },
      },
    },
  });

  const r5 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      category: 'Overflowing Tap',
      description: 'Community drinking fountain tap handle broken off, water running at full pressure.',
      latitude: baseLat - 0.0035,
      longitude: baseLng - 0.0011,
      manualLocation: 'South Plaza Playground',
      status: 'IN_PROGRESS',
      assignedToId: worker2.id,
      observedAt: new Date(Date.now() - 3600 * 1000 * 26),
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'ASSIGNED',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 24),
            },
            {
              previousStatus: 'ASSIGNED',
              newStatus: 'IN_PROGRESS',
              remarks: 'Worker on site with replacement valve assembly.',
              updatedById: worker2.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 22),
            },
          ],
        },
      },
    },
  });

  const r6 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      userId: citizen.id,
      category: 'Pipe Leakage',
      description: 'Corroded elbow fitting under sidewalk pavement.',
      latitude: baseLat + 0.0029,
      longitude: baseLng + 0.0042,
      manualLocation: 'Brigade Road Junction',
      status: 'RESOLVED',
      assignedToId: worker1.id,
      observedAt: new Date(Date.now() - 3600 * 1000 * 48), // 2 days ago
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'ASSIGNED',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 44),
            },
            {
              previousStatus: 'ASSIGNED',
              newStatus: 'IN_PROGRESS',
              updatedById: worker1.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 30),
            },
            {
              previousStatus: 'IN_PROGRESS',
              newStatus: 'RESOLVED',
              remarks: 'Excavation completed, high-pressure PVC union installed, pressure tested successfully.',
              updatedById: worker1.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 12),
            },
          ],
        },
      },
    },
  });

  const r7 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      category: 'Other',
      description: 'Water dripping from private rooftop solar water heater coil.',
      latitude: baseLat - 0.0048,
      longitude: baseLng + 0.0028,
      manualLocation: 'Private Apartment Complex #12',
      status: 'REJECTED',
      observedAt: new Date(Date.now() - 3600 * 1000 * 36),
      history: {
        createMany: {
          data: [
            {
              previousStatus: 'SUBMITTED',
              newStatus: 'REJECTED',
              remarks: 'Private property internal plumbing issue outside municipal utility jurisdiction. Homeowner association notified.',
              updatedById: admin.id,
              timestamp: new Date(Date.now() - 3600 * 1000 * 32),
            },
          ],
        },
      },
    },
  });

  // 3. Create a Suspected Duplicate Report Pair to demonstrate Module 7
  // Pair: r8 and r9 are within 25 meters of each other with similar descriptions
  const r8 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      category: 'Damaged Public Water Line',
      description: 'Severe pipe burst on Residency Road opposite the bank. Road is flooding rapidly.',
      latitude: baseLat + 0.00350,
      longitude: baseLng + 0.00180,
      manualLocation: 'Residency Road near Apex Bank',
      status: 'UNDER_REVIEW',
      observedAt: new Date(Date.now() - 3600 * 1000 * 2),
      history: {
        create: {
          previousStatus: 'PENDING_SYNC',
          newStatus: 'SUBMITTED',
          remarks: 'Report submitted by commuter.',
        },
      },
    },
  });

  const r9 = await prisma.report.create({
    data: {
      clientReportId: 'rep-' + uuidv4().slice(0, 8),
      category: 'Damaged Public Water Line',
      description: 'Water pipe leaking heavily on Residency road in front of bank. Large puddle blocking vehicles.',
      latitude: baseLat + 0.00355, // approx 15 meters away
      longitude: baseLng + 0.00185,
      manualLocation: 'Residency Rd opposite bank',
      status: 'SUBMITTED',
      observedAt: new Date(Date.now() - 3600 * 1000 * 1),
      history: {
        create: {
          previousStatus: 'PENDING_SYNC',
          newStatus: 'SUBMITTED',
          remarks: 'Second citizen report for same incident.',
        },
      },
    },
  });

  // Create duplicate flag for human review
  await prisma.duplicateFlag.create({
    data: {
      reportId: r9.id,
      possibleDuplicateReportId: r8.id,
      distanceMeters: 18.5,
      similarityScore: 0.88,
      reviewStatus: 'PENDING',
    },
  });

  // Seed sample sync logs
  await prisma.syncLog.createMany({
    data: [
      {
        clientReportId: r1.clientReportId,
        status: 'SUCCESS',
        message: 'Synchronized via foreground PWA sync.',
      },
      {
        clientReportId: r2.clientReportId,
        status: 'SUCCESS',
        message: 'Synchronized via foreground PWA sync.',
      },
      {
        clientReportId: r8.clientReportId,
        status: 'SUCCESS',
        message: 'Synchronized via mobile network.',
      },
      {
        clientReportId: r9.clientReportId,
        status: 'SUCCESS',
        message: 'Synchronized via mobile network.',
      },
      {
        clientReportId: r8.clientReportId,
        status: 'IDEMPOTENT_IGNORED',
        message: 'Duplicate submission attempt prevented by idempotency check.',
      },
    ],
  });

  console.log('✅ Seeded 9 realistic Leak Reports with lifecycle history, duplicate flags & sync telemetry!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
