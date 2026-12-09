import { UserRecord } from 'firebase-admin/auth';
import { NextResponse } from 'next/server';
import { AdminAuthError, getAdminDb } from '@/lib/firebaseAdmin';
import {
  AccountStatus,
  ManagedUser,
  StockAccessStatus,
  UserProfileDoc,
} from '@/types/user';

export function mapAdminErrorResponse(err: unknown): NextResponse {
  if (err instanceof AdminAuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }

  const fbErr = err as { code?: string; message?: string };
  switch (fbErr?.code) {
    case 'auth/email-already-exists':
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    case 'auth/invalid-email':
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    case 'auth/invalid-password':
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    case 'auth/user-not-found':
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    default:
      console.error('Admin API error:', err);
      return NextResponse.json(
        { error: fbErr?.message || 'Unexpected server error.' },
        { status: 500 }
      );
  }
}

export function normalizeStockAccess(value: unknown): StockAccessStatus {
  if (value === 'approved' || value === 'rejected' || value === 'pending') {
    return value;
  }
  return 'pending';
}

export function normalizeStatus(value: unknown, disabled: boolean): AccountStatus {
  if (value === 'suspended' || disabled) return 'suspended';
  return 'active';
}

export async function buildManagedUser(
  authUser: UserRecord,
  docData?: Partial<UserProfileDoc>
): Promise<ManagedUser> {
  let productCount =
    typeof docData?.productCount === 'number' ? docData.productCount : null;

  if (productCount === null) {
    try {
      const countSnap = await getAdminDb()
        .collection(`users/${authUser.uid}/products`)
        .count()
        .get();
      productCount = countSnap.data().count;
    } catch {
      productCount = 0;
    }
  }

  return {
    uid: authUser.uid,
    name: docData?.name?.trim() || authUser.displayName || 'Unnamed User',
    email: authUser.email || docData?.email || '',
    disabled: authUser.disabled,
    status: normalizeStatus(docData?.status, authUser.disabled),
    stockAccess: normalizeStockAccess(docData?.stockAccess),
    productLimit:
      typeof docData?.productLimit === 'number' ? docData.productLimit : null,
    productCount,
    isAdmin: docData?.isAdmin === true,
    createdAt: authUser.metadata.creationTime ?? null,
    lastSignInAt: authUser.metadata.lastSignInTime ?? null,
  };
}
