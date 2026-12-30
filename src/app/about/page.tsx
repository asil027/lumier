import Link from 'next/link';
import { Award, HeartHandshake, Leaf, Sparkles } from 'lucide-react';
import { getStoreBundle } from '@/lib/queries';
import { StorefrontShell } from '@/components/StorefrontShell';

export const dynamic = 'force-dynamic';

export default function AboutPage() {
  const { settings, openingHours, homepage, categories } = getStoreBundle();

  return (
    <StorefrontShell
      settings={settings}
      homepage={homepage}
      openingHours={openingHours}
      categories={categories}
    >
      <section className="bg-gradient-to-b from-[#F9E3E3] to-[#FFF9F5] px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#965C59]">
              Our Philosophy
            </p>
            <h1 className="mt-3 font-serif-luxury text-[clamp(2rem,1.4rem+2.5vw,3rem)] font-semibold leading-tight text-[#292020]">
              {homepage.about_heading}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#4E3E3E]">
              {homepage.about_body}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-luxury-dark">
                Explore Our Formulas
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#B77B78] bg-white px-6 text-sm font-semibold text-[#292020] hover:bg-[#FBF0F0]"
              >
                Visit Our Boutique
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-[#EEDBDB] shadow-lg">
              <img
                src={homepage.hero_image_url || '/images/hero-lumiere.jpg'}
                alt="Lumière Makeup luxury beauty story"
                className="aspect-[4/3] w-full object-cover object-right"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              title: 'True-to-Tone Pigments',
              desc: 'Engineered for warm, olive, neutral, and deep undertones without grey cast.',
            },
            {
              icon: Leaf,
              title: 'Skin-Loving Botanicals',
              desc: 'Infused with damask rosewater, hyaluronic acid, squalane, and vitamin E.',
            },
            {
              icon: Award,
              title: '16-Hour Climate Wear',
              desc: 'Tested for humidity and long celebrations across Pakistan.',
            },
            {
              icon: HeartHandshake,
              title: '100% Cruelty-Free',
              desc: 'Vegan-friendly bristles and ethically formulated luxury cosmetics.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#F1DFDF] bg-white p-6 shadow-xs"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FBF0F0] text-[#965C59]">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-serif-luxury text-xl font-semibold text-[#292020]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm text-[#6B5757]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </StorefrontShell>
  );
}
