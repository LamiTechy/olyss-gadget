"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ImagePlus, Plus, Trash2, Upload } from "lucide-react";
import { saveProduct, type ProductPayload } from "@/app/admin/actions";
import {
  ghostBtnClass,
  smallInputClass,
  smallLabelClass,
  submitClass,
} from "@/components/admin/ui";
import { uploadImage } from "@/lib/upload-client";
import { slugify } from "@/lib/utils";

export type ProductFormCategory = { id: string; name: string };

export type ProductFormInitial = {
  id: string | null;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  condition: ProductPayload["condition"];
  summary: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  stock: number;
  lowStockAt: number;
  warrantyMonths: number;
  featured: boolean;
  justDropped: boolean;
  archived: boolean;
  tags: string[];
  keySpecs: string[];
  images: { url: string; alt: string }[];
  specs: { group: string; items: { label: string; value: string }[] }[];
  variants: {
    storage: string | null;
    ram: string | null;
    colour: string | null;
    price: number;
    compareAtPrice: number | null;
    stock: number;
  }[];
  batteryHealth: number | null;
  networkLock: string;
  accountLock: string;
  inspection: { label: string; status: "pass" | "note" }[];
};

type VariantRow = {
  storage: string;
  ram: string;
  colour: string;
  price: string;
  compareAtPrice: string;
  stock: string;
};

type SpecRow = { group: string; lines: string };

const toInt = (value: string, fallback = 0) => {
  const cleaned = value.replace(/[^\d]/g, "");
  if (!cleaned) return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
};

const toNullableInt = (value: string): number | null => {
  const cleaned = value.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

function specsToRows(specs: ProductFormInitial["specs"]): SpecRow[] {
  const rows = specs.map((group) => ({
    group: group.group,
    lines: group.items.map((item) => `${item.label}: ${item.value}`).join("\n"),
  }));
  return rows.length ? rows : [];
}

function linesToSpecs(rows: SpecRow[]) {
  return rows
    .map((row) => ({
      group: row.group.trim(),
      items: row.lines
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const idx = line.indexOf(":");
          const label = idx === -1 ? line : line.slice(0, idx).trim();
          const value = idx === -1 ? "" : line.slice(idx + 1).trim();
          return { label, value };
        })
        .filter((item) => item.label && item.value),
    }))
    .filter((group) => group.group && group.items.length > 0);
}

