'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock, Star } from 'lucide-react';
import type { Product } from '@/lib/types';
import { notifyCatalogChanged } from '@/lib/live-sync';

export function ReviewsClient({
  products,
  initialProductId,
}: {
  products: Product[];
  initialProductId?: number;
}) {
  const [productId, setProductId] = useState<number>(
    initialProductId || products[0]?.id || 0
  );
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          customerName,
          customerEmail,
          rating,
          title,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to submit feedback.');
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
      notifyCatalogChanged();
    } catch {
      setError('Network error submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#F1DFDF] bg-white p-8 shadow-sm sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#965C59]">
          Customer Feedback Portal
        </p>
        <h1 className="mt-2 font-serif-luxury text-3xl font-semibold text-[#292020] sm:text-4xl">
          Share Your Lumière Experience
        </h1>
        <p className="mt-2 flex items-center gap-2 text-xs text-[#6B5757]">
          <Lock className="h-3.5 w-3.5 text-[#965C59]" aria-hidden="true" />
          All submitted reviews are kept private for team moderation before optional publication.
        </p>

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-[#D4E9D8] bg-[#F4FBF5] p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#2E6F40]" aria-hidden="true" />
            <h2 className="mt-3 font-serif-luxury text-2xl font-semibold text-[#292020]">
              Thank You for Your Feedback
            </h2>
            <p className="mt-1.5 text-sm text-[#4E3E3E]">
              Your review has been saved to our database and sent to our moderation team.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setTitle('');
                  setComment('');
                  setRating(5);
                }}
                className="btn-luxury-rose"
              >
                Review Another Product
              </button>
              <Link href="/shop" className="btn-luxury-dark">
                Back to Store
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div role="alert" className="rounded-xl border border-[#FDA29B] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rev-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Your Name *
                </label>
                <input
                  id="rev-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ayesha Khan"
                  className="luxury-input"
                />
              </div>
              <div>
                <label htmlFor="rev-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                  Email (Optional, kept private)
                </label>
                <input
                  id="rev-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="ayesha@example.pk"
                  className="luxury-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rev-product" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                Select Product *
              </label>
              <select
                id="rev-product"
                required
                value={productId}
                onChange={(e) => setProductId(Number(e.target.value))}
                className="luxury-select"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                Star Rating *
              </span>
              <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    onClick={() => setRating(star)}
                    className="rounded-lg p-1.5 transition hover:scale-110"
                  >
                    <Star
                      className={`h-7 w-7 ${
                        star <= rating ? 'fill-[#D99B52] text-[#D99B52]' : 'text-[#DFC4C3]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-medium text-[#5D4B4B]">{rating} / 5</span>
              </div>
            </div>

            <div>
              <label htmlFor="rev-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                Review Headline (Optional)
              </label>
              <input
                id="rev-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Flawless finish & long wear"
                className="luxury-input"
              />
            </div>

            <div>
              <label htmlFor="rev-comment" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
                Your Review & Feedback *
              </label>
              <textarea
                id="rev-comment"
                required
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell us about shade match, texture, longevity, and packaging..."
                className="luxury-textarea"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-luxury-dark w-full">
              {submitting ? 'Submitting Review...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
