"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bell, MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { useUI } from "@/lib/store/ui";
import { deliveryZones } from "@/lib/site";

export function SignOutButton() {
  return (
    <Button
      variant="outline"
      onClick={() => void signOut({ callbackUrl: "/" })}
    >
      Sign out
    </Button>
  );
}

/* ------------------------------------------------------------------ */
/* Web push toggle                                                    */
/* ------------------------------------------------------------------ */

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

export function PushToggle() {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (
        typeof window === "undefined" ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        return;
      }
      setSupported(true);
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (!cancelled) setSubscribed(Boolean(sub));
      } catch {
        /* ignore */
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!supported) {
    return (
      <p className="text-xs text-ink-3">
        Push notifications are not supported on this browser or device.
      </p>
    );
  }

  async function enable() {
    setMessage(null);
    if (!vapid) {
      setMessage("Push notifications are not configured on this store yet.");
      return;
    }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Notification permission was not granted.");
        return;
      }
      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapid),
      });
      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setMessage(data?.error ?? "Could not save your subscription.");
        return;
      }
      setSubscribed(true);
      setMessage("Push notifications are on — order updates and price drops land here.");
    } catch {
      setMessage("Could not turn on notifications. Check browser settings and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => null);
        await sub.unsubscribe();
      }
      setSubscribed(false);
      setMessage("Push notifications are off.");
    } catch {
      setMessage("Could not turn off notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={subscribed ? "secondary" : "primary"}
          size="sm"
          onClick={() => void (subscribed ? disable() : enable())}
          loading={busy}
        >
          <Bell className="h-4 w-4" aria-hidden />
          {subscribed ? "Turn off notifications" : "Turn on notifications"}
        </Button>
        <span className="text-xs text-ink-3">
          {subscribed ? "On for this device" : "Off"}
        </span>
      </div>
      {message && (
        <p role="status" className="mt-2 text-xs font-medium text-ink-2">
          {message}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Saved addresses                                                    */
/* ------------------------------------------------------------------ */

export type AccountAddress = {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  zone: string | null;
  phone: string | null;
  isDefault: boolean;
};

export function AddressManager({ initial }: { initial: AccountAddress[] }) {
  const router = useRouter();
  const toast = useUI((s) => s.toast);
  const [addresses, setAddresses] = useState(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    label: "Home",
    line1: "",
    line2: "",
    city: "",
    state: "Lagos",
    zone: deliveryZones[1].id as string,
    phone: "",
    isDefault: initial.length === 0,
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function addAddress(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        address?: AccountAddress;
        error?: string;
      } | null;
      if (!res.ok || !data?.ok || !data.address) {
        setError(data?.error ?? "Could not save the address");
        return;
      }
      setAddresses((list) => [
        ...list.map((a) => (data.address!.isDefault ? { ...a, isDefault: false } : a)),
        data.address!,
      ]);
      setOpen(false);
      setForm((f) => ({ ...f, line1: "", line2: "", city: "", phone: "" }));
      toast({ message: "Address saved", tone: "success" });
      router.refresh();
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((list) => list.filter((a) => a.id !== id));
      router.refresh();
    } else {
      toast({ message: "Could not remove the address", tone: "error" });
    }
  }

  return (
    <div>
      {addresses.length === 0 ? (
        <p className="text-sm text-ink-2">
          No saved addresses yet. Add one and we&apos;ll fill it in at checkout.
        </p>
      ) : (
        <ul className="space-y-2">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-ink">
                  {address.label}
                  {address.isDefault && (
                    <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wide text-accent">
                      Default
                    </span>
                  )}
                </p>
                <p className="text-ink-2">
                  {[address.line1, address.line2, address.city, address.state]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {address.phone && <p className="text-xs text-ink-3">{address.phone}</p>}
              </div>
              <button
                type="button"
                onClick={() => void remove(address.id)}
                aria-label={`Remove ${address.label} address`}
                className="rounded-lg p-1.5 text-ink-3 transition hover:bg-danger-soft hover:text-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <form onSubmit={addAddress} className="mt-4 space-y-3 rounded-xl border border-line bg-surface p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Label" htmlFor="addr-label">
              <Select id="addr-label" value={form.label} onChange={(e) => update("label", e.target.value)}>
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <Field label="Phone" htmlFor="addr-phone">
              <Input id="addr-phone" type="tel" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="0803 000 4411" />
            </Field>
            <Field label="Street address" htmlFor="addr-line1" required className="sm:col-span-2">
              <Input id="addr-line1" required value={form.line1} onChange={(e) => update("line1", e.target.value)} placeholder="12B Admiralty Way" />
            </Field>
            <Field label="Landmark / estate" htmlFor="addr-line2">
              <Input id="addr-line2" value={form.line2} onChange={(e) => update("line2", e.target.value)} placeholder="Optional" />
            </Field>
            <Field label="City / area" htmlFor="addr-city" required>
              <Input id="addr-city" required value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="Lekki" />
            </Field>
            <Field label="State" htmlFor="addr-state" required>
              <Input id="addr-state" required value={form.state} onChange={(e) => update("state", e.target.value)} />
            </Field>
            <Field label="Delivery zone" htmlFor="addr-zone">
              <Select id="addr-zone" value={form.zone} onChange={(e) => update("zone", e.target.value)}>
                {deliveryZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => update("isDefault", e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Use as my default address
          </label>
          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy}>
              Save address
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Add address
        </Button>
      )}
    </div>
  );
}
