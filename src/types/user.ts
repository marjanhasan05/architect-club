export enum UserRole {
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  MEMBRE = 'membre',
  AUDITEUR = 'auditeur',
  PARTENAIRES_TECHNICOPRO = 'partenaires_technicopro',
  COMITE_COPROPRIETAIRE = 'comite_coproprietaire',
}

export enum UserStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  SUSPENDED = 'suspended'
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  isPaymentValidated: boolean;
  validatedBy?: string;
  validatedAt?: string;
  city?: string;
  phone?: string;
  category?: string;
  memberSince: string;
  avatarInitials: string;
}
