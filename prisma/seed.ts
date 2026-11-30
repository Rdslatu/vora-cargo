/**
 * Seeds a handful of realistic quote requests so the admin dashboard has data.
 * Run with: npm run db:seed
 */
import { PrismaClient, QuoteStatus, ServiceType, ShipmentStatus } from "@prisma/client";
import { generateTrackingNumber } from "../src/lib/tracking";
import bcrypt from "bcryptjs";
import { DEFAULT_ROLES } from "../src/lib/permissions";

const prisma = new PrismaClient();

const samples = [
  { service: ServiceType.FTL, status: QuoteStatus.NEW, origin: "Dallas, TX 75201", destination: "Phoenix, AZ 85001", commodity: "Packaged consumer goods", weightLbs: 38000, palletCount: 24, company: "Lone Star Distribution", contactName: "Maria Alvarez", email: "maria@lonestardist.com", phone: "(214) 555-0142", daysAgo: 0 },
  { service: ServiceType.REEFER, status: QuoteStatus.REVIEWING, origin: "McAllen, TX 78501", destination: "Oklahoma City, OK 73102", commodity: "Fresh produce (34°F)", weightLbs: 41000, palletCount: 22, company: "Rio Fresh Growers", contactName: "Daniel Ortiz", email: "d.ortiz@riofresh.com", phone: "(956) 555-0188", daysAgo: 1, notes: "Needs continuous temp log. Delivery window 6–10 AM." },
  { service: ServiceType.LTL, status: QuoteStatus.QUOTED, origin: "Houston, TX 77002", destination: "Albuquerque, NM 87102", commodity: "Industrial fittings", weightLbs: 6200, palletCount: 4, company: "Gulf Coast Supply", contactName: "Priya Natarajan", email: "priya@gulfcoastsupply.com", phone: "(713) 555-0119", daysAgo: 3, adminNotes: "Quoted $1,850 all-in. Awaiting PO." },
  { service: ServiceType.FTL, status: QuoteStatus.BOOKED, origin: "San Antonio, TX 78205", destination: "El Paso, TX 79901", commodity: "Building materials (flatbed)", weightLbs: 44000, palletCount: null, company: "Alamo Builders", contactName: "Jake Whitfield", email: "jake@alamobuilders.com", phone: "(210) 555-0163", daysAgo: 6, adminNotes: "Booked with unit 118. Tarps required." },
  { service: ServiceType.UNSURE, status: QuoteStatus.NEW, origin: "Austin, TX 78701", destination: "Tucson, AZ 85701", commodity: "Trade show booth equipment", weightLbs: 9000, palletCount: 8, company: "Bright Events Co.", contactName: "Sam Keller", email: "sam@brightevents.co", phone: "(512) 555-0177", daysAgo: 2 },
  { service: ServiceType.LTL, status: QuoteStatus.CLOSED, origin: "Fort Worth, TX 76102", destination: "Shreveport, LA 71101", commodity: "Printed materials", weightLbs: 2400, palletCount: 2, company: "Metro Print", contactName: "Lena Hoffman", email: "lena@metroprint.com", phone: "(817) 555-0101", daysAgo: 14, adminNotes: "Customer went with another carrier." },
];

function ref() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "VC-" + Array.from({ length: 6 }, () => a[Math.floor(Math.random() * a.length)]).join("");
}

async function seedUsers() {
  for (const r of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { permissions: r.permissions, isSystem: r.isSystem },
      create: { name: r.name, description: r.description, permissions: r.permissions, isSystem: r.isSystem },
    });
  }
  const admin = await prisma.role.findUniqueOrThrow({ where: { name: "Administrator" } });
  const dispatcher = await prisma.role.findUniqueOrThrow({ where: { name: "Dispatcher" } });

  const envUser = process.env.ADMIN_USER || "admin";
  const adminEmail = envUser.includes("@") ? envUser.toLowerCase() : `${envUser.toLowerCase()}@voracargo.local`;
  const adminPass = process.env.ADMIN_PASSWORD || "change-me";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: "Administrator", email: adminEmail, passwordHash: await bcrypt.hash(adminPass, 10), roleId: admin.id },
  });
  await prisma.user.upsert({
    where: { email: "dispatch@voracargo.com" },
    update: {},
    create: { name: "Dana Dispatcher", email: "dispatch@voracargo.com", passwordHash: await bcrypt.hash("dispatch123", 10), roleId: dispatcher.id },
  });
  console.log(`Seeded roles + users. Admin login: ${adminEmail} / ${adminPass}; dispatcher: dispatch@voracargo.com / dispatch123`);
}

