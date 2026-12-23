import type { Metadata } from "next";
import { Clock, Camera, Mail, MapPin, MessageCircle, Music2, Phone } from "lucide-react";
import { PageHeader } from "@/components/content/page-header";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact Olyss Gadget in Lagos — WhatsApp, phone, email, Instagram, TikTok, store address and opening hours at ${site.contact.address}.`,
  alternates: { canonical: "/contact" },
};

const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(site.contact.address)}&output=embed`;

export default function ContactPage() {
  const wa = whatsappLink(site.contact.whatsapp, `Hi ${site.shortName}, I have a question.`);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-12">
      <PageHeader
        eyebrow="Contact"
        title="Talk to a real person"
        intro="Questions about a gadget, your order or a trade-in? Message us on WhatsApp — it is the fastest way to reach the team."
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success-soft p-4 transition hover:brightness-95"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-success text-white">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block font-display text-base font-bold text-ink">WhatsApp</span>
              <span className="block text-sm text-ink-2">{site.contact.phone}</span>
            </span>
          </a>

          <a
            href={`tel:+${site.contact.phoneRaw}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-raised p-4 transition hover:border-accent"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Phone className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block font-display text-base font-bold text-ink">Call us</span>
              <span className="block text-sm text-ink-2">{site.contact.phone}</span>
            </span>
          </a>

          <a
            href={`mailto:${site.contact.email}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-raised p-4 transition hover:border-accent"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Mail className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block font-display text-base font-bold text-ink">Email</span>
              <span className="block text-sm text-ink-2">{site.contact.email}</span>
            </span>
          </a>

          <div className="flex gap-2">
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-raised text-sm font-semibold text-ink transition hover:bg-sunken"
            >
              <Camera className="h-4 w-4" aria-hidden />
              Instagram
            </a>
            <a
              href={site.social.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-raised text-sm font-semibold text-ink transition hover:bg-sunken"
            >
              <Music2 className="h-4 w-4" aria-hidden />
              TikTok
            </a>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-raised p-4">
            <p className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <MapPin className="h-4 w-4 text-accent" aria-hidden />
              Store address
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              {site.contact.address}
              <br />
              {site.contact.addressLine2}
            </p>
            <a
              href={site.contact.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-semibold text-accent hover:underline"
            >
              Get directions →
            </a>
          </div>

          <div className="rounded-2xl border border-line bg-raised p-4">
            <p className="flex items-center gap-2 font-display text-base font-bold text-ink">
              <Clock className="h-4 w-4 text-accent" aria-hidden />
              Opening hours
            </p>
            <dl className="mt-2 space-y-1.5 text-sm">
              {site.contact.hours.map((h) => (
                <div key={h.day} className="flex justify-between gap-4">
                  <dt className="text-ink-2">{h.day}</dt>
                  <dd className="font-semibold text-ink">{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-sunken">
        <iframe
          title="Olyss Gadget store location map"
          src={mapEmbed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-72 w-full border-0"
        />
      </div>
    </div>
  );
}
