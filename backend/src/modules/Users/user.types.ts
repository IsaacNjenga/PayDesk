export type UserRole = "SUPER_ADMIN" | "MERCHANT" | "AUDIT";

export interface User {
  _id: string;
  firstname: string;
  lastname: string;
  businessName: string;
  email: string;
  password: string;
  avatar: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserDTO {
  firstname: string;
  lastname: string;
  businessName: string;
  email: string;
  password: string;
  avatar: string;
  role: UserRole;
  isActivated?: boolean;
}

export interface UpdateUserDTO {
  firstname?: string;
  lastname?: string;
  businessName?: string;
  email?: string;
  avatar?: string;
  role?: UserRole;
}
