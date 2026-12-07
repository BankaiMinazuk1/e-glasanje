import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

/**
 * Greška sa HTTP statusom. Baca se bilo gde u servisima, a centralni
 * omotač `route()` je pretvara u JSON odgovor odgovarajućeg statusa.
 */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string, details?: unknown) =>
  new HttpError(400, "BAD_REQUEST", msg, details);
export const unauthorized = (msg = "Morate biti prijavljeni.") =>
  new HttpError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "Nemate pravo pristupa ovom resursu.") =>
  new HttpError(403, "FORBIDDEN", msg);
export const notFound = (msg = "Traženi resurs ne postoji.") => new HttpError(404, "NOT_FOUND", msg);
export const conflict = (msg: string) => new HttpError(409, "CONFLICT", msg);

export function errorResponse(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}

/** Pretvara Zod grešku u listu { polje: poruka } koju forma na frontendu može da prikaže. */
function zodDetails(err: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/**
 * Omotač za svaki Route Handler: hvata greške na jednom mestu i vraća
 * dosledan oblik odgovora { error: { code, message, details? } }.
 */
export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof HttpError) {
        return errorResponse(err.status, err.code, err.message, err.details);
      }
      if (err instanceof ZodError) {
        return errorResponse(400, "VALIDATION_ERROR", "Podaci nisu ispravni.", zodDetails(err));
      }
      console.error("[API] Neočekivana greška:", err);
      return errorResponse(500, "INTERNAL_ERROR", "Došlo je do greške na serveru.");
    }
  };
}

/** Čita i validira JSON telo zahteva Zod šemom. */
export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw badRequest("Telo zahteva mora biti ispravan JSON.");
  }
  return schema.parse(json);
}

/** Čita i validira query parametre (?page=1&q=...) Zod šemom. */
export function parseQuery<T>(req: Request, schema: ZodType<T>): T {
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  return schema.parse(params);
}

/** Validira UUID iz putanje (/api/polls/[id]) da bi se izbegla greška baze za neispravan format. */
export function assertUuid(id: string, what = "Resurs") {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw notFound(`${what} ne postoji.`);
  }
}

/** Da li je greška iz PostgreSQL-a kršenje jedinstvenog ograničenja (kod 23505). */
export function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
