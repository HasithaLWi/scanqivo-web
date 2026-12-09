'use client';

import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Download,
  MonitorSmartphone,
  Package,
  QrCode,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { useWebAuth } from '@/context/WebAuthContext';
import { ApkReleaseInfo } from '@/lib/githubRelease';

export function DownloadPortal({ release }: { release: ApkReleaseInfo }) {
  const { user, profile, isAdmin, loading } = useWebAuth();

  const displayName =
    profile?.name?.trim() || user?.displayName?.trim() || user?.email || 'User';

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      {!loading && user ? (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-white px-5 py-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Signed In
              </p>
              <p className="text-base font-bold text-slate-900">{displayName}</p>
            </div>
          </div>

          {isAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166534]"
            >
              <ShieldCheck className="h-4 w-4" />
              Open User Management
            </Link>
          ) : null}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-[#14532D] via-[#15803D] to-[#16A34A] p-6 text-white shadow-lg sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-[1.35fr_0.85fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-50 backdrop-blur">
              <Smartphone className="h-3.5 w-3.5" />
              <span>Android APK • {release.version}</span>
              {release.sizeLabel ? <span>• {release.sizeLabel}</span> : null}
            </div>

            <div className="mt-5 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-md">
                <Image
                  src="/scanqivo-logo.png"
                  alt="Scanqivo App Icon"
                  width={56}
                  height={56}
                  className="h-full w-full rounded-xl object-contain"
                  priority
                />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Scanqivo for Android
                </h1>
                <p className="mt-1 text-sm text-emerald-100 sm:text-base">
                  Smart mobile stock management, QR &amp; Barcode Studio, and wireless Desktop POS scanning.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href={release.apkUrl}
                target={release.isDirectApk ? undefined : '_blank'}
                rel={release.isDirectApk ? undefined : 'noopener noreferrer'}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-base font-bold text-[#14532D] shadow-md transition hover:bg-emerald-50"
              >
                <Download className="h-5 w-5" />
                <span>Download APK</span>
              </a>

              <a
                href={release.releasePageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Release Notes
              </a>
            </div>

            <ul className="mt-6 grid gap-2 text-xs text-emerald-100 sm:grid-cols-2 sm:text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
                <span>Android 8.0+ compatible APK</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-200" />
                <span>QR Studio &amp; POS Scanner work offline</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-6 text-center text-slate-900 shadow-md">
            <QRCodeSVG value={release.apkUrl} size={172} includeMargin />
            <p className="mt-3 text-sm font-bold text-slate-900">
              Scan to Download on Phone
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Point your Android camera at this QR code to open the download directly.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Package className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Scanqivo Stock Manager
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Track products, categories, scan history, low-stock alerts, and live stock movements synced to Firebase.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <QrCode className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            QR &amp; Barcode Studio
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Scan from camera or gallery images, decode URLs &amp; Wi-Fi QRs, and generate shareable QR codes offline.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <MonitorSmartphone className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            External POS Scanner
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Turn your phone into a wireless barcode scanner and offline stocktake terminal over local shop Wi-Fi.
          </p>
        </div>
      </section>
    </main>
  );
}
