import Link from 'next/link';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';

export const dynamic = 'force-dynamic';

export default function ContactPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <section className="border-b border-[#F1DFDF] bg-gradient-to-b from-[#FBF0F0] to-[#FFF9F5] px-4 py-9 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#965C59]">
            Beauty Concierge & Boutique
          </p>
          <h1 className="mt-2 font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
            Contact {settings.store_name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#6B5757]">
            Need shade-matching advice, order assistance, or bridal kit bookings? Reach our team
            directly or visit our flagship store.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-9 sm:gap-8 sm:px-6 sm:py-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[#F1DFDF] bg-white p-5 shadow-xs sm:rounded-3xl sm:p-7">
            <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
              Store Address & Direct Channels
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-[#4E3E3E]">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#965C59]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#292020]">{settings.address}</p>
                  <p className="text-xs text-[#6B5757]">{settings.city}</p>
                  {settings.google_maps_url && (
                    <a
                      href={settings.google_maps_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#965C59] hover:underline"
                    >
                      View Location on Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-[#965C59]" aria-hidden="true" />
                <a href={`tel:${settings.contact_number.replace(/\s+/g, '')}`} className="font-medium hover:text-[#965C59]">
                  {settings.contact_number}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MessageCircle className="h-5 w-5 shrink-0 text-[#965C59]" aria-hidden="true" />
                <a
                  href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium hover:text-[#965C59]"
                >
                  WhatsApp Concierge: {settings.whatsapp_number}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-[#965C59]" aria-hidden="true" />
                <a href={`mailto:${settings.email}`} className="font-medium hover:text-[#965C59]">
                  {settings.email}
                </a>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#F5E7E7] pt-5">
              <Link href="/reviews" className="btn-luxury-rose">
                Submit Product Review
              </Link>
              <Link href="/shop" className="btn-luxury-dark">
                Browse Collection
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#F1DFDF] bg-white p-5 shadow-xs sm:rounded-3xl sm:p-7">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-[#965C59]" aria-hidden="true" />
              <h2 className="font-serif-luxury text-2xl font-semibold text-[#292020]">
                Business Opening Hours
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#6B5757]">
              Pakistan Standard Time ({settings.timezone})
            </p>

            <dl className="mt-5 divide-y divide-[#F5E7E7] text-sm">
              {openingHours.map((h) => (
                <div key={h.day_name} className="flex items-center justify-between py-3">
                  <dt className="font-semibold text-[#292020]">{h.day_name}</dt>
                  <dd
                    className={
                      h.is_closed
                        ? 'rounded-full bg-[#FEF3F2] px-3 py-0.5 text-xs font-bold text-[#B42318]'
                        : 'font-medium text-[#4E3E3E]'
                    }
                  >
                    {h.is_closed ? 'CLOSED' : `${h.open_time} – ${h.close_time}`}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