async function seedShipments() {
  const h = 3600_000;
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * h);

  // 1) Delivered shipment with full history + two legs
  await prisma.shipment.create({
    data: {
      trackingNumber: generateTrackingNumber(),
      status: ShipmentStatus.DELIVERED,
      service: ServiceType.FTL,
      shipperName: "Alamo Builders",
      contactName: "Jake Whitfield",
      contactEmail: "jake@alamobuilders.com",
      contactPhone: "(210) 555-0163",
      origin: "San Antonio, TX 78205",
      destination: "El Paso, TX 79901",
      receiverName: "Sun City Construction",
      description: "Building materials (flatbed)",
      pieces: 18,
      weightLbs: 44000,
      reference: "PO-10422",
      shipDate: at(72),
      estimatedDelivery: at(24),
      deliveredAt: at(20),
      signedBy: "R. Mendez",
      legs: {
        create: [
          { sequence: 1, carrierRef: "Unit 118 · Trailer 4421", departurePoint: "San Antonio, TX – Vora yard", arrivalPoint: "Fort Stockton, TX – relay", estimatedDeparture: at(70), estimatedArrival: at(60), actualDeparture: at(69), actualArrival: at(61) },
          { sequence: 2, carrierRef: "Unit 118 · Trailer 4421", departurePoint: "Fort Stockton, TX – relay", arrivalPoint: "El Paso, TX – consignee", estimatedDeparture: at(44), estimatedArrival: at(24), actualDeparture: at(43), actualArrival: at(20) },
        ],
      },
      events: {
        create: [
          { status: ShipmentStatus.CREATED, description: "Shipment information received", location: "San Antonio, TX", occurredAt: at(80) },
          { status: ShipmentStatus.PICKED_UP, description: "Shipment picked up", location: "San Antonio, TX – shipper dock", occurredAt: at(69) },
          { status: ShipmentStatus.IN_TRANSIT, description: "Departed facility", location: "San Antonio, TX – Vora yard", occurredAt: at(68) },
          { status: ShipmentStatus.IN_TRANSIT, description: "Arrived at relay point", location: "Fort Stockton, TX", occurredAt: at(61) },
          { status: ShipmentStatus.IN_TRANSIT, description: "Departed relay point", location: "Fort Stockton, TX", occurredAt: at(43) },
          { status: ShipmentStatus.OUT_FOR_DELIVERY, description: "Out for delivery", location: "El Paso, TX", occurredAt: at(26) },
          { status: ShipmentStatus.DELIVERED, description: "Delivered – signed for by R. Mendez", location: "El Paso, TX – consignee", occurredAt: at(20) },
        ],
      },
    },
  });

  // 2) Reefer load currently in transit
  await prisma.shipment.create({
    data: {
      trackingNumber: generateTrackingNumber(),
      status: ShipmentStatus.IN_TRANSIT,
      service: ServiceType.REEFER,
      shipperName: "Rio Fresh Growers",
      contactName: "Daniel Ortiz",
      contactEmail: "d.ortiz@riofresh.com",
      origin: "McAllen, TX 78501",
      destination: "Oklahoma City, OK 73102",
      receiverName: "Sooner Foods DC",
      description: "Fresh produce (34°F)",
      pieces: 22,
      weightLbs: 41000,
      reference: "RFG-2211",
      shipDate: at(14),
      estimatedDelivery: new Date(now + 18 * h),
      estimatedDeliveryEnd: new Date(now + 30 * h),
      legs: {
        create: [
          { sequence: 1, carrierRef: "Unit 207 · Reefer 9012", departurePoint: "McAllen, TX – shipper", arrivalPoint: "Dallas, TX – Vora hub", estimatedDeparture: at(13), estimatedArrival: at(2), actualDeparture: at(13), actualArrival: at(1) },
          { sequence: 2, carrierRef: "Unit 207 · Reefer 9012", departurePoint: "Dallas, TX – Vora hub", arrivalPoint: "Oklahoma City, OK – consignee", estimatedDeparture: new Date(now + 2 * h), estimatedArrival: new Date(now + 18 * h) },
        ],
      },
      events: {
        create: [
          { status: ShipmentStatus.CREATED, description: "Shipment information received", location: "McAllen, TX", occurredAt: at(30) },
          { status: ShipmentStatus.PICKED_UP, description: "Shipment picked up – reefer set to 34°F", location: "McAllen, TX – shipper dock", occurredAt: at(13) },
          { status: ShipmentStatus.IN_TRANSIT, description: "Arrived at Vora hub", location: "Dallas, TX – Vora hub", occurredAt: at(1) },
        ],
      },
    },
  });
  console.log("Seeded 2 shipments with tracking history.");
}

async function main() {
  await seedUsers();
  await seedShipments();
  for (const s of samples) {
    const { daysAgo, ...rest } = s;
    const createdAt = new Date(Date.now() - daysAgo * 86400_000 - Math.floor(Math.random() * 3600_000));
    await prisma.quoteRequest.create({
      data: {
        reference: ref(),
        consent: true,
        pickupDate: new Date(createdAt.getTime() + 5 * 86400_000),
        createdAt,
        ...rest,
      },
    });
  }
  console.log(`Seeded ${samples.length} quote requests.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
