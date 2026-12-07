import type {
  AccessMode,
  PollStatus,
  PollType,
  QuestionType,
  ResultsVisibility,
  UserRole,
} from "@/shared/types";

/** Oznake na srpskom za vrednosti iz baze (enum-e). */
export const ROLE_LABEL: Record<UserRole, string> = {
  VOTER: "Glasač",
  ORGANIZER: "Organizator",
  ADMIN: "Administrator",
};

export const STATUS_LABEL: Record<PollStatus, string> = {
  DRAFT: "Nacrt",
  SCHEDULED: "Zakazana",
  ACTIVE: "U toku",
  CLOSED: "Završena",
  ARCHIVED: "Arhivirana",
};

export const TYPE_LABEL: Record<PollType, string> = {
  ELECTION: "Glasanje",
  SURVEY: "Anketa",
};

export const ACCESS_LABEL: Record<AccessMode, string> = {
  PUBLIC: "Javna",
  RESTRICTED: "Samo pozvani",
};

export const VISIBILITY_LABEL: Record<ResultsVisibility, string> = {
  LIVE: "Uživo, uvek vidljivi",
  AFTER_VOTE: "Posle glasanja",
  AFTER_CLOSE: "Posle zatvaranja",
};

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  SINGLE_CHOICE: "Jedan izbor",
  MULTIPLE_CHOICE: "Više izbora",
  RANKING: "Rangiranje",
  RATING: "Ocena na skali",
  TEXT: "Slobodan tekst",
};

const LOCALE = "sr-Latn-RS";

export function formatDateTime(iso: string | Date) {
  return new Date(iso).toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });
}

/** "za 2 dana", "pre 3 sata"... */
export function formatRelative(iso: string | Date) {
  const diff = new Date(iso).getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
  const abs = Math.abs(diff);
  const min = 60_000, hour = 60 * min, day = 24 * hour;
  if (abs < hour) return rtf.format(Math.round(diff / min), "minute");
  if (abs < day) return rtf.format(Math.round(diff / hour), "hour");
  return rtf.format(Math.round(diff / day), "day");
}

/** Pretvara ISO datum u vrednost za <input type="datetime-local"> (lokalno vreme). */
export function toLocalInput(iso: string | Date) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function pluralGlas(n: number) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} glas`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} glasa`;
  return `${n} glasova`;
}
