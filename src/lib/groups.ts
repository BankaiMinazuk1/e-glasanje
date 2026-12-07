import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { groups, users } from "@/db/schema";
import type { SessionUser } from "./session";
import { notFound } from "./http";

export const groupColumns = {
  id: groups.id,
  name: groups.name,
  description: groups.description,
  createdAt: groups.createdAt,
  ownerId: users.id,
  ownerFirstName: users.firstName,
  ownerLastName: users.lastName,
  memberCount: sql<number>`(SELECT count(*)::int FROM group_members gm WHERE gm.group_id = "groups"."id")`,
};

export function toGroupDto(r: {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  ownerId: string;
  ownerFirstName: string;
  ownerLastName: string;
  memberCount: number;
}) {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    createdAt: r.createdAt.toISOString(),
    owner: { id: r.ownerId, firstName: r.ownerFirstName, lastName: r.ownerLastName },
    memberCount: Number(r.memberCount),
  };
}

/** Grupa kojom korisnik upravlja (vlasnik ili admin); inače 404. */
export async function loadManagedGroup(groupId: string, user: SessionUser) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
  if (!group || (group.ownerId !== user.id && user.role !== "ADMIN")) throw notFound("Grupa ne postoji.");
  return group;
}
