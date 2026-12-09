import { FieldValue } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import {
  buildManagedUser,
  mapAdminErrorResponse,
  normalizeStockAccess,
} from '@/lib/apiHelpers';
import { getAdminAuth, getAdminDb, verifyAdminRequest } from '@/lib/firebaseAdmin';
import { CreateUserPayload, UserProfileDoc } from '@/types/user';

export async function GET(req: Request) {
  try {
    await verifyAdminRequest(req);

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    const authUsers = [];
    let nextPageToken: string | undefined;
    do {
      const batch = await adminAuth.listUsers(1000, nextPageToken);
      authUsers.push(...batch.users);
      nextPageToken = batch.pageToken;
    } while (nextPageToken);

    const profileSnap = await adminDb.collection('users').get();
    const profileMap = new Map<string, Partial<UserProfileDoc>>();
    for (const docItem of profileSnap.docs) {
      profileMap.set(docItem.id, docItem.data() as Partial<UserProfileDoc>);
    }

    const users = await Promise.all(
      authUsers.map((authUser) => buildManagedUser(authUser, profileMap.get(authUser.uid)))
    );

    users.sort((a, b) => {
      const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
      const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
      return tb - ta;
    });

    return NextResponse.json({ users });
  } catch (err) {
    return mapAdminErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await verifyAdminRequest(req);

    const body = (await req.json()) as Partial<CreateUserPayload>;
    const name = body.name?.trim() || '';
    const email = body.email?.trim().toLowerCase() || '';
    const password = body.password || '';
    const stockAccess = normalizeStockAccess(body.stockAccess ?? 'approved');
    const productLimit =
      body.productLimit === null || body.productLimit === undefined
        ? null
        : Number(body.productLimit);

    if (!name) {
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 });
    }
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (
      productLimit !== null &&
      (!Number.isInteger(productLimit) || productLimit < 0)
    ) {
      return NextResponse.json(
        { error: 'Product limit must be 0 or higher, or left empty for unlimited.' },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();

    const createdAuth = await adminAuth.createUser({
      email,
      password,
      displayName: name,
      disabled: false,
    });

    const profileData: UserProfileDoc = {
      uid: createdAuth.uid,
      name,
      email,
      role: 'owner',
      photoURL: null,
      status: 'active',
      stockAccess,
      productLimit,
      productCount: 0,
    };

    try {
      await adminDb.doc(`users/${createdAuth.uid}`).set({
        ...profileData,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (writeErr) {
      await adminAuth.deleteUser(createdAuth.uid).catch(() => undefined);
      throw writeErr;
    }

    const user = await buildManagedUser(createdAuth, profileData);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return mapAdminErrorResponse(err);
  }
}
