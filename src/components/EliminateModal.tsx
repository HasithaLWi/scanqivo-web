'use client';

import { FormEvent, useState } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { ManagedUser } from '@/types/user';

interface EliminateModalProps {
  user: ManagedUser;
  onClose: () => void;
  onConfirm: (uid: string) => Promise<void>;
}

export function EliminateModal({ user, onClose, onConfirm }: EliminateModalProps) {
  const [confirmEmail, setConfirmEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matches =
    confirmEmail.trim().toLowerCase() === user.email.trim().toLowerCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!matches) return;
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(user.uid);
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Failed to eliminate account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Eliminate User &amp; Data
              </h2>
              <p className="text-xs font-medium text-red-600">
                Permanent action — cannot be undone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          This will permanently delete{' '}
          <span className="font-bold text-slate-900">{user.name}</span> ({user.email})
          across Firebase Authentication, their entire Firestore database
          (products, categories, scans, movements), and their uploaded product images.
        </p>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Type <span className="font-mono text-red-600">{user.email}</span> to confirm:
            </label>
            <input
              type="text"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={user.email}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!matches || submitting}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>Eliminate Permanently</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
