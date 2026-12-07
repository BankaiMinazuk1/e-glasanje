import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/session";
import type { AdminStatsDto } from "@/shared/types";

/** GET /api/admin/stats: statistika za administratorsku kontrolnu tablu. */
export const GET = route(async (req) => {
  await requireUser(req, ["ADMIN"]);

  const u = await db.execute<{
    total: number; voters: number; organizers: number; admins: number; blocked: number;
  }>(sql`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE role = 'VOTER')::int AS voters,
           count(*) FILTER (WHERE role = 'ORGANIZER')::int AS organizers,
           count(*) FILTER (WHERE role = 'ADMIN')::int AS admins,
           count(*) FILTER (WHERE is_blocked)::int AS blocked
    FROM users`);

  // status ankete računamo iz vremena, isto kao effectiveStatus()
  const p = await db.execute<{
    total: number; draft: number; scheduled: number; active: number; closed: number; archived: number;
  }>(sql`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE status = 'DRAFT')::int AS draft,
           count(*) FILTER (WHERE status IN ('SCHEDULED','ACTIVE') AND closed_at IS NULL AND starts_at > now())::int AS scheduled,
           count(*) FILTER (WHERE status IN ('SCHEDULED','ACTIVE') AND closed_at IS NULL AND starts_at <= now() AND ends_at > now())::int AS active,
           count(*) FILTER (WHERE status = 'CLOSED' OR (status IN ('SCHEDULED','ACTIVE') AND ends_at <= now()))::int AS closed,
           count(*) FILTER (WHERE status = 'ARCHIVED')::int AS archived
    FROM polls`);

  const v = await db.execute<{ total: number; last7: number }>(sql`
    SELECT count(*)::int AS total,
           count(*) FILTER (WHERE voted_at > now() - interval '7 days')::int AS last7
    FROM participations`);

  // aktivnost u poslednjih 14 dana (generate_series pravi red za svaki dan, i kad nema podataka)
  const activity = await db.execute<{ date: string; votes: number; new_users: number }>(sql`
    SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
           (SELECT count(*)::int FROM participations pa WHERE pa.voted_at::date = d.day) AS votes,
           (SELECT count(*)::int FROM users us WHERE us.created_at::date = d.day) AS new_users
    FROM generate_series(current_date - interval '13 days', current_date, interval '1 day') AS d(day)
    ORDER BY d.day`);

  const top = await db.execute<{ id: string; title: string; votes: number }>(sql`
    SELECT p.id, p.title, count(pa.id)::int AS votes
    FROM polls p LEFT JOIN participations pa ON pa.poll_id = p.id
    WHERE p.status <> 'DRAFT'
    GROUP BY p.id, p.title
    ORDER BY votes DESC, p.created_at DESC
    LIMIT 5`);

  const body: AdminStatsDto = {
    users: u.rows[0],
    polls: p.rows[0],
    votes: { total: v.rows[0].total, last7Days: v.rows[0].last7 },
    activity: activity.rows.map((r) => ({ date: r.date, votes: r.votes, newUsers: r.new_users })),
    topPolls: top.rows,
  };
  return NextResponse.json(body);
});
