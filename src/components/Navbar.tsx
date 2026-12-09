'use client';

import Image from 'next/image';
import Link from 'next/link';
import { LogIn, LogOut, ShieldCheck, User } from 'lucide-react';
import { useWebAuth } from '@/context/WebAuthContext';

export function Navbar() {
  const { user, profile, isAdmin, loading, logout } = useWebAuth();

  const displayName =
    profile?.name?.trim() || user?.displayName?.trim() || user?.email || 'Account';

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-xs">
            <Image
              src="/scanqivo-logo.png"
              alt="Scanqivo"
              width={36}
              height={36}
              className="h-9 w-9 object-contain"
              priority
            />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Scanqivo
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-full bg-slate-100" />
          ) : user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-900">
                <User className="h-4 w-4 text-emerald-600" />
                <span>{displayName}</span>
              </div>

              {isAdmin ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#166534]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">Manage Users</span>
                  <span className="sm:hidden">Admin</span>
                </Link>
              ) : null}

              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#15803D]"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
