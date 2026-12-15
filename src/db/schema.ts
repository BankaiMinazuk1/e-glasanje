import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/* =========================================================================
 * ENUM tipovi (u PostgreSQL-u se prave kao CREATE TYPE ... AS ENUM)
 * ========================================================================= */

/** Uloge korisnika. Gost nije uloga u bazi, to je neprijavljen posetilac. */
export const userRoleEnum = pgEnum("user_role", ["VOTER", "ORGANIZER", "ADMIN"]);

/** ELECTION = formalno glasanje, SURVEY = anketa (prikupljanje mišljenja). */
export const pollTypeEnum = pgEnum("poll_type", ["ELECTION", "SURVEY"]);

/** Životni ciklus ankete. */
export const pollStatusEnum = pgEnum("poll_status", [
  "DRAFT", // nacrt, vidi ga samo vlasnik
  "SCHEDULED", // objavljena, čeka početak
  "ACTIVE", // u toku, može da se glasa
  "CLOSED", // završena
  "ARCHIVED", // "obrisana" anketa koja ima glasove (čuvamo istoriju)
]);

/** PUBLIC = svi prijavljeni glasaju, RESTRICTED = samo pozvani korisnici i grupe. */
export const accessModeEnum = pgEnum("access_mode", ["PUBLIC", "RESTRICTED"]);

/** Kada su rezultati vidljivi učesnicima. */
export const resultsVisibilityEnum = pgEnum("results_visibility", [
  "LIVE", // uvek, uživo
  "AFTER_VOTE", // tek kada korisnik glasa (ili kad se anketa zatvori)
  "AFTER_CLOSE", // tek kad se anketa zatvori
]);

export const questionTypeEnum = pgEnum("question_type", [
  "SINGLE_CHOICE",
  "MULTIPLE_CHOICE",
  "RANKING",
  "RATING",
  "TEXT",
]);

/* =========================================================================
 * TABELE
 * ========================================================================= */

// Korisnici
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  firstName: varchar("first_name", { length: 80 }).notNull(),
  lastName: varchar("last_name", { length: 80 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passHash: varchar("pass_hash", { length: 255 }).notNull(),
  role: userRoleEnum("role").notNull().default("VOTER"),
  isBlocked: boolean("is_blocked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // dodato migracijom 0001: vreme poslednje uspešne prijave (prikazuje se adminu)
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

// Grupe korisnika (npr. "Studentski parlament"), koriste se za pozivanje na ograničene ankete
export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  description: varchar("description", { length: 1000 }), // migracija 0002: proširena sa 500 na 1000
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Članstvo u grupi: veza N:N između korisnika i grupa
export const groupMembers = pgTable(
  "group_members",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.userId] })],
);

// Ankete / glasanja
export const polls = pgTable(
  "polls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    type: pollTypeEnum("type").notNull().default("SURVEY"),
    status: pollStatusEnum("status").notNull().default("DRAFT"),
    accessMode: accessModeEnum("access_mode").notNull().default("PUBLIC"),
    isAnonymous: boolean("is_anonymous").notNull().default(true),
    resultsVisibility: resultsVisibilityEnum("results_visibility").notNull().default("LIVE"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // kraj mora biti posle početka
    check("polls_time_range_check", sql`${t.endsAt} > ${t.startsAt}`),
    // indeks koji koristi planer (traži ankete kojima treba promeniti status)
    index("polls_status_ends_idx").on(t.status, t.endsAt),
    index("polls_owner_idx").on(t.ownerId),
  ],
);

// Pitanja u anketi
export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    type: questionTypeEnum("type").notNull(),
    text: varchar("text", { length: 500 }).notNull(),
    description: varchar("description", { length: 1000 }),
    isRequired: boolean("is_required").notNull().default(true),
    position: integer("position").notNull(),
    // MULTIPLE_CHOICE: koliko opcija sme da se izabere
    minChoices: integer("min_choices"),
    maxChoices: integer("max_choices"),
    // RATING: raspon skale i oznake krajeva
    scaleMin: integer("scale_min"),
    scaleMax: integer("scale_max"),
    scaleMinLabel: varchar("scale_min_label", { length: 60 }),
    scaleMaxLabel: varchar("scale_max_label", { length: 60 }),
    // TEXT: maksimalna dužina odgovora
    maxLength: integer("max_length"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("questions_poll_idx").on(t.pollId),
    // migracija 0003: redni broj pitanja počinje od 1, a dužina tekstualnog odgovora mora biti pozitivna
    check("questions_position_check", sql`${t.position} > 0`),
    check("questions_max_length_check", sql`${t.maxLength} IS NULL OR ${t.maxLength} > 0`),
    check(
      "questions_choices_check",
      sql`${t.minChoices} IS NULL OR ${t.maxChoices} IS NULL OR ${t.minChoices} <= ${t.maxChoices}`,
    ),
    check(
      "questions_scale_check",
      sql`${t.scaleMin} IS NULL OR ${t.scaleMax} IS NULL OR ${t.scaleMin} < ${t.scaleMax}`,
    ),
  ],
);

// Ponuđeni odgovori (opcije) za pitanja sa izborom i rangiranjem
export const options = pgTable(
  "options",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    text: varchar("text", { length: 500 }).notNull(), // migracija 0002: proširena sa 300 na 500
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("options_question_idx").on(t.questionId),
    // migracija 0003: redni broj opcije počinje od 1
    check("options_position_check", sql`${t.position} > 0`),
  ],
);

