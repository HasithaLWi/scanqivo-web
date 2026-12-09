import { UpdateRequest } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import { buildManagedUser, mapAdminErrorResponse } from '@/lib/apiHelpers';
import {
  AdminAuthError,
  getAdminAuth,
  getAdminDb,
  verifyAdminRequest,
} from '@/lib/firebaseAdmin';
import { deleteUserStorageFolder } from '@/lib/supabaseAdmin';
import { UpdateUserPayload, UserProfileDoc } from '@/types/user';

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ uid: string }> }
) {
  try {
    const admin = await verifyAdminRequest(req);
    const { uid } = await ctx.params;

    const body = (await req.json()) as UpdateUserPayload;
    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    if (uid === admin.uid && body.status === 'suspended') {
      throw new AdminAuthError('You cannot suspend your own active admin account.', 400);
    }

    const authUpdates: UpdateRequest = {};
    const firestoreUpdates: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (body.name !== undefined) {
      const cleanName = body.name.trim();
      if (!cleanName) {
        return NextResponse.json({ error: 'Name cannot be empty.' }, { status: 400 });
      }
      authUpdates.displayName = cleanName;
      firestoreUpdates.name = cleanName;
    }

    if (body.email !== undefined) {
      const cleanEmail = body.email.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
      }
      authUpdates.email = cleanEmail;
      firestoreUpdates.email = cleanEmail;
    }

    if (body.password !== undefined && body.password !== '') {
      if (body.password.length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      authUpdates.password = body.password;
    }

    if (body.stockAccess !== undefined) {
      if (
        body.stockAccess !== 'pending' &&
        body.stockAccess !== 'approved' &&
        body.stockAccess !== 'rejected'
      ) {
        return NextResponse.json(
          { error: 'Invalid stock access status.' },
          { status: 400 }
        );
      }
      firestoreUpdates.stockAccess = body.stockAccess;
    }

    if (body.productLimit !== undefined) {
      if (body.productLimit !== null) {
        const limitNum = Number(body.productLimit);
        if (!Number.isInteger(limitNum) || limitNum < 0) {
          return NextResponse.json(
            { error: 'Product limit must be 0 or higher, or null for unlimited.' },
            { status: 400 }
          );
        }
        firestoreUpdates.productLimit = limitNum;
      } else {
        firestoreUpdates.productLimit = null;
      }
    }

    if (body.status !== undefined) {
      if (body.status !== 'active' && body.status !== 'suspended') {
        return NextResponse.json({ error: 'Invalid account status.' }, { status: 400 });
      }
      authUpdates.disabled = body.status === 'suspended';
      firestoreUpdates.status = body.status;
    }

    const updatedAuth =
      Object.keys(authUpdates).length > 0
        ? await adminAuth.updateUser(uid, authUpdates)
        : await adminAuth.getUser(uid);

    if (body.status === 'suspended') {
      await adminAuth.revokeRefreshTokens(uid);
    }

    const userRef = adminDb.doc(`users/${uid}`);
    await userRef.set(
      {
        uid,
        role: 'owner',
        ...firestoreUpdates,
      },
      { merge: true }
    );

    const freshSnap = await userRef.get();
    const user = await buildManagedUser(
      updatedAuth,
      freshSnap.data() as Partial<UserProfileDoc> | undefined
    );

    return NextResponse.json({ user });
  } catch (err) {
    return mapAdminErrorResponse(err);
  }
}

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ uid: string }> }
) {
  try {
    const admin = await verifyAdminRequest(req);
    const { uid } = await ctx.params;

    if (uid === admin.uid) {
      throw new AdminAuthError(
        'You cannot suspend or eliminate your own active admin account.',
        400
      );
    }

    const url = new URL(req.url);
    const mode = url.searchParams.get('mode') === 'soft' ? 'soft' : 'eliminate';

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    if (mode === 'soft') {
      await adminAuth.updateUser(uid, { disabled: true });
      await adminAuth.revokeRefreshTokens(uid);
      await adminDb.doc(`users/${uid}`).set(
        {
          uid,
          status: 'suspended',
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      return NextResponse.json({ ok: true, mode: 'soft', uid });
    }

    const storageResult = await deleteUserStorageFolder(uid);
    await adminDb.recursiveDelete(adminDb.doc(`users/${uid}`));

    try {
      await adminAuth.deleteUser(uid);
    } catch (authErr) {
      const code = (authErr as { code?: string })?.code;
      if (code !== 'auth/user-not-found') {
        throw authErr;
      }
    }

    return NextResponse.json({
      ok: true,
      mode: 'eliminate',
      uid,
      storageRemovedCount: storageResult.removedCount,
      storageSkipped: storageResult.skipped,
    });
  } catch (err) {
    return mapAdminErrorResponse(err);
  }
}
