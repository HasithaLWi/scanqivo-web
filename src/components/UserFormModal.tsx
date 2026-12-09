'use client';

import { FormEvent, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  CreateUserPayload,
  ManagedUser,
  StockAccessStatus,
  UpdateUserPayload,
} from '@/types/user';

interface UserFormModalProps {
  mode: 'create' | 'edit';
  initialUser?: ManagedUser | null;
  onClose: () => void;
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>;
}

export function UserFormModal({
  mode,
  initialUser,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const isCreate = mode === 'create';

  const [name, setName] = useState(initialUser?.name ?? '');
  const [email, setEmail] = useState(initialUser?.email ?? '');
  const [password, setPassword] = useState('');
  const [stockAccess, setStockAccess] = useState<StockAccessStatus>(
    initialUser?.stockAccess ?? 'approved'
  );
  const [unlimited, setUnlimited] = useState(
    isCreate ? false : initialUser?.productLimit === null
  );
  const [productLimit, setProductLimit] = useState(
    isCreate
      ? '25'
      : initialUser?.productLimit !== null && initialUser?.productLimit !== undefined
        ? String(initialUser.productLimit)
        : '25'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Valid email is required.');
      return;
    }
    if (isCreate && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!isCreate && password && password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    let parsedLimit: number | null = null;
    if (!unlimited) {
      const n = Number(productLimit);
      if (!Number.isInteger(n) || n < 0) {
        setError('Product limit must be a whole number (0 or higher).');
        return;
      }
      parsedLimit = n;
    }

    setSubmitting(true);
    try {
      if (isCreate) {
        await onSubmit({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          stockAccess,
          productLimit: parsedLimit,
        });
      } else {
        const updatePayload: UpdateUserPayload = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          stockAccess,
          productLimit: parsedLimit,
        };
        if (password) {
          updatePayload.password = password;
        }
        await onSubmit(updatePayload);
      }
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Unable to save user.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isCreate ? 'Add New User' : 'Edit User'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Kasun Perera"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              {isCreate ? 'Initial Password' : 'Reset Password (Optional)'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isCreate ? 'Minimum 6 characters' : 'Leave blank to keep current'}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Stock Manager Access
            </label>
            <select
              value={stockAccess}
              onChange={(e) => setStockAccess(e.target.value as StockAccessStatus)}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600"
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
              <option value="rejected">Declined</option>
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-slate-700">
                Product Limit
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={unlimited}
                  onChange={(e) => setUnlimited(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                Unlimited
              </label>
            </div>

            {!unlimited ? (
              <input
                type="number"
                min={0}
                value={productLimit}
                onChange={(e) => setProductLimit(e.target.value)}
                className="mt-2.5 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600"
              />
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                User can store an unlimited number of products.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{isCreate ? 'Create User' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