// Ko sme da glasa u ograničenoj anketi: pojedinačan korisnik ILI cela grupa
export const pollInvites = pgTable(
  "poll_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("poll_invites_poll_user_uq").on(t.pollId, t.userId),
    unique("poll_invites_poll_group_uq").on(t.pollId, t.groupId),
    // tačno jedno od user_id / group_id mora biti popunjeno
    check(
      "poll_invites_target_check",
      sql`(${t.userId} IS NOT NULL AND ${t.groupId} IS NULL) OR (${t.userId} IS NULL AND ${t.groupId} IS NOT NULL)`,
    ),
  ],
);

/**
 * Evidencija učešća: beleži DA JE korisnik glasao (ne i KAKO).
 * Jedinstveni ključ (poll_id, user_id) garantuje JEDAN GLAS PO KORISNIKU,
 * čak i kad dva zahteva stignu istovremeno.
 */
export const participations = pgTable(
  "participations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    votedAt: timestamp("voted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("participations_poll_user_uq").on(t.pollId, t.userId),
    // migracija 0003: brža stranica "Moja glasanja" (traži sva učešća jednog korisnika)
    index("participations_user_idx").on(t.userId),
  ],
);

/**
 * Glasački listić: sadrži ŠTA je glasano.
 * Kod anonimnih anketa voter_id i created_at su NULL, pa listić ne može
 * da se poveže sa korisnikom (ni preko vremena glasanja).
 * ID je nasumičan UUID, pa se ne može upariti ni po redosledu upisa.
 */
export const ballots = pgTable(
  "ballots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id")
      .notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    voterId: uuid("voter_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }),
  },
  (t) => [index("ballots_poll_idx").on(t.pollId)],
);

// Pojedinačan odgovor na jedno pitanje u okviru listića
export const answers = pgTable(
  "answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ballotId: uuid("ballot_id")
      .notNull()
      .references(() => ballots.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    optionId: uuid("option_id").references(() => options.id, { onDelete: "cascade" }),
    rank: integer("rank"), // RANKING: pozicija opcije (1 = prva)
    numericValue: integer("numeric_value"), // RATING: izabrana ocena
    textValue: text("text_value"), // TEXT: slobodan odgovor
  },
  (t) => [
    index("answers_question_option_idx").on(t.questionId, t.optionId),
    index("answers_ballot_idx").on(t.ballotId),
  ],
);

// Revizioni log: ko je, kada i šta uradio. NIKAD ne beleži sadržaj glasa.
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 60 }).notNull(),
    entityType: varchar("entity_type", { length: 40 }),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

/* =========================================================================
 * RELACIJE (koristi ih Drizzle "relational query" API: db.query.polls.findFirst({ with: ... }))
 * ========================================================================= */

export const usersRelations = relations(users, ({ many }) => ({
  polls: many(polls),
  ownedGroups: many(groups),
  memberships: many(groupMembers),
  participations: many(participations),
}));

export const groupsRelations = relations(groups, ({ one, many }) => ({
  owner: one(users, { fields: [groups.ownerId], references: [users.id] }),
  members: many(groupMembers),
  invites: many(pollInvites),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(groups, { fields: [groupMembers.groupId], references: [groups.id] }),
  user: one(users, { fields: [groupMembers.userId], references: [users.id] }),
}));

export const pollsRelations = relations(polls, ({ one, many }) => ({
  owner: one(users, { fields: [polls.ownerId], references: [users.id] }),
  questions: many(questions),
  invites: many(pollInvites),
  participations: many(participations),
  ballots: many(ballots),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  poll: one(polls, { fields: [questions.pollId], references: [polls.id] }),
  options: many(options),
  answers: many(answers),
}));

export const optionsRelations = relations(options, ({ one }) => ({
  question: one(questions, { fields: [options.questionId], references: [questions.id] }),
}));

export const pollInvitesRelations = relations(pollInvites, ({ one }) => ({
  poll: one(polls, { fields: [pollInvites.pollId], references: [polls.id] }),
  user: one(users, { fields: [pollInvites.userId], references: [users.id] }),
  group: one(groups, { fields: [pollInvites.groupId], references: [groups.id] }),
}));

export const participationsRelations = relations(participations, ({ one }) => ({
  poll: one(polls, { fields: [participations.pollId], references: [polls.id] }),
  user: one(users, { fields: [participations.userId], references: [users.id] }),
}));

export const ballotsRelations = relations(ballots, ({ one, many }) => ({
  poll: one(polls, { fields: [ballots.pollId], references: [polls.id] }),
  voter: one(users, { fields: [ballots.voterId], references: [users.id] }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  ballot: one(ballots, { fields: [answers.ballotId], references: [ballots.id] }),
  question: one(questions, { fields: [answers.questionId], references: [questions.id] }),
  option: one(options, { fields: [answers.optionId], references: [options.id] }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, { fields: [auditLogs.actorId], references: [users.id] }),
}));

/* Tipovi redova koje Drizzle izvodi iz šeme */
export type User = typeof users.$inferSelect;
export type Poll = typeof polls.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Option = typeof options.$inferSelect;
export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type PollStatus = (typeof pollStatusEnum.enumValues)[number];
export type QuestionType = (typeof questionTypeEnum.enumValues)[number];
