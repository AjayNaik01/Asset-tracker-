export interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  permissions?: string[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Location {
  _id: string;
  name: string;
  type: string;
  parentId: string | null;
  children?: Location[];
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Asset {
  _id: string;
  name: string;
  model: string;
  serialNo: string;
  category: string;
  status: string;
  qrCode: string;
  location: Location | { _id: string; name: string } | string;
  createdBy?: User | { _id: string; name: string } | string;
  assignedTo?: User | { _id: string; name: string } | string;
  lastScannedAt?: string;
  lastTransaction?: Transaction;
  createdAt: string;
  updatedAt?: string;
}

export interface Transaction {
  _id: string;
  asset: string | Asset;
  user: User | { _id: string; name: string };
  fromLocation?: Location | { _id: string; name: string };
  toLocation?: Location | { _id: string; name: string };
  assignee?: User | { _id: string; name: string };
  type: 'check-in' | 'check-out' | 'move' | 'audit';
  scanMethod?: 'qr' | 'barcode';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password?: string;
}
