import type { ComponentProps } from "react";
import {
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  Monitor,
  Package,
  Smartphone,
  Tablet,
  Watch,
  type LucideIcon,
} from "lucide-react";

/** Category icon names stored in the DB → lucide components. */
const categoryIcons: Record<string, LucideIcon> = {
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  Monitor,
  Package,
  Smartphone,
  Tablet,
  Watch,
};

export function CategoryIcon({
  name,
  ...props
}: { name: string } & ComponentProps<LucideIcon>) {
  const Icon = categoryIcons[name] ?? Package;
  return <Icon {...props} />;
}
