/**
 * Seeds roles + admin user, a sample customer, routes, articles, quotes and shipments
 * so every page has data. Safe to re-run: roles/users/routes/articles are upserted,
 * sample quotes/shipments are only added when none exist.
 * Run with: npm run db:seed
 */
import { PrismaClient, ShipmentStatus, TransportMode } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_ROLES } from "../src/lib/permissions";
import { generateTrackingNumber } from "../src/lib/tracking";

const prisma = new PrismaClient();
const h = 3600_000;
const now = Date.now();
const ago = (hours: number) => new Date(now - hours * h);
const ahead = (hours: number) => new Date(now + hours * h);

function ref(prefix = "QT") {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `${prefix}-` + Array.from({ length: 6 }, () => a[Math.floor(Math.random() * a.length)]).join("");
}

async function seedStaff() {
  for (const r of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: r.name },
      update: { permissions: r.permissions, isSystem: r.isSystem, description: r.description },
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
  console.log(`Staff: ${adminEmail} / ${adminPass} (admin) · dispatch@voracargo.com / dispatch123`);
}

async function seedCustomer() {
  const c = await prisma.customer.upsert({
    where: { email: "ana@timorbuild.tl" },
    update: {},
    create: {
      name: "Ana Soares",
      email: "ana@timorbuild.tl",
      company: "Timor Build Supplies",
      phone: "+670 7723 4455",
      passwordHash: await bcrypt.hash("customer123", 10),
      verified: true,
    },
  });
  console.log("Customer: ana@timorbuild.tl / customer123 (verified)");
  return c;
}

async function seedRoutes() {
  const routes = [
    { mode: TransportMode.SEA_FCL, from: "Dili", to: "Darwin", service: "FCL and LCL", departs: "Every Tuesday", cutoff: "Friday before", transit: "4 days", sortOrder: 1 },
    { mode: TransportMode.SEA_FCL, from: "Dili", to: "Singapore", service: "FCL and LCL", departs: "Every Thursday", cutoff: "Monday before", transit: "9 days", sortOrder: 2 },
    { mode: TransportMode.SEA_FCL, from: "Dili", to: "Surabaya", service: "FCL", departs: "Fortnightly", cutoff: "5 days before", transit: "6 days", sortOrder: 3 },
    { mode: TransportMode.SEA_FCL, from: "Dili", to: "Jakarta", service: "FCL", departs: "Fortnightly", cutoff: "5 days before", transit: "8 days", sortOrder: 4 },
    { mode: TransportMode.AIR, from: "Dili", to: "Denpasar", service: "General and express", departs: "Daily", cutoff: "24 hours before", transit: "1 day", sortOrder: 5 },
    { mode: TransportMode.AIR, from: "Dili", to: "Darwin", service: "General cargo", departs: "3 times a week", cutoff: "24 hours before", transit: "1 day", sortOrder: 6 },
    { mode: TransportMode.ROAD, from: "Dili", to: "Kupang", service: "Cross-border trucking", departs: "On request", cutoff: "2 days before", transit: "1 day", sortOrder: 7 },
    { mode: TransportMode.ROAD, from: "Dili", to: "Baucau", service: "Domestic delivery", departs: "Daily", cutoff: "Day before", transit: "Same day", sortOrder: 8 },
    { mode: TransportMode.ROAD, from: "Dili", to: "Suai", service: "Domestic delivery", departs: "Twice a week", cutoff: "Day before", transit: "1 day", sortOrder: 9 },
  ];
  if ((await prisma.route.count()) === 0) {
    await prisma.route.createMany({ data: routes });
    console.log(`Routes: ${routes.length} added.`);
  }
}

