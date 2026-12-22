'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

export function AdminLoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }
      window.location.assign('/admin');
    } catch {
      setError('Network error signing in.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-[#292020] via-[#3A2B2B] to-[#1D1616] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#4E3C3C] bg-[#FFF9F5] p-8 shadow-2xl sm:p-10">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4D5D5] text-[#292020]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-serif-luxury text-2xl font-semibold tracking-[0.16em] text-[#292020]">
            LUMIÈRE
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#965C59]">
            ADMINISTRATION PORTAL
          </p>
          <h1 className="mt-4 font-serif-luxury text-2xl font-semibold text-[#292020]">
            Authorized Staff Sign In
          </h1>
          <p className="mt-1 text-xs text-[#6B5757]">
            Protected storefront management, catalog, orders, and CMS settings.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#FDA29B] bg-[#FEF3F2] px-4 py-3 text-xs font-medium text-[#B42318]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
              Admin Email
            </label>
            <input
              id="admin-email"
              name="lumiere_staff_email"
              type="email"
              required
              autoComplete="section-admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="luxury-input"
            />
          </div>

          <div>
            <label htmlFor="admin-pw" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5D4B4B]">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-pw"
                name="lumiere_staff_secret"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="section-admin current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="luxury-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                aria-pressed={showPw}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#6B5757] hover:bg-[#FBF0F0]"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-luxury-dark w-full">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Verifying Session...' : 'Sign In to Dashboard'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
