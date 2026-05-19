import { UserRole } from './user';

export interface DocumentFolder {
  id: string;
  name: string;
  parentId: string | null;
  commissionId?: string;
  allowedRoles: UserRole[];
}

export interface DocumentFile {
  id: string;
  folderId: string;
  name: string;
  size: number;
  type: string;
  uploadedBy: string;
  createdAt: string;
}
