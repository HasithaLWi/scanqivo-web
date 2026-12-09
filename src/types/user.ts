export type AccountStatus = 'active' | 'suspended';
export type StockAccessStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfileDoc {
  uid: string;
  name: string;
  email: string;
  role?: 'owner';
  photoURL?: string | null;
  status?: AccountStatus;
  stockAccess?: StockAccessStatus;
  productLimit?: number | null;
  productCount?: number;
  isAdmin?: boolean;
}

export interface ManagedUser {
  uid: string;
  name: string;
  email: string;
  disabled: boolean;
  status: AccountStatus;
  stockAccess: StockAccessStatus;
  productLimit: number | null;
  productCount: number;
  isAdmin: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  stockAccess: StockAccessStatus;
  productLimit: number | null;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  stockAccess?: StockAccessStatus;
  productLimit?: number | null;
  status?: AccountStatus;
}
