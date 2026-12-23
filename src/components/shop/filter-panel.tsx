import Link from "next/link";
import { Check } from "lucide-react";
import { CategoryIcon } from "@/components/icons";
import {
  defaultSort,
  shopHref,
  type ShopParams,
} from "@/components/shop/url";
import { conditionLabel, cn } from "@/lib/utils";
import type { CategoryTile, FacetResult } from "@/lib/catalogue";

function FilterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-ink-3">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ToggleRow({
  active,
  href,
  label,
  count,
  icon,
}: {
  active: boolean;
  href: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition",
        active
          ? "bg-accent-soft font-semibold text-accent"
          : "text-ink-2 hover:bg-sunken hover:text-ink"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid h-4 w-4 shrink-0 place-items-center rounded border",
          active
            ? "border-accent bg-accent text-accent-contrast"
            : "border-line-strong bg-raised"
        )}
      >
        {active && <Check className="h-3 w-3" />}
      </span>
      {icon}
      <span className="truncate">{label}</span>
      {count != null && (
        <span className="tnum ml-auto text-xs text-ink-3">{count}</span>
      )}
    </Link>
  );
}

function toggleValue(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

const BATTERY_OPTIONS = [95, 90, 85];

export function FilterPanel({
  params,
  categories,
  facets,
}: {
  params: ShopParams;
  categories: CategoryTile[];
  facets: FacetResult;
}) {
  const total = categories.reduce((sum, c) => sum + c.count, 0);
  const preserve: Partial<ShopParams> = { page: 1 };

  return (
    <div className="flex flex-col gap-5">
      <FilterGroup title="Category">
        <div className="flex flex-col gap-0.5">
          <ToggleRow
            active={!params.category}
            href={shopHref(params, { category: "", ...preserve })}
            label="All gadgets"
            count={total}
          />
          {categories.map((cat) => (
            <ToggleRow
              key={cat.slug}
              active={params.category === cat.slug}
              href={shopHref(params, {
                category: params.category === cat.slug ? "" : cat.slug,
                ...preserve,
              })}
              label={cat.name}
              count={cat.count}
              icon={
                <CategoryIcon
                  name={cat.icon}
                  className="h-4 w-4 shrink-0 text-ink-3"
                />
              }
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Offers & availability">
        <div className="flex flex-col gap-0.5">
          <ToggleRow
            active={params.inStock}
            href={shopHref(params, { inStock: !params.inStock, ...preserve })}
            label="In stock only"
          />
          <ToggleRow
            active={params.onSale}
            href={shopHref(params, { onSale: !params.onSale, ...preserve })}
            label="On sale"
          />
          <ToggleRow
            active={params.warranty}
            href={shopHref(params, { warranty: !params.warranty, ...preserve })}
            label="Warranty available"
          />
        </div>
      </FilterGroup>

      <FilterGroup title="Brand">
        <div className="flex flex-col gap-0.5">
          {facets.brands.map((brand) => (
            <ToggleRow
              key={brand.value}
              active={params.brands.includes(brand.value)}
              href={shopHref(params, {
                brands: toggleValue(params.brands, brand.value),
                ...preserve,
              })}
              label={brand.value}
              count={brand.count}
            />
          ))}
          {facets.brands.length === 0 && (
            <p className="px-2 text-xs text-ink-3">No brands in this view</p>
          )}
        </div>
      </FilterGroup>

      <FilterGroup title="Condition">
        <div className="flex flex-col gap-0.5">
          {facets.conditions.map((cond) => (
            <ToggleRow
              key={cond.value}
              active={params.conditions.includes(cond.value)}
              href={shopHref(params, {
                conditions: toggleValue(params.conditions, cond.value) as ShopParams["conditions"],
                ...preserve,
              })}
              label={conditionLabel(cond.value)}
              count={cond.count}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Price">
        <form
          action="/shop"
          method="get"
          className="flex flex-col gap-2"
        >
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.category && (
            <input type="hidden" name="category" value={params.category} />
          )}
          {params.brands.length > 0 && (
            <input type="hidden" name="brand" value={params.brands.join(",")} />
          )}
          {params.conditions.length > 0 && (
            <input
              type="hidden"
              name="condition"
              value={params.conditions.join(",")}
            />
          )}
          {params.storage.length > 0 && (
            <input type="hidden" name="storage" value={params.storage.join(",")} />
          )}
          {params.ram.length > 0 && (
            <input type="hidden" name="ram" value={params.ram.join(",")} />
          )}
          {params.colour.length > 0 && (
            <input type="hidden" name="colour" value={params.colour.join(",")} />
          )}
          {params.minBattery != null && (
            <input type="hidden" name="battery" value={String(params.minBattery)} />
          )}
          {params.inStock && <input type="hidden" name="instock" value="1" />}
          {params.onSale && <input type="hidden" name="sale" value="1" />}
          {params.warranty && <input type="hidden" name="warranty" value="1" />}
          {params.sort !== defaultSort(params.q) && (
            <input type="hidden" name="sort" value={params.sort} />
          )}
          <div className="flex items-center gap-2">
            <input
              name="min"
              inputMode="numeric"
              placeholder={`Min ${facets.price.min > 0 ? `₦${facets.price.min.toLocaleString("en-NG")}` : ""}`}
              defaultValue={params.min ?? ""}
              aria-label="Minimum price"
              className="tnum h-9 w-full min-w-0 rounded-lg border border-line bg-raised px-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
            <span className="text-ink-3">–</span>
            <input
              name="max"
              inputMode="numeric"
              placeholder={`Max ${facets.price.max > 0 ? `₦${facets.price.max.toLocaleString("en-NG")}` : ""}`}
              defaultValue={params.max ?? ""}
              aria-label="Maximum price"
              className="tnum h-9 w-full min-w-0 rounded-lg border border-line bg-raised px-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="h-9 flex-1 rounded-lg bg-accent px-3 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong active:scale-[0.98]"
            >
              Apply
            </button>
            {(params.min != null || params.max != null) && (
              <Link
                href={shopHref(params, { min: undefined, max: undefined, ...preserve })}
                className="text-xs font-semibold text-accent hover:underline"
              >
                Clear
              </Link>
            )}
          </div>
        </form>
      </FilterGroup>

      {facets.storage.length > 0 && (
        <FilterGroup title="Storage">
          <div className="flex flex-col gap-0.5">
            {facets.storage.slice(0, 8).map((item) => (
              <ToggleRow
                key={item.value}
                active={params.storage.includes(item.value)}
                href={shopHref(params, {
                  storage: toggleValue(params.storage, item.value),
                  ...preserve,
                })}
                label={item.value}
                count={item.count}
              />
            ))}
          </div>
        </FilterGroup>
      )}

      {facets.ram.length > 0 && (
        <FilterGroup title="RAM">
          <div className="flex flex-col gap-0.5">
            {facets.ram.slice(0, 6).map((item) => (
              <ToggleRow
                key={item.value}
                active={params.ram.includes(item.value)}
                href={shopHref(params, {
                  ram: toggleValue(params.ram, item.value),
                  ...preserve,
                })}
                label={item.value}
                count={item.count}
              />
            ))}
          </div>
        </FilterGroup>
      )}

      {facets.colour.length > 0 && (
        <FilterGroup title="Colour">
          <div className="flex flex-col gap-0.5">
            {facets.colour.slice(0, 10).map((item) => (
              <ToggleRow
                key={item.value}
                active={params.colour.includes(item.value)}
                href={shopHref(params, {
                  colour: toggleValue(params.colour, item.value),
                  ...preserve,
                })}
                label={item.value}
                count={item.count}
              />
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="Battery health (used)">
        <div className="flex flex-wrap gap-1.5">
          {BATTERY_OPTIONS.map((min) => {
            const active = params.minBattery === min;
            return (
              <Link
                key={min}
                href={shopHref(params, {
                  minBattery: active ? undefined : min,
                  ...preserve,
                })}
                aria-pressed={active}
                className={cn(
                  "tnum rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line bg-sunken text-ink-2 hover:border-line-strong hover:text-ink"
                )}
              >
                {min}% +
              </Link>
            );
          })}
        </div>
        <p className="mt-1.5 px-0.5 text-[0.68rem] leading-snug text-ink-3">
          Only used phones and refurbished units report battery health.
        </p>
      </FilterGroup>
    </div>
  );
}
