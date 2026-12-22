'use client';

import React, { useRef, useState } from 'react';
import { CheckCircle2, Play, Sparkles } from 'lucide-react';
import type { HomepageContent } from '@/lib/types';
import { isYouTubeOrVimeo } from '@/lib/format';

export function VideoShowcase({ homepage }: { homepage: HomepageContent }) {
  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const mediaInfo = isYouTubeOrVimeo(homepage.video_url);

  const handleStart = () => {
    setIsPlayingInline(true);
    setTimeout(() => {
      videoRef.current?.play().catch(() => {
        // user can press native controls
      });
    }, 60);
  };

  return (
    <section
      aria-labelledby="video-showcase-heading"
      className="relative overflow-hidden bg-[#292020] text-[#FFF9F5]"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        {/* Left Editorial Column */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5B4545] bg-[#362A2A] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4D5D5]">
            <Sparkles className="h-3.5 w-3.5 text-[#E9B7B8]" aria-hidden="true" />
            Makeup Transformation Film
          </span>

          <h2
            id="video-showcase-heading"
            className="mt-4 font-serif-luxury text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-[2.75rem]"
          >
            {homepage.video_heading}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#E4D3D3] sm:text-base">
            {homepage.video_subheading}
          </p>

          {homepage.video_highlights.length > 0 && (
            <ul className="mt-6 space-y-2.5 text-sm text-[#F4D5D5]">
              {homepage.video_highlights.map((step, idx) => (
                <li key={idx} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E9B7B8]" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}

          {!isPlayingInline && (
            <button
              type="button"
              onClick={handleStart}
              className="mt-7 inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-[#E9B7B8] px-6 py-3 text-sm font-semibold text-[#292020] shadow-lg transition hover:bg-[#F4D5D5]"
            >
              <Play className="h-4 w-4 fill-[#292020]" aria-hidden="true" />
              Watch Full Application
            </button>
          )}
        </div>

        {/* Right Real Video Player */}
        <div className="lg:col-span-7">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#4E3C3C] bg-[#1A1313] shadow-2xl">
            {mediaInfo.type === 'direct' ? (
              <>
                <video
                  ref={videoRef}
                  src={mediaInfo.embedUrl}
                  poster={homepage.video_poster_url || '/images/video-poster.jpg'}
                  controls
                  playsInline
                  preload="metadata"
                  width={1280}
                  height={720}
                  className="h-full w-full object-cover"
                  onPlay={() => setIsPlayingInline(true)}
                >
                  Your browser does not support embedded HTML5 video.
                </video>
                {!isPlayingInline && (
                  <button
                    type="button"
                    onClick={handleStart}
                    aria-label="Play makeup application video"
                    className="group absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/45 via-transparent to-black/15 transition hover:bg-black/35"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/60 bg-[#FFF9F5]/90 text-[#292020] shadow-2xl transition group-hover:scale-110">
                      <Play className="ml-0.5 h-7 w-7 fill-[#292020]" aria-hidden="true" />
                    </span>
                  </button>
                )}
              </>
            ) : (
              <iframe
                src={mediaInfo.embedUrl}
                title={homepage.video_heading}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
