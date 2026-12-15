import type { User } from "@/db/schema";
import type { UserDto } from "@/shared/types";

/** Pretvara red iz baze u DTO, bez heša lozinke. */
export function toUserDto(u: User): UserDto {
  return {
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    role: u.role,
    isBlocked: u.isBlocked,
    createdAt: u.createdAt.toISOString(),
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  };
}

export type IdParams = { params: Promise<{ id: string }> };
