'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import type { FooterPolicyLink, HomepageContent, OpeningHour, StoreSettings } from '@/lib/types';

export function SiteFooter({
  settings,
  homepage,
  openingHours,
}: {
  settings: StoreSettings;
  homepage: HomepageContent;
  openingHours: OpeningHour[];
}) {
  const [activePolicy, setActivePolicy] = useState<FooterPolicyLink | null>(null);
  const policyDialogRef = useRef<HTMLDialogElement>(null);

  const openPolicy = (p: FooterPolicyLink) => {
    setActivePolicy(p);
    policyDialogRef.current?.showModal();
  };

  return (
    <footer className="mt-auto border-t border-[#EEDBDB] bg-[#292020] text-[#FFF9F5]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand Info */}
        <div>
          <div className="flex flex-col leading-none">
            <span className="font-serif-luxury text-2xl font-semibold tracking-[0.16em] text-white">
              {settings.store_name.replace(/makeup/i, '').trim() || 'LUMIÈRE'}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.34em] text-[#E9B7B8]">
              MAKEUP
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#E4D3D3]">
            {homepage.footer_tagline}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#513E3E] px-3 py-1.5 text-xs text-[#F4D5D5] transition hover:border-[#E9B7B8] hover:bg-[#3A2D2D]"
              >
                Instagram
              </a>
            )}
            {settings.facebook_url && (
              <a
                href={settings.facebook_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#513E3E] px-3 py-1.5 text-xs text-[#F4D5D5] transition hover:border-[#E9B7B8] hover:bg-[#3A2D2D]"
              >
                Facebook
              </a>
            )}
            {settings.tiktok_url && (
              <a
                href={settings.tiktok_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#513E3E] px-3 py-1.5 text-xs text-[#F4D5D5] transition hover:border-[#E9B7B8] hover:bg-[#3A2D2D]"
              >
                TikTok
              </a>
            )}
            {settings.youtube_url && (
              <a
                href={settings.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-[#513E3E] px-3 py-1.5 text-xs text-[#F4D5D5] transition hover:border-[#E9B7B8] hover:bg-[#3A2D2D]"
              >
                YouTube
              </a>
            )}
          </div>
        </div>

        {/* Customer Support & Policies */}
        <div>
          <h2 className="font-serif-luxury text-lg font-semibold text-[#F4D5D5]">
            Customer Care & Policies
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-[#E4D3D3]">
            <li>
              <Link href="/shop" className="hover:text-white">
                Shop All Cosmetics
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white">
                About Lumière
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact Beauty Concierge
              </Link>
            </li>
            <li>
              <Link href="/reviews" className="hover:text-white">
                Submit Product Feedback
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white">
                My Orders & Account
              </Link>
            </li>
            {homepage.footer_policies.map((pol) => (
              <li key={pol.slug}>
                <button
                  type="button"
                  onClick={() => openPolicy(pol)}
                  className="text-left text-[#E4D3D3] underline decoration-[#6B5454] underline-offset-4 hover:text-white"
                >
                  {pol.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact & Store Location */}
        <div>
          <h2 className="font-serif-luxury text-lg font-semibold text-[#F4D5D5]">
            Boutique & Contact
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-[#E4D3D3]">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E9B7B8]" aria-hidden="true" />
              <div>
                <p>{settings.address}</p>
                <p className="text-xs text-[#C7B3B3]">{settings.city}</p>
                {settings.google_maps_url && (
                  <a
                    href={settings.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#E9B7B8] hover:underline"
                  >
                    Open in Google Maps <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#E9B7B8]" aria-hidden="true" />
              <a href={`tel:${settings.contact_number.replace(/\s+/g, '')}`} className="hover:text-white">
                {settings.contact_number}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="h-4 w-4 shrink-0 text-[#E9B7B8]" aria-hidden="true" />
              <a
                href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                WhatsApp: {settings.whatsapp_number}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#E9B7B8]" aria-hidden="true" />
              <a href={`mailto:${settings.email}`} className="hover:text-white">
                {settings.email}
              </a>
            </li>
          </ul>
        </div>

        {/* Store Opening Hours */}
        <div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#E9B7B8]" aria-hidden="true" />
            <h2 className="font-serif-luxury text-lg font-semibold text-[#F4D5D5]">
              Opening Hours
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#C7B3B3]">Timezone: {settings.timezone} (PKT)</p>
          <dl className="mt-3 space-y-1.5 text-xs">
            {openingHours.map((h) => (
              <div
                key={h.day_name}
                className="flex items-center justify-between border-b border-[#3A2E2E] pb-1"
              >
                <dt className="font-medium text-[#F4D5D5]">{h.day_name}</dt>
                <dd className={h.is_closed ? 'font-semibold text-[#E9B7B8]' : 'text-[#E4D3D3]'}>
                  {h.is_closed ? 'CLOSED' : `${h.open_time} – ${h.close_time}`}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="border-t border-[#3A2E2E] px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] text-center text-xs text-[#C7B3B3]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.store_name}. All rights reserved.
          </p>
          <p>
            Prices in {settings.currency_code} ({settings.currency_symbol}) • Cash on Delivery & Secure Online Checkout
          </p>
        </div>
      </div>

      {/* Policy Modal */}
      <dialog
        ref={policyDialogRef}
        aria-labelledby="policy-dialog-title"
        closedby="any"
        onClose={() => setActivePolicy(null)}
        className="w-full max-w-lg"
      >
        {activePolicy && (
          <div className="p-6">
            <div className="flex items-center justify-between border-b border-[#F1DFDF] pb-3">
              <h1 id="policy-dialog-title" className="font-serif-luxury text-2xl font-semibold text-[#292020]">
                {activePolicy.label}
              </h1>
              <button
                type="button"
                onClick={() => policyDialogRef.current?.close()}
                aria-label="Close policy dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FBF0F0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#4E3E3E]">{activePolicy.content}</p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => policyDialogRef.current?.close()}
                className="btn-luxury-dark"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </footer>
  );
}
