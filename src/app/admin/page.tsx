'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Ban,
  Check,
  Edit3,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { EliminateModal } from '@/components/EliminateModal';
import { Navbar } from '@/components/Navbar';
import { UserFormModal } from '@/components/UserFormModal';
import { useWebAuth } from '@/context/WebAuthContext';
import {
  CreateUserPayload,
  ManagedUser,
  StockAccessStatus,
  UpdateUserPayload,
} from '@/types/user';

type FilterTab = 'all' | 'pending' | 'approved' | 'rejected' | 'suspended';

async function readApiJson<T extends { error?: string }>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const raw = await res.text();
  if (!raw.trim()) {
    throw new Error(`${fallbackError} (HTTP ${res.status})`);
  }
  let parsed: T;
  try {
    parsed = JSON.parse(raw) as T;
  } catch {
    throw new Error(`${fallbackError} (HTTP ${res.status})`);
  }
  if (!res.ok) {
    throw new Error(parsed.error || `${fallbackError} (HTTP ${res.status})`);
  }
  return parsed;
}

function accessBadgeClass(status: StockAccessStatus): string {
  switch (status) {
    case 'approved':
      return 'bg-emerald-100 text-emerald-800';
    case 'rejected':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-amber-100 text-amber-800';
  }
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, profile, isAdmin, loading, getIdToken } = useWebAuth();

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [fetching, setFetching] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [eliminatingUser, setEliminatingUser] = useState<ManagedUser | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  const loadUsersFromServer = useCallback(async (): Promise<ManagedUser[]> => {
    const token = await getIdToken();
    const res = await fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await readApiJson<{ users?: ManagedUser[]; error?: string }>(
      res,
      'Failed to load users.'
    );
    return json.users ?? [];
  }, [getIdToken]);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setFetching(true);
    try {
      const list = await loadUsersFromServer();
      setUsers(list);
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    } finally {
      setFetching(false);
    }
  }, [isAdmin, loadUsersFromServer]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    loadUsersFromServer()
      .then((list) => {
        if (active) setUsers(list);
      })
      .catch((err) => {
        if (active) setBanner({ type: 'error', text: (err as Error).message });
      });
    return () => {
      active = false;
    };
  }, [isAdmin, loadUsersFromServer]);

  const handleCreateUser = async (payload: CreateUserPayload | UpdateUserPayload) => {
    const token = await getIdToken();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const json = await readApiJson<{ user?: ManagedUser; error?: string }>(
      res,
      'Unable to create user.'
    );
    if (!json.user) {
      throw new Error('Unable to create user.');
    }
    setUsers((prev) => [json.user!, ...prev]);
    setBanner({ type: 'success', text: `Created user ${json.user.email}.` });
  };

  const handleUpdateUser = async (
    uid: string,
    payload: UpdateUserPayload,
    successMsg?: string
  ) => {
    setBusyUid(uid);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await readApiJson<{ user?: ManagedUser; error?: string }>(
        res,
        'Unable to update user.'
      );
      if (!json.user) {
        throw new Error('Unable to update user.');
      }
      setUsers((prev) => prev.map((u) => (u.uid === uid ? json.user! : u)));
      setBanner({
        type: 'success',
        text: successMsg || `Updated ${json.user.email}.`,
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleSuspend = async (target: ManagedUser) => {
    const nextStatus = target.status === 'suspended' ? 'active' : 'suspended';
    const actionLabel = nextStatus === 'suspended' ? 'Suspend' : 'Reactivate';
    if (!window.confirm(`${actionLabel} ${target.name} (${target.email})?`)) {
      return;
    }
    try {
      await handleUpdateUser(
        target.uid,
        { status: nextStatus },
        `${target.email} is now ${nextStatus}.`
      );
    } catch (err) {
      setBanner({ type: 'error', text: (err as Error).message });
    }
  };

  const handleEliminate = async (uid: string) => {
    const token = await getIdToken();
    const res = await fetch(`/api/admin/users/${uid}?mode=eliminate`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await readApiJson<{
      ok?: boolean;
      error?: string;
      storageRemovedCount?: number;
      storageSkipped?: boolean;
    }>(res, 'Unable to eliminate user.');
    setUsers((prev) => prev.filter((u) => u.uid !== uid));
    setBanner({
      type: 'success',
      text: json.storageSkipped
        ? 'Account and Firestore database eliminated. (Supabase service role key not configured; storage cleanup skipped.)'
        : `Account, Firestore database, and ${json.storageRemovedCount ?? 0} stored image(s) permanently eliminated.`,
    });
  };

  const stats = useMemo(() => {
    let active = 0;
    let pending = 0;
    let suspended = 0;
    for (const u of users) {
      if (u.status === 'suspended') suspended += 1;
      else active += 1;
      if (u.stockAccess === 'pending') pending += 1;
    }
    return { total: users.length, active, pending, suspended };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'suspended' && u.status !== 'suspended') return false;
      if (filter === 'pending' && u.stockAccess !== 'pending') return false;
      if (filter === 'approved' && u.stockAccess !== 'approved') return false;
      if (filter === 'rejected' && u.stockAccess !== 'rejected') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, search, filter]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Signed in as {profile?.name || user.email}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              User management is restricted to administrator accounts.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white hover:bg-[#15803D]"
            >
              Go to Download Page
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              User Management
            </h1>
            <p className="text-sm text-slate-600">
              Approve Stock Manager accounts, manage product limits, suspend, or eliminate users.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchUsers()}
              disabled={fetching}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${fetching ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#16A34A] px-4 text-sm font-bold text-white shadow-xs hover:bg-[#15803D]"
            >
              <Plus className="h-4 w-4" />
              <span>Add User</span>
            </button>
          </div>
        </div>

        {banner ? (
          <div
            className={`mt-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Total Users</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase text-emerald-700">Active</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">{stats.active}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase text-amber-700">
              Pending Approval
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">{stats.pending}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase text-red-600">Suspended</p>
            <p className="mt-1 text-2xl font-extrabold text-red-600">{stats.suspended}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'pending', label: 'Pending Approval' },
                { key: 'approved', label: 'Approved' },
                { key: 'rejected', label: 'Declined' },
                { key: 'suspended', label: 'Suspended' },
              ] as { key: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === tab.key
                    ? 'bg-[#15803D] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 sm:w-72">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or UID..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Account</th>
                  <th className="px-4 py-3.5">Stock Manager Access</th>
                  <th className="px-4 py-3.5">Products / Limit</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fetching && users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-emerald-600" />
                      Loading users...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((item) => {
                    const isSelf = item.uid === user.uid;
                    const busy = busyUid === item.uid;
                    return (
                      <tr key={item.uid} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{item.name}</span>
                            {item.isAdmin ? (
                              <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                Admin
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500">{item.email}</p>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              item.status === 'suspended'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {item.status === 'suspended' ? 'Suspended' : 'Active'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${accessBadgeClass(
                                item.stockAccess
                              )}`}
                            >
                              {item.stockAccess === 'rejected'
                                ? 'Declined'
                                : item.stockAccess}
                            </span>

                            {item.stockAccess !== 'approved' ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleUpdateUser(
                                    item.uid,
                                    { stockAccess: 'approved' },
                                    `Approved Stock Manager for ${item.email}.`
                                  ).catch((e) =>
                                    setBanner({ type: 'error', text: (e as Error).message })
                                  )
                                }
                                title="Approve Stock Manager"
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </button>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                          {item.productCount} /{' '}
                          {item.productLimit === null ? 'Unlimited' : item.productLimit}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setEditingUser(item)}
                              title="Edit user & limits"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>

                            {!isSelf ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleToggleSuspend(item)}
                                  title={
                                    item.status === 'suspended'
                                      ? 'Reactivate user'
                                      : 'Suspend user'
                                  }
                                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                                    item.status === 'suspended'
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                  }`}
                                >
                                  {item.status === 'suspended' ? (
                                    <>
                                      <Play className="h-3.5 w-3.5" />
                                      Activate
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="h-3.5 w-3.5" />
                                      Suspend
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => setEliminatingUser(item)}
                                  title="Eliminate user, database & storage"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Eliminate
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {createOpen ? (
        <UserFormModal
          key="create-user"
          mode="create"
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreateUser}
        />
      ) : null}

      {editingUser ? (
        <UserFormModal
          key={editingUser.uid}
          mode="edit"
          initialUser={editingUser}
          onClose={() => setEditingUser(null)}
          onSubmit={(payload) => handleUpdateUser(editingUser.uid, payload)}
        />
      ) : null}

      {eliminatingUser ? (
        <EliminateModal
          key={eliminatingUser.uid}
          user={eliminatingUser}
          onClose={() => setEliminatingUser(null)}
          onConfirm={handleEliminate}
        />
      ) : null}
    </div>
  );
}