async function seedArticles() {
  const articles = [
    {
      type: "SERVICE_UPDATE" as const,
      slug: "december-cut-off-dates",
      title: "December cut-off dates for Darwin and Singapore sailings",
      excerpt: "Last sailings before the holidays leave Dili on 19 and 21 December. Book and deliver cargo by the cut-offs below.",
      body: "The last Darwin sailing before the holiday period departs Dili on Tuesday 19 December, with cargo and documents due by Friday 15 December.\n\nThe last Singapore sailing departs Thursday 21 December, with cut-off on Monday 18 December.\n\n## Normal schedule resumes\n\nWeekly sailings resume from 9 January. Air freight to Denpasar continues daily, except 25 December and 1 January.",
      image: "/images/hero-ship.jpg",
      pinned: true,
      publishedAt: ago(48),
    },
    {
      type: "NEWS" as const,
      slug: "new-fortnightly-jakarta-service",
      title: "New fortnightly FCL service between Dili and Jakarta",
      excerpt: "A direct fortnightly sailing cuts transit from Jakarta to eight days and removes the Surabaya transhipment.",
      body: "From this month we offer a direct fortnightly full-container service between Jakarta and Dili.\n\nThe new routing removes the transhipment in Surabaya and brings transit time down to eight days port to port.\n\n## Booking\n\nCut-off is five days before departure. Request a quote online or call our Dili office for the next available sailing.",
      image: "/images/sea-freight.jpg",
      pinned: false,
      publishedAt: ago(24 * 9),
    },
    {
      type: "GUIDE" as const,
      slug: "documents-needed-to-import-into-timor-leste",
      title: "Which documents do I need to import goods into Timor-Leste?",
      excerpt: "A short checklist of the paperwork customs needs before your cargo can be released in Dili.",
      body: "Every import into Timor-Leste needs a commercial invoice, a packing list and the transport document (bill of lading for sea, air waybill for air).\n\n## Commercial invoice\n\nIt must show the seller, the buyer, a clear description of each item, quantities, unit prices, the currency and the Incoterm. Customs values duties on this document, so it must match the packing list exactly.\n\n## Packing list\n\nPieces, weights and dimensions per package, plus marks and numbers. For containers, the container and seal numbers.\n\n## Permits\n\nFood, medicines, chemicals, telecommunications equipment and vehicles need a permit from the relevant ministry before arrival. Tell us what you are shipping and we will advise which permits apply and obtain them for you.\n\n## Exemptions\n\nNGOs, embassies and government projects may import duty-free with an exemption letter. Send it to us with the invoice so we can lodge the declaration before the vessel arrives.",
      image: "/images/customs.jpg",
      pinned: false,
      publishedAt: ago(24 * 20),
    },
    {
      type: "GUIDE" as const,
      slug: "sea-or-air-how-to-choose",
      title: "Sea or air? How to choose for shipments to Dili",
      excerpt: "Air is fastest, sea is cheapest — but weight, volume and urgency decide which is right for each shipment.",
      body: "Air freight is priced on chargeable weight, sea freight on container or cubic metre. As a rule of thumb, anything over about 300 kg or 2 cubic metres is cheaper by sea unless it is urgent.\n\n## Choose air when\n\nThe goods are needed within a week, are high value, or are perishable or temperature-sensitive. Daily flights from Denpasar and three a week from Darwin mean air cargo usually lands in Dili within 24 hours of departure.\n\n## Choose sea when\n\nYou ship regularly, the cargo is heavy or bulky, or cost matters more than speed. Shared containers (LCL) let you pay only for the space you use; full containers (FCL) suit anything over about 15 cubic metres.\n\n## Combine both\n\nMany customers send the bulk of an order by sea and a small urgent part by air. Tell us what is urgent and we will split the shipment.",
      image: "/images/air-freight.jpg",
      pinned: false,
      publishedAt: ago(24 * 35),
    },
  ];
  for (const a of articles) {
    await prisma.article.upsert({ where: { slug: a.slug }, update: {}, create: { ...a, published: true } });
  }
  console.log(`Articles: ${articles.length} ensured.`);
}

