/**
 * Company details and navigation used across the public site.
 * Edit these once; header, footer, contact page and emails all read from here.
 */
export const COMPANY = {
  name: "Vora Cargo",
  tagline: "Freight to and from Timor-Leste",
  address: "Rua de Comoro, Dili, Timor-Leste",
  phone: "+670 7700 0000",
  phoneHref: "tel:+67077000000",
  whatsapp: "+670 7700 0000",
  whatsappHref: "https://wa.me/67077000000",
  email: "info@voracargo.com",
  supportEmail: "support@voracargo.com",
  hours: "Monday to Friday, 8:00 to 17:00",
  // PLACEHOLDER bank details shown to customers on every unpaid invoice.
  // Replace with your real account before going live.
  bank: {
    name: "BNU Timor · Dili",
    accountName: "Vora Cargo, Lda.",
    accountNumber: "0000 1234 5678 90",
  },
  mapsUrl: "https://maps.google.com/?q=Dili,+Timor-Leste",
  social: {
    facebook: "https://facebook.com/voracargo",
    instagram: "https://instagram.com/voracargo",
    linkedin: "https://linkedin.com/company/voracargo",
  },
  stats: [
    { value: "12", label: "Years in operation" },
    { value: "3,000+", label: "Shipments handled each year" },
    { value: "18", label: "Partner ports and airports" },
    { value: "13", label: "Municipalities we deliver to" },
  ],
};

export type ServiceKey = "sea" | "air" | "road" | "customs" | "warehousing" | "project";

export const SERVICES: {
  key: ServiceKey;
  name: string;
  short: string;
  blurb: string;
  image: string;
  icon: "ship" | "plane" | "truck" | "shield" | "warehouse" | "crane";
  included: string[];
  goodFor: string[];
  bestFor: string;
  typicalTime: string;
  coverage: string;
  quoteMode?: string;
}[] = [
  {
    key: "sea",
    name: "Sea freight",
    short: "Full and shared containers",
    blurb: "Full and shared containers between Dili and regional ports, with pickup and delivery if you need it.",
    image: "/images/sea-freight.jpg",
    icon: "ship",
    included: ["Full container (FCL) or shared container (LCL)", "Pickup from your supplier and delivery to your door", "Bill of lading and shipping documents prepared", "Online tracking from booking to arrival"],
    goodFor: ["Regular stock", "Building materials", "Vehicles and machinery"],
    bestFor: "Large or regular shipments",
    typicalTime: "5–14 days",
    coverage: "Regional ports",
    quoteMode: "SEA_FCL",
  },
  {
    key: "air",
    name: "Air freight",
    short: "Urgent and high-value goods",
    blurb: "Daily and weekly flights into Dili for urgent, valuable or temperature-sensitive goods.",
    image: "/images/air-freight.jpg",
    icon: "plane",
    included: ["General and express air cargo", "Airport-to-airport or door-to-door", "Air waybill and customs paperwork prepared", "Priority clearance at Dili airport"],
    goodFor: ["Spare parts", "Medical supplies", "Electronics and samples"],
    bestFor: "Urgent and valuable goods",
    typicalTime: "1–3 days",
    coverage: "Worldwide via Dili airport",
    quoteMode: "AIR",
  },
  {
    key: "road",
    name: "Road transport",
    short: "Every municipality and cross-border",
    blurb: "Our own trucks deliver to every municipality in Timor-Leste and across the border to Kupang.",
    image: "/images/road.jpg",
    icon: "truck",
    included: ["Domestic delivery to all 13 municipalities", "Cross-border trucking to and from West Timor", "Container haulage from Dili port", "Scheduled and on-request runs"],
    goodFor: ["Shop restocking", "Site deliveries", "Cross-border trade"],
    bestFor: "Domestic and cross-border",
    typicalTime: "Same day – 2 days",
    coverage: "All municipalities, West Timor",
    quoteMode: "ROAD",
  },
  {
    key: "customs",
    name: "Customs clearance",
    short: "Declarations, duties and permits",
    blurb: "In-house customs brokers prepare declarations, calculate duties and obtain permits so your cargo is released without delay.",
    image: "/images/customs.jpg",
    icon: "shield",
    included: ["Import and export declarations", "Duty and tax calculation", "Permits for restricted goods", "Exemptions for NGOs and government"],
    goodFor: ["Every import and export", "Exempt goods", "Restricted items"],
    bestFor: "Every import and export",
    typicalTime: "1–3 days",
    coverage: "Dili port and airport",
  },
  {
    key: "warehousing",
    name: "Warehousing",
    short: "Storage and distribution in Dili",
    blurb: "Secure storage in Dili with pick-and-pack and scheduled distribution to your shops or sites.",
    image: "/images/warehouse.jpg",
    icon: "warehouse",
    included: ["Short and long-term storage", "Inventory reports", "Pick, pack and local delivery", "Container unpacking"],
    goodFor: ["Retail stock", "Project materials", "Seasonal goods"],
    bestFor: "Storage and distribution",
    typicalTime: "Ongoing",
    coverage: "Dili",
  },
  {
    key: "project",
    name: "Project cargo",
    short: "Heavy and oversized moves",
    blurb: "Planned moves for machinery, plant and oversized loads — surveys, permits, cranes and escorts included.",
    image: "/images/project-cargo.jpg",
    icon: "crane",
    included: ["Route surveys and permits", "Crane and lifting", "Escorts and traffic management", "One project manager end to end"],
    goodFor: ["Construction plant", "Energy equipment", "Telecom towers"],
    bestFor: "Heavy and oversized moves",
    typicalTime: "Planned per project",
    coverage: "Nationwide",
  },
];

