import { Check, Package, Truck, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/orders";

const FLOW: { status: OrderStatus; label: string; icon: typeof Check }[] = [
  { status: "confirmed", label: "Confirmed", icon: Check },
  { status: "packed", label: "Packed", icon: Package },
  { status: "out_for_delivery", label: "Out for delivery", icon: Truck },
  { status: "delivered", label: "Delivered", icon: Home },
];

/** Visual progress of an order: confirmed → packed → out for delivery → delivered. */
export function OrderStatusSteps({ status }: { status: OrderStatus }) {
  const currentIndex = FLOW.findIndex((s) => s.status === status);
  const stopped = status === "cancelled" || status === "refunded";

  return (
    <ol
      aria-label="Order progress"
      className="grid grid-cols-4 gap-2 rounded-2xl border border-line bg-raised p-4"
    >
      {FLOW.map((step, index) => {
        const done = !stopped && currentIndex >= index;
        const active = !stopped && currentIndex === index;
        const Icon = step.icon;
        return (
          <li
            key={step.status}
            aria-current={active ? "step" : undefined}
            className="flex flex-col items-center gap-1.5 text-center"
          >
            <span
              className={cn(
                "grid h-9 w-9 place-items-center rounded-full border transition",
                done
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-line bg-sunken text-ink-3",
                active && "ring-4 ring-accent-soft"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span
              className={cn(
                "text-[0.7rem] font-semibold leading-tight",
                done ? "text-ink" : "text-ink-3"
              )}
            >
              {step.label}
              <span className="sr-only">
                {done ? (active ? " (current)" : " (done)") : " (not yet)"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function orderProgressIndex(status: OrderStatus) {
  if (status === "pending") return -1;
  return FLOW.findIndex((s) => s.status === status);
}
