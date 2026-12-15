/**
 * Deljeni DTO tipovi (Data Transfer Object), objekti koji putuju između backenda i frontenda.
 * Isti tipovi se koriste i u API rutama i u React komponentama, pa TypeScript
 * odmah prijavi grešku ako se oblik podataka na jednoj strani promeni.
 */

export type UserRole = "VOTER" | "ORGANIZER" | "ADMIN";
export type PollType = "ELECTION" | "SURVEY";
export type PollStatus = "DRAFT" | "SCHEDULED" | "ACTIVE" | "CLOSED" | "ARCHIVED";
export type AccessMode = "PUBLIC" | "RESTRICTED";
export type ResultsVisibility = "LIVE" | "AFTER_VOTE" | "AFTER_CLOSE";
export type QuestionType = "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "RANKING" | "RATING" | "TEXT";

export interface UserDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface UserSummaryDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface OptionDto {
  id: string;
  text: string;
  position: number;
}

export interface QuestionDto {
  id: string;
  type: QuestionType;
  text: string;
  description: string | null;
  isRequired: boolean;
  position: number;
  minChoices: number | null;
  maxChoices: number | null;
  scaleMin: number | null;
  scaleMax: number | null;
  scaleMinLabel: string | null;
  scaleMaxLabel: string | null;
  maxLength: number | null;
  options: OptionDto[];
}

/** Skraćeni prikaz ankete (kartice i liste). */
export interface PollSummaryDto {
  id: string;
  title: string;
  description: string | null;
  type: PollType;
  status: PollStatus;
  accessMode: AccessMode;
  isAnonymous: boolean;
  resultsVisibility: ResultsVisibility;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  owner: { id: string; firstName: string; lastName: string };
  questionCount: number;
  voteCount: number;
  /** Popunjeno samo za prijavljenog korisnika */
  hasVoted?: boolean;
}

/** Prava trenutnog korisnika nad anketom; frontend na osnovu njih prikazuje dugmad. */
export interface PollPermissionsDto {
  canVote: boolean;
  canSeeResults: boolean;
  canManage: boolean;
  hasVoted: boolean;
  /** Razlog zašto korisnik ne može da glasa (za prikaz u interfejsu) */
  voteBlockedReason: string | null;
}

export interface PollDetailDto extends PollSummaryDto {
  questions: QuestionDto[];
  closedAt: string | null;
  publishedAt: string | null;
  permissions: PollPermissionsDto;
}

/* ---------------------------- Rezultati ---------------------------- */

export interface OptionResultDto {
  optionId: string;
  text: string;
  count: number;
  percent: number;
}

export interface RankingResultDto {
  optionId: string;
  text: string;
  /** Borda bodovi: prvo mesto nosi n bodova, poslednje 1 */
  points: number;
  averageRank: number | null;
}

export type QuestionResultDto =
  | {
      questionId: string;
      type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE";
      text: string;
      answeredCount: number;
      options: OptionResultDto[];
    }
  | {
      questionId: string;
      type: "RANKING";
      text: string;
      answeredCount: number;
      ranking: RankingResultDto[];
    }
  | {
      questionId: string;
      type: "RATING";
      text: string;
      answeredCount: number;
      scaleMin: number;
      scaleMax: number;
      scaleMinLabel: string | null;
      scaleMaxLabel: string | null;
      average: number | null;
      distribution: { value: number; count: number }[];
    }
  | {
      questionId: string;
      type: "TEXT";
      text: string;
      answeredCount: number;
      answers: string[];
    };

export interface PollResultsDto {
  pollId: string;
  status: PollStatus;
  totalVotes: number;
  /** Broj korisnika sa pravom glasa (samo kod ograničenih anketa) */
  eligibleCount: number | null;
  turnoutPercent: number | null;
  questions: QuestionResultDto[];
  generatedAt: string;
}

/* ---------------------------- Ostalo ---------------------------- */

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface InviteDto {
  id: string;
  createdAt: string;
  user: UserSummaryDto | null;
  group: { id: string; name: string; memberCount: number } | null;
}

export interface GroupDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  owner: { id: string; firstName: string; lastName: string };
  memberCount: number;
}

export interface GroupDetailDto extends GroupDto {
  members: (UserSummaryDto & { addedAt: string })[];
}

export interface ParticipantDto {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  votedAt: string;
}

export interface AuditLogDto {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; firstName: string; lastName: string; email: string } | null;
}

export interface AdminStatsDto {
  users: { total: number; voters: number; organizers: number; admins: number; blocked: number };
  polls: { total: number; draft: number; scheduled: number; active: number; closed: number; archived: number };
  votes: { total: number; last7Days: number };
  activity: { date: string; votes: number; newUsers: number }[];
  topPolls: { id: string; title: string; votes: number }[];
}

/** Oblik greške koji vraća svaki endpoint */
export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
