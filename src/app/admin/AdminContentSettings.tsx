'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Film, ImagePlus, Lock, Save, Store, Upload } from 'lucide-react';
import type { HomepageContent, OpeningHour, StoreSettings } from '@/lib/types';
import { notifyCatalogChanged } from '@/lib/live-sync';

export function AdminHomepagePanel({
  initialHomepage,
  onUpdated,
  notify,
}: {
  initialHomepage: HomepageContent;
  onUpdated: (next: HomepageContent) => void;
  notify: (msg: string) => void;
}) {
  const router = useRouter();
  const [hp, setHp] = useState<HomepageContent>(initialHomepage);
  const [highlightsText, setHighlightsText] = useState(
    initialHomepage.video_highlights.join('\n')
  );
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const uploadMedia = async (
    file: File,
    field: 'hero_image_url' | 'video_url' | 'video_poster_url' | 'promo_image_url'
  ) => {
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Upload failed.');
        return;
      }
      setHp((prev) => ({ ...prev, [field]: data.url }));
      notify('Media uploaded! Click Save Homepage Changes to publish.');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...hp,
        video_highlights: highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/homepage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Failed to save homepage content.');
        return;
      }
      setHp(data.homepage);
      onUpdated(data.homepage);
      notifyCatalogChanged();
      router.refresh();
      notify('Homepage content updated live on storefront!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Announcement Bar */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
            Announcement Bar
          </h2>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={hp.announcement_enabled === 1}
              onChange={(e) => setHp({ ...hp, announcement_enabled: e.target.checked ? 1 : 0 })}
              className="accent-[#B77B78]"
            />
            Show Announcement Bar
          </label>
        </div>
        <div className="mt-3">
          <label htmlFor="hp-ann" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
            Promotional Announcement Text
          </label>
          <input
            id="hp-ann"
            type="text"
            value={hp.announcement_text}
            onChange={(e) => setHp({ ...hp, announcement_text: e.target.value })}
            className="luxury-input"
          />
        </div>
      </div>

      {/* Hero Section */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
          Hero Banner Section
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hp-eyebrow" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Eyebrow Label
            </label>
            <input
              id="hp-eyebrow"
              type="text"
              value={hp.hero_eyebrow}
              onChange={(e) => setHp({ ...hp, hero_eyebrow: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-heading" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Hero Heading
            </label>
            <input
              id="hp-heading"
              type="text"
              value={hp.hero_heading}
              onChange={(e) => setHp({ ...hp, hero_heading: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-sub" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Hero Description / Subtitle
            </label>
            <input
              id="hp-sub"
              type="text"
              value={hp.hero_subtitle}
              onChange={(e) => setHp({ ...hp, hero_subtitle: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-cta" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Button Label
            </label>
            <input
              id="hp-cta"
              type="text"
              value={hp.hero_cta_text}
              onChange={(e) => setHp({ ...hp, hero_cta_text: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-cta-link" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Button Link
            </label>
            <input
              id="hp-cta-link"
              type="text"
              value={hp.hero_cta_link}
              onChange={(e) => setHp({ ...hp, hero_cta_link: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-hero-img" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Hero Model Image (URL or Upload)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="hp-hero-img"
                type="text"
                value={hp.hero_image_url}
                onChange={(e) => setHp({ ...hp, hero_image_url: e.target.value })}
                className="luxury-input flex-1"
              />
              <label className="btn-luxury-rose cursor-pointer whitespace-nowrap">
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                <span>{uploadingField === 'hero_image_url' ? 'Uploading...' : 'Upload Hero Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMedia(f, 'hero_image_url');
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Professional Makeup Model Video Section */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Film className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
          <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
            Makeup Application Video Section
          </h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hp-vid-h" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Video Section Heading
            </label>
            <input
              id="hp-vid-h"
              type="text"
              value={hp.video_heading}
              onChange={(e) => setHp({ ...hp, video_heading: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-vid-poster" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Video Poster Image
            </label>
            <div className="flex gap-2">
              <input
                id="hp-vid-poster"
                type="text"
                value={hp.video_poster_url}
                onChange={(e) => setHp({ ...hp, video_poster_url: e.target.value })}
                className="luxury-input flex-1"
              />
              <label className="btn-luxury-rose cursor-pointer">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMedia(f, 'video_poster_url');
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-vid-sub" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Video Section Description
            </label>
            <textarea
              id="hp-vid-sub"
              rows={2}
              value={hp.video_subheading}
              onChange={(e) => setHp({ ...hp, video_subheading: e.target.value })}
              className="luxury-textarea"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-vid-url" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Real Video File (Upload MP4/WebM) or YouTube/Vimeo/Direct Video URL
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="hp-vid-url"
                type="text"
                value={hp.video_url}
                onChange={(e) => setHp({ ...hp, video_url: e.target.value })}
                className="luxury-input flex-1"
              />
              <label className="btn-luxury-rose cursor-pointer whitespace-nowrap">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{uploadingField === 'video_url' ? 'Uploading Video...' : 'Upload Video (MP4/WebM)'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMedia(f, 'video_url');
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-vid-steps" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Application Highlights (One per line)
            </label>
            <textarea
              id="hp-vid-steps"
              rows={4}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              className="luxury-textarea"
            />
          </div>
        </div>
      </div>

      {/* Promotional Banner & Section Titles */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
          Promotional Banner, Sections & Footer Copy
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hp-promo-h" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Promo Banner Heading
            </label>
            <input
              id="hp-promo-h"
              type="text"
              value={hp.promo_heading}
              onChange={(e) => setHp({ ...hp, promo_heading: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-promo-img" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Promo Banner Image
            </label>
            <div className="flex gap-2">
              <input
                id="hp-promo-img"
                type="text"
                value={hp.promo_image_url}
                onChange={(e) => setHp({ ...hp, promo_image_url: e.target.value })}
                className="luxury-input flex-1"
              />
              <label className="btn-luxury-rose cursor-pointer">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadMedia(f, 'promo_image_url');
                  }}
                />
              </label>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-promo-d" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Promo Banner Description
            </label>
            <textarea
              id="hp-promo-d"
              rows={2}
              value={hp.promo_description}
              onChange={(e) => setHp({ ...hp, promo_description: e.target.value })}
              className="luxury-textarea"
            />
          </div>
          <div>
            <label htmlFor="hp-bs-t" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Bestsellers Section Title
            </label>
            <input
              id="hp-bs-t"
              type="text"
              value={hp.bestsellers_title}
              onChange={(e) => setHp({ ...hp, bestsellers_title: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="hp-na-t" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              New Arrivals Section Title
            </label>
            <input
              id="hp-na-t"
              type="text"
              value={hp.new_arrivals_title}
              onChange={(e) => setHp({ ...hp, new_arrivals_title: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="hp-footer" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Footer Brand Tagline
            </label>
            <input
              id="hp-footer"
              type="text"
              value={hp.footer_tagline}
              onChange={(e) => setHp({ ...hp, footer_tagline: e.target.value })}
              className="luxury-input"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-luxury-dark">
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Publishing Changes...' : 'Save Homepage Changes'}</span>
        </button>
      </div>
    </form>
  );
}

export function AdminSettingsPanel({
  initialSettings,
  initialHours,
  onUpdated,
  notify,
}: {
  initialSettings: StoreSettings;
  initialHours: OpeningHour[];
  onUpdated: (s: StoreSettings, h: OpeningHour[]) => void;
  notify: (msg: string) => void;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [hours, setHours] = useState<OpeningHour[]>(initialHours);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings,
          openingHours: hours,
          newAdminPassword: newPassword.length >= 8 ? newPassword : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not save settings.');
        return;
      }
      setSettings(data.settings);
      setHours(data.openingHours);
      setNewPassword('');
      onUpdated(data.settings, data.openingHours);
      notifyCatalogChanged();
      router.refresh();
      notify('Store settings & opening hours updated everywhere!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Store Info & Location */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Store className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
          <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
            Store Identity, Location & Contact
          </h2>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="st-name" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Store Name
            </label>
            <input
              id="st-name"
              type="text"
              required
              value={settings.store_name}
              onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-logo" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Custom Logo URL (Leave blank for serif wordmark)
            </label>
            <div className="flex gap-2">
              <input
                id="st-logo"
                type="text"
                value={settings.logo_url}
                onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                className="luxury-input flex-1"
              />
              <label className="btn-luxury-rose cursor-pointer">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const fd = new FormData();
                    fd.append('file', f);
                    const r = await fetch('/api/admin/upload', { method: 'POST', body: fd });
                    const d = await r.json();
                    if (r.ok && d.url) setSettings({ ...settings, logo_url: d.url });
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="st-addr" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Store Address
            </label>
            <input
              id="st-addr"
              type="text"
              required
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-city" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              City & Country
            </label>
            <input
              id="st-city"
              type="text"
              required
              value={settings.city}
              onChange={(e) => setSettings({ ...settings, city: e.target.value })}
              className="luxury-input"
            />
          </div>

          <div>
            <label htmlFor="st-phone" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Contact Number
            </label>
            <input
              id="st-phone"
              type="text"
              value={settings.contact_number}
              onChange={(e) => setSettings({ ...settings, contact_number: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-wa" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              WhatsApp Number
            </label>
            <input
              id="st-wa"
              type="text"
              value={settings.whatsapp_number}
              onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
              className="luxury-input"
            />
          </div>

          <div>
            <label htmlFor="st-email" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Store Email
            </label>
            <input
              id="st-email"
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-maps" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Google Maps Location Link
            </label>
            <input
              id="st-maps"
              type="url"
              value={settings.google_maps_url}
              onChange={(e) => setSettings({ ...settings, google_maps_url: e.target.value })}
              className="luxury-input"
            />
          </div>

          <div>
            <label htmlFor="st-ig" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Instagram URL
            </label>
            <input
              id="st-ig"
              type="url"
              value={settings.instagram_url}
              onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-fb" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Facebook URL
            </label>
            <input
              id="st-fb"
              type="url"
              value={settings.facebook_url}
              onChange={(e) => setSettings({ ...settings, facebook_url: e.target.value })}
              className="luxury-input"
            />
          </div>
        </div>
      </div>

      {/* Shipping, Currency & Payments */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
          Shipping, Currency & Checkout Controls
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="st-ship" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Shipping Charge (PKR)
            </label>
            <input
              id="st-ship"
              type="number"
              min={0}
              value={settings.shipping_charge_pkr}
              onChange={(e) =>
                setSettings({ ...settings, shipping_charge_pkr: Number(e.target.value) || 0 })
              }
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-free" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Free Shipping Threshold (PKR)
            </label>
            <input
              id="st-free"
              type="number"
              min={0}
              value={settings.free_shipping_threshold_pkr}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  free_shipping_threshold_pkr: Number(e.target.value) || 0,
                })
              }
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-curr" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Currency Code
            </label>
            <input
              id="st-curr"
              type="text"
              value={settings.currency_code}
              onChange={(e) => setSettings({ ...settings, currency_code: e.target.value })}
              className="luxury-input"
            />
          </div>
          <div>
            <label htmlFor="st-sym" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
              Currency Symbol
            </label>
            <input
              id="st-sym"
              type="text"
              value={settings.currency_symbol}
              onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
              className="luxury-input"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-sm font-medium">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.enable_online_payment === 1}
              onChange={(e) =>
                setSettings({ ...settings, enable_online_payment: e.target.checked ? 1 : 0 })
              }
              className="accent-[#B77B78]"
            />
            Enable Online Payment & Bank Transfer at Checkout
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.show_approved_reviews_on_product === 1}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  show_approved_reviews_on_product: e.target.checked ? 1 : 0,
                })
              }
              className="accent-[#B77B78]"
            />
            Show Admin-Approved Reviews on Product Detail Pages
          </label>
        </div>
      </div>

      {/* Opening Hours Editor */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
            <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
              Store Opening Hours ({settings.timezone})
            </h2>
          </div>
          <input
            type="text"
            aria-label="Timezone"
            value={settings.timezone}
            onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
            className="luxury-input !min-h-[38px] !w-44 !text-xs"
          />
        </div>
        <div className="mt-4 space-y-2.5">
          {hours.map((h, idx) => (
            <div
              key={h.day_name}
              className="grid items-center gap-3 rounded-xl border border-[#F5E7E7] bg-[#FFF9F5] p-3 sm:grid-cols-12"
            >
              <span className="font-semibold text-[#292020] sm:col-span-3">{h.day_name}</span>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  disabled={h.is_closed === 1}
                  aria-label={`${h.day_name} opening time`}
                  value={h.open_time}
                  onChange={(e) =>
                    setHours((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, open_time: e.target.value } : row))
                    )
                  }
                  className="luxury-input !min-h-[38px] !text-xs disabled:opacity-45"
                />
              </div>
              <div className="sm:col-span-3">
                <input
                  type="text"
                  disabled={h.is_closed === 1}
                  aria-label={`${h.day_name} closing time`}
                  value={h.close_time}
                  onChange={(e) =>
                    setHours((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, close_time: e.target.value } : row))
                    )
                  }
                  className="luxury-input !min-h-[38px] !text-xs disabled:opacity-45"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#B42318] sm:col-span-3">
                <input
                  type="checkbox"
                  checked={h.is_closed === 1}
                  onChange={(e) =>
                    setHours((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, is_closed: e.target.checked ? 1 : 0 } : row
                      )
                    )
                  }
                  className="accent-[#B42318]"
                />
                CLOSED
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Security Password Update */}
      <div className="rounded-2xl border border-[#EEDBDB] bg-white p-6">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
          <h2 className="font-serif-luxury text-xl font-semibold text-[#292020]">
            Update Admin Password (Optional)
          </h2>
        </div>
        <div className="mt-3 max-w-md">
          <label htmlFor="st-newpw" className="mb-1 block text-xs font-semibold text-[#5D4B4B]">
            New Password (minimum 8 characters)
          </label>
          <input
            id="st-newpw"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Leave blank to keep current password"
            className="luxury-input"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-luxury-dark">
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving Settings...' : 'Save Store Settings'}</span>
        </button>
      </div>
    </form>
  );
}
