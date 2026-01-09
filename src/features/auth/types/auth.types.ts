export interface UserRole {
  id: string;
  name: string;
  permissions: string[];
}

export interface AppUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  role?: UserRole;
}