export function ProductForm({
  categories,
  initial,
}: {
  categories: ProductFormCategory[];
  initial: ProductFormInitial;
}) {
  const isNew = !initial.id;

  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [brand, setBrand] = useState(initial.brand);
  const [categoryId, setCategoryId] = useState(
    initial.categoryId || categories[0]?.id || ""
  );
  const [condition, setCondition] = useState(initial.condition);
  const [summary, setSummary] = useState(initial.summary);
  const [description, setDescription] = useState(initial.description);

  const [price, setPrice] = useState(initial.price ? String(initial.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    initial.compareAtPrice ? String(initial.compareAtPrice) : ""
  );
  const [costPrice, setCostPrice] = useState(
    initial.costPrice ? String(initial.costPrice) : ""
  );
  const [stock, setStock] = useState(String(initial.stock));
  const [lowStockAt, setLowStockAt] = useState(String(initial.lowStockAt));
  const [warrantyMonths, setWarrantyMonths] = useState(String(initial.warrantyMonths));

  const [featured, setFeatured] = useState(initial.featured);
  const [justDropped, setJustDropped] = useState(initial.justDropped);
  const [archived, setArchived] = useState(initial.archived);
  const [tagsText, setTagsText] = useState(initial.tags.join(", "));
  const [keySpecsText, setKeySpecsText] = useState(initial.keySpecs.join("\n"));

  const [images, setImages] = useState(initial.images.map((i) => ({ ...i })));
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  const [variants, setVariants] = useState<VariantRow[]>(
    initial.variants.map((v) => ({
      storage: v.storage ?? "",
      ram: v.ram ?? "",
      colour: v.colour ?? "",
      price: String(v.price),
      compareAtPrice: v.compareAtPrice ? String(v.compareAtPrice) : "",
      stock: String(v.stock),
    }))
  );

  const [specs, setSpecs] = useState<SpecRow[]>(specsToRows(initial.specs));

  const [batteryHealth, setBatteryHealth] = useState(
    initial.batteryHealth != null ? String(initial.batteryHealth) : ""
  );
  const [networkLock, setNetworkLock] = useState(initial.networkLock);
  const [accountLock, setAccountLock] = useState(initial.accountLock);
  const [inspectionText, setInspectionText] = useState(
    initial.inspection.map((line) => `${line.label} | ${line.status}`).join("\n")
  );

  const payload: ProductPayload = useMemo(() => {
    const variantPayload = variants.map((v) => ({
      storage: v.storage.trim() || null,
      ram: v.ram.trim() || null,
      colour: v.colour.trim() || null,
      price: toInt(v.price, toInt(price, 0)),
      compareAtPrice: toNullableInt(v.compareAtPrice),
      stock: toInt(v.stock, 0),
    }));
    return {
      id: initial.id,
      slug: slugify(slug || name) || "product",
      name: name.trim(),
      brand: brand.trim(),
      categoryId,
      condition,
      summary: summary.trim(),
      description: description.trim(),
      price: toInt(price, 0),
      compareAtPrice: toNullableInt(compareAtPrice),
      costPrice: toNullableInt(costPrice),
      stock: toInt(stock, 0),
      lowStockAt: toInt(lowStockAt, 3),
      warrantyMonths: toInt(warrantyMonths, 0),
      featured,
      justDropped,
      archived,
      tags: tagsText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      keySpecs: keySpecsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      images: images
        .map((image) => ({ url: image.url.trim(), alt: image.alt.trim() }))
        .filter((image) => image.url),
      specs: linesToSpecs(specs),
      variants: variantPayload,
      batteryHealth: toNullableInt(batteryHealth),
      networkLock: networkLock.trim(),
      accountLock: accountLock.trim(),
      inspection: inspectionText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [labelPart, statusPart] = line.split("|");
          return {
            label: (labelPart ?? "").trim(),
            status: (statusPart ?? "").trim().toLowerCase() === "note" ? ("note" as const) : ("pass" as const),
          };
        })
        .filter((line) => line.label),
    };
  }, [
    initial.id, slug, name, brand, categoryId, condition, summary, description, price,
    compareAtPrice, costPrice, stock, lowStockAt, warrantyMonths, featured, justDropped,
    archived, tagsText, keySpecsText, images, specs, variants, batteryHealth, networkLock,
    accountLock, inspectionText,
  ]);

  async function onUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadNote(null);
    for (const file of Array.from(files)) {
      const result = await uploadImage(file, "product");
      if (result.ok) {
        setImages((list) => [...list, { url: result.url, alt: "" }]);
      } else {
        setUploadNote(result.error);
      }
    }
    setUploading(false);
  }

  const totalVariantStock = variants.reduce((sum, v) => sum + toInt(v.stock, 0), 0);

  return (
    <form action={saveProduct} className="space-y-5">
      <input type="hidden" name="payload" value={JSON.stringify(payload)} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          All products
        </Link>
        <button type="submit" className={submitClass}>
          {isNew ? "Create product" : "Save changes"}
        </button>
      </div>

      {/* Basics */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-ink">Basics</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className={smallLabelClass}>Product name *</span>
            <input
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (isNew && !slugTouched) setSlug(slugify(e.target.value));
              }}
              className={`${smallInputClass} mt-1`}
              placeholder="e.g. iPhone 15 Pro Max"
            />
          </label>
          <label>
            <span className={smallLabelClass}>Slug *</span>
            <input
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugTouched(true);
              }}
              onBlur={(e) => setSlug(slugify(e.target.value))}
              className={`${smallInputClass} mt-1 font-mono`}
              placeholder="apple-iphone-15-pro-max"
            />
          </label>
          <label>
            <span className={smallLabelClass}>Brand *</span>
            <input required value={brand} onChange={(e) => setBrand(e.target.value)} className={`${smallInputClass} mt-1`} placeholder="Apple" />
          </label>
          <label>
            <span className={smallLabelClass}>Category *</span>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${smallInputClass} mt-1`}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={smallLabelClass}>Condition *</span>
            <select value={condition} onChange={(e) => setCondition(e.target.value as ProductPayload["condition"])} className={`${smallInputClass} mt-1`}>
              <option value="new">Brand new</option>
              <option value="uk_used">UK used</option>
              <option value="refurbished">Refurbished</option>
              <option value="open_box">Open box</option>
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className={smallLabelClass}>Summary</span>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} className={`${smallInputClass} mt-1 h-auto py-2`} placeholder="One or two sentences shown at the top of the product page." />
          </label>
          <label className="sm:col-span-2">
            <span className={smallLabelClass}>Description</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={`${smallInputClass} mt-1 h-auto py-2`} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2 font-semibold text-ink">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Featured
          </label>
          <label className="flex items-center gap-2 font-semibold text-ink">
            <input type="checkbox" checked={justDropped} onChange={(e) => setJustDropped(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Just dropped
          </label>
          <label className="flex items-center gap-2 font-semibold text-ink">
            <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            Archived (hidden from shop)
          </label>
        </div>
      </section>

      {/* Pricing */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-ink">Price, stock &amp; warranty</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <label>
            <span className={smallLabelClass}>Price (₦) *</span>
            <input required inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className={`${smallInputClass} tnum mt-1`} placeholder="1850000" />
          </label>
          <label>
            <span className={smallLabelClass}>Was price (₦)</span>
            <input inputMode="numeric" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} className={`${smallInputClass} tnum mt-1`} placeholder="Optional" />
          </label>
          <label>
            <span className={smallLabelClass}>Cost price (₦, internal)</span>
            <input inputMode="numeric" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className={`${smallInputClass} tnum mt-1`} placeholder="Optional" />
          </label>
          <label>
            <span className={smallLabelClass}>Stock {variants.length > 0 ? "(from variants)" : "*"}</span>
            <input
              inputMode="numeric"
              value={variants.length > 0 ? String(totalVariantStock) : stock}
              disabled={variants.length > 0}
              onChange={(e) => setStock(e.target.value)}
              className={`${smallInputClass} tnum mt-1 disabled:opacity-60`}
            />
          </label>
          <label>
            <span className={smallLabelClass}>Low stock alert at</span>
            <input inputMode="numeric" value={lowStockAt} onChange={(e) => setLowStockAt(e.target.value)} className={`${smallInputClass} tnum mt-1`} />
          </label>
          <label>
            <span className={smallLabelClass}>Warranty (months)</span>
            <input inputMode="numeric" value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} className={`${smallInputClass} tnum mt-1`} />
          </label>
          <label className="sm:col-span-3">
            <span className={smallLabelClass}>Tags (comma separated — drive home rails: iphones, samsung, uk-used, budget, audio, smartwatches, photos, gaming, on-sale)</span>
            <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} className={`${smallInputClass} mt-1`} placeholder="featured, iphones, just-dropped" />
          </label>
          <label className="sm:col-span-3">
            <span className={smallLabelClass}>Key specs (one per line)</span>
            <textarea value={keySpecsText} onChange={(e) => setKeySpecsText(e.target.value)} rows={3} className={`${smallInputClass} mt-1 h-auto py-2`} />
          </label>
        </div>
      </section>

      {/* Images */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">Images</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`${ghostBtnClass} ${uploading ? "opacity-60" : ""}`}>
              <Upload className="h-4 w-4" aria-hidden />
              {uploading ? "Uploading…" : "Upload to R2"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                multiple
                className="sr-only"
                disabled={uploading}
                onChange={(e) => void onUpload(e.target.files)}
              />
            </label>
            <button
              type="button"
              onClick={() => setImages((list) => [...list, { url: "", alt: "" }])}
              className={ghostBtnClass}
            >
              <ImagePlus className="h-4 w-4" aria-hidden />
              Add image URL
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs text-ink-3">
          The first image is the main product photo. Uploads use Cloudflare R2 when configured; otherwise paste an image URL (for example /products/…).
        </p>
        {uploadNote && <p className="mt-1.5 text-xs font-semibold text-warning">{uploadNote}</p>}
        <div className="mt-3 space-y-2">
          {images.map((image, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sunken">
                {image.url && <Image src={image.url} alt="" fill sizes="48px" className="object-cover" unoptimized={!image.url.startsWith("/")} />}
              </span>
              <input
                value={image.url}
                onChange={(e) =>
                  setImages((list) => list.map((im, i) => (i === index ? { ...im, url: e.target.value } : im)))
                }
                placeholder="Image URL (https://… or /products/…)"
                className={smallInputClass}
                aria-label={`Image ${index + 1} URL`}
              />
              <input
                value={image.alt}
                onChange={(e) =>
                  setImages((list) => list.map((im, i) => (i === index ? { ...im, alt: e.target.value } : im)))
                }
                placeholder="Alt text"
                className={`${smallInputClass} max-w-[180px]`}
                aria-label={`Image ${index + 1} alt text`}
              />
              <button
                type="button"
                onClick={() => setImages((list) => list.filter((_, i) => i !== index))}
                aria-label={`Remove image ${index + 1}`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-3 transition hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          {images.length === 0 && (
            <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-ink-3">
              No images yet. Add at least one so the product card looks right.
            </p>
          )}
        </div>
      </section>

      {/* Variants */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Variants</h2>
            <p className="text-xs text-ink-3">
              Storage × RAM × colour. Each variant has its own price and stock. Leave empty for a single standard option.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setVariants((list) => [
                ...list,
                { storage: "", ram: "", colour: "", price, compareAtPrice, stock: "0" },
              ])
            }
            className={ghostBtnClass}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add variant
          </button>
        </div>
        {variants.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-[0.68rem] font-bold uppercase tracking-wider text-ink-3">
                  <th className="pb-1.5 pr-2">Storage</th>
                  <th className="pb-1.5 pr-2">RAM</th>
                  <th className="pb-1.5 pr-2">Colour</th>
                  <th className="pb-1.5 pr-2">Price (₦)</th>
                  <th className="pb-1.5 pr-2">Was price (₦)</th>
                  <th className="pb-1.5 pr-2">Stock</th>
                  <th className="pb-1.5" />
                </tr>
              </thead>
              <tbody>
                {variants.map((variant, index) => (
                  <tr key={index}>
                    <td className="py-1 pr-2">
                      <input value={variant.storage} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, storage: e.target.value } : v)))} placeholder="256GB" className={smallInputClass} aria-label={`Variant ${index + 1} storage`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input value={variant.ram} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, ram: e.target.value } : v)))} placeholder="8GB" className={smallInputClass} aria-label={`Variant ${index + 1} RAM`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input value={variant.colour} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, colour: e.target.value } : v)))} placeholder="Natural Titanium" className={smallInputClass} aria-label={`Variant ${index + 1} colour`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input inputMode="numeric" value={variant.price} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, price: e.target.value } : v)))} className={`${smallInputClass} tnum`} aria-label={`Variant ${index + 1} price`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input inputMode="numeric" value={variant.compareAtPrice} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, compareAtPrice: e.target.value } : v)))} className={`${smallInputClass} tnum`} aria-label={`Variant ${index + 1} was price`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input inputMode="numeric" value={variant.stock} onChange={(e) => setVariants((l) => l.map((v, i) => (i === index ? { ...v, stock: e.target.value } : v)))} className={`${smallInputClass} tnum`} aria-label={`Variant ${index + 1} stock`} />
                    </td>
                    <td className="py-1">
                      <button type="button" onClick={() => setVariants((l) => l.filter((_, i) => i !== index))} aria-label={`Remove variant ${index + 1}`} className="grid h-9 w-9 place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger">
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Specs */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Specs table</h2>
            <p className="text-xs text-ink-3">
              Groups such as Display, Performance, Camera, Battery and charging, Connectivity. One “Label: Value” per line.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSpecs((list) => [...list, { group: "", lines: "" }])}
            className={ghostBtnClass}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add group
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {specs.map((row, index) => (
            <div key={index} className="rounded-xl border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <input
                  value={row.group}
                  onChange={(e) => setSpecs((l) => l.map((s, i) => (i === index ? { ...s, group: e.target.value } : s)))}
                  placeholder="Group name (e.g. Display)"
                  className={smallInputClass}
                  aria-label={`Spec group ${index + 1} name`}
                />
                <button type="button" onClick={() => setSpecs((l) => l.filter((_, i) => i !== index))} aria-label={`Remove spec group ${index + 1}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <textarea
                value={row.lines}
                onChange={(e) => setSpecs((l) => l.map((s, i) => (i === index ? { ...s, lines: e.target.value } : s)))}
                rows={4}
                placeholder={"Size: 6.7-inch\nType: Super Retina XDR"}
                className={`${smallInputClass} mt-2 h-auto py-2 font-mono text-xs`}
                aria-label={`Spec group ${index + 1} rows`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Used-device trust */}
      <section className="rounded-2xl border border-line bg-raised p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold text-ink">Condition &amp; trust (used devices)</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <label>
            <span className={smallLabelClass}>Battery health (%)</span>
            <input inputMode="numeric" value={batteryHealth} onChange={(e) => setBatteryHealth(e.target.value)} className={`${smallInputClass} tnum mt-1`} placeholder="e.g. 92" />
          </label>
          <label>
            <span className={smallLabelClass}>Network lock</span>
            <input value={networkLock} onChange={(e) => setNetworkLock(e.target.value)} className={`${smallInputClass} mt-1`} placeholder="e.g. Unlocked — works on all networks" />
          </label>
          <label>
            <span className={smallLabelClass}>Account lock</span>
            <input value={accountLock} onChange={(e) => setAccountLock(e.target.value)} className={`${smallInputClass} mt-1`} placeholder="e.g. iCloud signed out" />
          </label>
          <label className="sm:col-span-3">
            <span className={smallLabelClass}>Inspection checklist (one per line: “Screen — no dead pixels | pass” or “| note”)</span>
            <textarea value={inspectionText} onChange={(e) => setInspectionText(e.target.value)} rows={5} className={`${smallInputClass} mt-1 h-auto py-2`} />
          </label>
        </div>
      </section>

      <div className="flex items-center justify-end gap-2">
        <Link href="/admin/products" className={ghostBtnClass}>
          Cancel
        </Link>
        <button type="submit" className={submitClass}>
          {isNew ? "Create product" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