export const INDUSTRIES = [
  { name: "Construction", blurb: "Materials, machinery and site deliveries.", icon: "flag" },
  { name: "Oil, gas and energy", blurb: "Equipment, spares and safety gear.", icon: "zap" },
  { name: "Retail and FMCG", blurb: "Regular restocking for shops.", icon: "bag" },
  { name: "Telecommunications", blurb: "Towers, terminals and electronics.", icon: "radio" },
  { name: "Government and NGOs", blurb: "Programme supplies and exempt goods.", icon: "landmark" },
  { name: "Food and perishables", blurb: "Chilled and frozen cargo.", icon: "snow" },
];

export const HOW_IT_WORKS = [
  { title: "Get a price", blurb: "Tell us your route and cargo. Account holders see prices instantly.", icon: "tag", cta: { label: "Get a quote", href: "/quote" }, image: "/images/team.jpg" },
  { title: "Book and send documents", blurb: "Confirm online and upload your invoice and packing list.", icon: "upload", cta: { label: "Create an account", href: "/register" }, image: "/images/customs.jpg" },
  { title: "We clear customs", blurb: "Our team prepares the declaration and works with customs at the port.", icon: "shield", cta: { label: "Customs clearance", href: "/services#customs" }, image: "/images/sea-freight.jpg" },
  { title: "Delivered to your door", blurb: "Follow every milestone until your goods arrive.", icon: "truck", cta: { label: "Track a shipment", href: "/track" }, image: "/images/delivery.jpg" },
];

export const TESTIMONIALS = [
  { quote: "Our monthly containers from Surabaya arrive when Vora says they will, and if anything changes we hear about it first.", name: "Ana Soares", role: "Operations Manager, Timor Build Supplies" },
  { quote: "Customs used to take us two weeks. Now the declaration is lodged before the vessel docks and we're cleared in days.", name: "Marcus Pereira", role: "Logistics Lead, Lorosa'e Telecom" },
  { quote: "They moved two excavators from Darwin to a site in Viqueque — survey, permits, escort, everything — with one point of contact.", name: "Helena Ximenes", role: "Project Director, Sunrise Energy" },
];

export const CAREERS = [
  { title: "Customs broker", team: "Customs", type: "Full-time · Dili", blurb: "Prepare import and export declarations and work with customs officers at the port and airport." },
  { title: "Operations coordinator", team: "Operations", type: "Full-time · Dili", blurb: "Book vessels and flights, update tracking milestones and keep customers informed." },
  { title: "Truck driver (Class C)", team: "Road", type: "Full-time · Dili", blurb: "Container haulage from Dili port and deliveries to the municipalities." },
  { title: "Sales executive", team: "Sales", type: "Full-time · Dili", blurb: "Grow accounts with importers, NGOs and contractors across Timor-Leste." },
];
