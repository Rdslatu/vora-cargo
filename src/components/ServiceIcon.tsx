import {
  Anchor,
  Building2,
  Container,
  Flag,
  Landmark,
  MapPin,
  Package,
  Plane,
  RadioTower,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Tag,
  Truck,
  Upload,
  Warehouse,
  Zap,
  type LucideProps,
} from "lucide-react";

const MAP = {
  ship: Anchor,
  plane: Plane,
  truck: Truck,
  shield: ShieldCheck,
  warehouse: Warehouse,
  crane: Container,
  tag: Tag,
  upload: Upload,
  pin: MapPin,
  package: Package,
  flag: Flag,
  zap: Zap,
  bag: ShoppingBag,
  radio: RadioTower,
  landmark: Landmark,
  snow: Snowflake,
  building: Building2,
} as const;

export type IconName = keyof typeof MAP;

export function ServiceIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = MAP[name as IconName] ?? Package;
  return <Icon {...props} />;
}

/** Icon for a transport mode value (SEA_FCL, SEA_LCL, AIR, ROAD) */
export function ModeIcon({ mode, ...props }: { mode: string } & LucideProps) {
  const Icon = mode === "AIR" ? Plane : mode === "ROAD" ? Truck : mode === "SEA_LCL" ? Package : Anchor;
  return <Icon {...props} />;
}
