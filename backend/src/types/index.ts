import { Role } from "@prisma/client";

export interface JwtUserPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
}