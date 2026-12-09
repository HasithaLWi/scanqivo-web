import fs from 'node:fs';
import path from 'node:path';
import {
  App,
  ServiceAccount,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { Firestore, getFirestore } from 'firebase-admin/firestore';

export class AdminAuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function stripOuterQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizeParsedServiceAccount(jsonText: string): ServiceAccount {
  let parsed: ServiceAccount & {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  try {
    parsed = JSON.parse(jsonText) as typeof parsed;
  } catch {
    throw new AdminAuthError(
      'Invalid Firebase Service Account JSON. Download the full key file from Firebase Console → Project Settings → Service Accounts → Generate new private key.',
      500
    );
  }

  const projectId = parsed.project_id || parsed.projectId;
  const clientEmail = parsed.client_email || parsed.clientEmail;
  const privateKey = parsed.private_key || parsed.privateKey;

  if (!projectId || !clientEmail || !privateKey) {
    throw new AdminAuthError(
      'Firebase Service Account JSON is missing project_id, client_email, or private_key.',
      500
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, '\n'),
  };
}

function resolveServiceAccountFilePath(filePath: string): string {
  return path.isAbsolute(filePath)
    ? filePath
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath);
}

function loadServiceAccountFromFile(filePath: string): ServiceAccount {
  const resolved = resolveServiceAccountFilePath(filePath);
  if (!fs.existsSync(/*turbopackIgnore: true*/ resolved)) {
    throw new AdminAuthError(`Service account file not found at: ${resolved}`, 500);
  }
  return normalizeParsedServiceAccount(
    fs.readFileSync(/*turbopackIgnore: true*/ resolved, 'utf8')
  );
}

function parseServiceAccountFromEnv(): ServiceAccount {
  const keyPath = stripOuterQuotes(process.env.FIREBASE_SERVICE_ACCOUNT_PATH || '');
  const raw = stripOuterQuotes(process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '');
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (keyPath) {
    const resolved = resolveServiceAccountFilePath(keyPath);
    if (fs.existsSync(/*turbopackIgnore: true*/ resolved)) {
      return loadServiceAccountFromFile(resolved);
    }
    const hasInlineFallback = Boolean(raw || (projectId && clientEmail && privateKey));
    if (!hasInlineFallback) {
      throw new AdminAuthError(`Service account file not found at: ${resolved}`, 500);
    }
  }

  if (raw) {
    if (raw.toLowerCase().endsWith('.json')) {
      return loadServiceAccountFromFile(raw);
    }

    if (raw.startsWith('{')) {
      return normalizeParsedServiceAccount(raw);
    }

    const decoded = Buffer.from(raw.replace(/\s+/g, ''), 'base64')
      .toString('utf8')
      .trim();
    if (!decoded.startsWith('{')) {
      throw new AdminAuthError(
        'FIREBASE_SERVICE_ACCOUNT_KEY is not valid Service Account JSON or base64 JSON. Use FIREBASE_SERVICE_ACCOUNT_PATH=./your-key.json or paste the full Service Account JSON.',
        500
      );
    }
    return normalizeParsedServiceAccount(decoded);
  }

  if (!projectId || !clientEmail || !privateKey) {
    throw new AdminAuthError(
      'Server Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_KEY in .env.local.',
      500
    );
  }

  return { projectId, clientEmail, privateKey };
}

let cachedApp: App | null = null;

function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  if (getApps().length > 0) {
    cachedApp = getApps()[0];
    return cachedApp;
  }
  const credential = cert(parseServiceAccountFromEnv());
  cachedApp = initializeApp({ credential });
  return cachedApp;
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}

export async function verifyAdminRequest(
  req: Request
): Promise<{ uid: string; email: string | null }> {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    throw new AdminAuthError('Missing authorization token.', 401);
  }

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  let decodedUid: string;
  let decodedEmail: string | null;
  try {
    const decoded = await adminAuth.verifyIdToken(token, true);
    decodedUid = decoded.uid;
    decodedEmail = decoded.email ?? null;
  } catch {
    throw new AdminAuthError('Invalid or expired session. Please sign in again.', 401);
  }

  const userSnap = await adminDb.doc(`users/${decodedUid}`).get();
  const data = userSnap.data() as { isAdmin?: unknown; status?: unknown } | undefined;

  if (!userSnap.exists || data?.isAdmin !== true || data?.status === 'suspended') {
    throw new AdminAuthError('Administrator access is required.', 403);
  }

  return { uid: decodedUid, email: decodedEmail };
}