async function seedShipmentsAndQuotes(customerId: number) {
  if ((await prisma.shipment.count()) > 0) return;

  // Quote priced and waiting for the customer to book
  await prisma.quoteRequest.create({
    data: {
      reference: ref(),
      mode: TransportMode.SEA_FCL,
      status: "QUOTED",
      origin: "Surabaya, Indonesia",
      destination: "Dili, Timor-Leste",
      readyDate: ahead(24 * 10),
      cargoType: "Building materials",
      commodity: "Ceramic tiles, 24 pallets",
      containerSize: "20 ft",
      pieces: 24,
      weightKg: 18000,
      extras: ["customs", "delivery"],
      contactName: "Ana Soares",
      company: "Timor Build Supplies",
      email: "ana@timorbuild.tl",
      phone: "+670 7723 4455",
      consent: true,
      customerId,
      priceFreight: 1850,
      priceCustoms: 240,
      priceDelivery: 180,
      priceTotal: 2270,
      currency: "USD",
      validUntil: ahead(24 * 14),
      nextDeparture: "MV Meratus Kupang, departs Surabaya in 12 days",
      quoteNote: "Price includes a 20 ft container Surabaya–Dili, customs clearance in Dili and delivery to your Comoro warehouse. Duties and taxes are invoiced at cost.",
      createdAt: ago(30),
    },
  });

  // New quote from a non-account contact
  await prisma.quoteRequest.create({
    data: {
      reference: ref(),
      mode: TransportMode.AIR,
      status: "NEW",
      origin: "Denpasar, Indonesia",
      destination: "Dili, Timor-Leste",
      cargoType: "Machinery / equipment",
      commodity: "Generator spare parts, 3 crates",
      pieces: 3,
      weightKg: 420,
      volumeCbm: 1.8,
      extras: ["customs"],
      contactName: "Marcus Pereira",
      company: "Lorosa'e Telecom",
      email: "marcus@lorosaetelecom.tl",
      phone: "+670 7711 2233",
      consent: true,
      createdAt: ago(5),
    },
  });

  // Shipment in transit for the sample customer (documents needed)
  await prisma.shipment.create({
    data: {
      trackingNumber: generateTrackingNumber(),
      status: ShipmentStatus.DEPARTED,
      mode: TransportMode.SEA_FCL,
      customerId,
      shipperName: "Timor Build Supplies",
      contactName: "Ana Soares",
      contactEmail: "ana@timorbuild.tl",
      contactPhone: "+670 7723 4455",
      origin: "Darwin, Australia",
      destination: "Dili, Timor-Leste",
      receiverName: "Timor Build Supplies, Comoro warehouse",
      description: "Steel roofing and fixings",
      pieces: 18,
      weightKg: 16400,
      containerNumber: "MSKU4821093",
      containerSize: "20 ft",
      billOfLading: "VCDRW2026117",
      reference: "PO-10422",
      shipDate: ago(24 * 3),
      estimatedDelivery: ahead(24 * 3),
      estimatedDeliveryEnd: ahead(24 * 5),
      legs: {
        create: [
          { sequence: 1, carrierRef: "MV Perkins Express V.117", departurePoint: "Darwin, East Arm Wharf", arrivalPoint: "Dili port", estimatedDeparture: ago(24 * 2), estimatedArrival: ahead(24 * 2), actualDeparture: ago(24 * 2 - 3) },
          { sequence: 2, carrierRef: "Unit 12 · side-loader", departurePoint: "Dili port", arrivalPoint: "Comoro warehouse", estimatedDeparture: ahead(24 * 3), estimatedArrival: ahead(24 * 3 + 2) },
        ],
      },
      events: {
        create: [
          { status: ShipmentStatus.BOOKED, description: "Booking confirmed", location: "Vora Cargo, Dili", occurredAt: ago(24 * 6) },
          { status: ShipmentStatus.CARGO_RECEIVED, description: "Container packed and received at Darwin depot", location: "Darwin, East Arm", occurredAt: ago(24 * 3) },
          { status: ShipmentStatus.DEPARTED, description: "Vessel departed Darwin", location: "Darwin, East Arm Wharf", occurredAt: ago(24 * 2 - 3) },
        ],
      },
      documents: {
        create: [
          { type: "COMMERCIAL_INVOICE", title: "Commercial invoice", status: "REQUESTED", neededBy: ahead(24), note: "Needed to lodge the customs declaration before arrival" },
          { type: "PACKING_LIST", title: "Packing list", status: "REQUESTED", neededBy: ahead(24) },
          { type: "BILL_OF_LADING", title: "Bill of lading VCDRW2026117", status: "APPROVED", fileName: "bill-of-lading.pdf", uploadedByStaff: true },
        ],
      },
    },
  });

  // Delivered shipment with a paid invoice and an open invoice
  await prisma.shipment.create({
    data: {
      trackingNumber: generateTrackingNumber(),
      status: ShipmentStatus.DELIVERED,
      mode: TransportMode.AIR,
      customerId,
      shipperName: "Timor Build Supplies",
      contactName: "Ana Soares",
      contactEmail: "ana@timorbuild.tl",
      origin: "Denpasar, Indonesia",
      destination: "Dili, Timor-Leste",
      description: "Power tools, 6 cartons",
      pieces: 6,
      weightKg: 85,
      billOfLading: "618-4421 0937",
      shipDate: ago(24 * 12),
      estimatedDelivery: ago(24 * 10),
      deliveredAt: ago(24 * 10 + 4),
      signedBy: "R. Mendes",
      events: {
        create: [
          { status: ShipmentStatus.BOOKED, description: "Booking confirmed", location: "Vora Cargo, Dili", occurredAt: ago(24 * 13) },
          { status: ShipmentStatus.CARGO_RECEIVED, description: "Cargo received at airline terminal", location: "Denpasar airport", occurredAt: ago(24 * 12) },
          { status: ShipmentStatus.DEPARTED, description: "Flight departed", location: "Denpasar airport", occurredAt: ago(24 * 11 + 6) },
          { status: ShipmentStatus.ARRIVED, description: "Flight arrived, cargo unloaded", location: "Dili airport", occurredAt: ago(24 * 11 + 3) },
          { status: ShipmentStatus.CUSTOMS_CLEARED, description: "Customs declaration released", location: "Customs, Dili airport", occurredAt: ago(24 * 10 + 8) },
          { status: ShipmentStatus.OUT_FOR_DELIVERY, description: "Out for delivery", location: "Dili", occurredAt: ago(24 * 10 + 6) },
          { status: ShipmentStatus.DELIVERED, description: "Delivered – signed for by R. Mendes", location: "Comoro warehouse", occurredAt: ago(24 * 10 + 4) },
        ],
      },
      invoices: {
        create: [
          {
            number: `INV-${new Date().getFullYear()}-0001`,
            status: "PAID",
            currency: "USD",
            lines: [
              { label: "Air freight Denpasar–Dili", amount: 410 },
              { label: "Customs clearance", amount: 120 },
              { label: "Delivery in Dili", amount: 35 },
            ],
            total: 565,
            issuedAt: ago(24 * 10),
            dueDate: ago(24 * 3),
            paidAt: ago(24 * 5),
          },
          {
            number: `INV-${new Date().getFullYear()}-0002`,
            status: "ISSUED",
            currency: "USD",
            lines: [{ label: "Import duties and taxes (at cost)", amount: 212.4 }],
            total: 212.4,
            issuedAt: ago(24 * 9),
            dueDate: ahead(24 * 5),
            note: "Duties and taxes as assessed by customs",
          },
        ],
      },
    },
  });

  await prisma.contactMessage.create({
    data: {
      topic: "customs",
      name: "Helena Ximenes",
      company: "Sunrise Energy",
      email: "helena@sunrise-energy.tl",
      phone: "+670 7700 9988",
      message: "We are importing two excavators from Darwin in January. Can you handle the permits and the road move to Viqueque?",
    },
  });

  console.log("Sample quotes, shipments, invoices and a message added.");
}

async function main() {
  await seedStaff();
  const customer = await seedCustomer();
  await seedRoutes();
  await seedArticles();
  await seedShipmentsAndQuotes(customer.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
