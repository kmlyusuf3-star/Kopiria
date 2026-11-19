export type Role = "ADMIN" | "CASHIER";

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}