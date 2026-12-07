import "dotenv/config";
import bcrypt from "bcrypt";
import { sql } from "drizzle-orm";
import { db, type Tx } from "./index";
import {
  answers,
  ballots,
  groupMembers,
  groups,
  options,
  participations,
  pollInvites,
  polls,
  questions,
  users,
} from "./schema";

/**
 * Seeder: popunjava bazu početnim (demo) podacima.
 *
 *   npm run db:seed    dodaje podatke koji ne postoje (inkrementalno, kao u skripti:
 *                      fiksni UUID-jevi sprečavaju duplikate)
 *   npm run db:reset   briše SVE podatke i ponovo puni bazu (vremena anketa se računaju od "sada")
 *
 * Svi demo nalozi imaju lozinku: Lozinka123
 */

const RESET = process.argv.includes("--reset");
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();

// ---------------------------- fiksni ID-jevi ----------------------------
const U = {
  admin: "7a0a1e00-0000-4000-8000-000000000001",
  ana: "7a0a1e00-0000-4000-8000-000000000002", // organizatorka
  marko: "7a0a1e00-0000-4000-8000-000000000003", // organizator
  jelena: "7a0a1e00-0000-4000-8000-000000000004",
  nikola: "7a0a1e00-0000-4000-8000-000000000005",
  milica: "7a0a1e00-0000-4000-8000-000000000006",
  stefan: "7a0a1e00-0000-4000-8000-000000000007",
  tamara: "7a0a1e00-0000-4000-8000-000000000008",
  luka: "7a0a1e00-0000-4000-8000-000000000009",
};
const G = { parlament: "7a0a1e00-0000-4000-9000-000000000001", tim: "7a0a1e00-0000-4000-9000-000000000002" };
const P = {
  nastava: "7a0a1e00-0000-4000-a000-000000000001",
  izbori: "7a0a1e00-0000-4000-a000-000000000002",
  hakaton: "7a0a1e00-0000-4000-a000-000000000003",
  jezik: "7a0a1e00-0000-4000-a000-000000000004",
  menza: "7a0a1e00-0000-4000-a000-000000000005",
};

type QSeed = {
  type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "RANKING" | "RATING" | "TEXT";
  text: string;
  description?: string;
  isRequired?: boolean;
  minChoices?: number;
  maxChoices?: number;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  options?: string[];
};

/** Upisuje anketu sa pitanjima i vraća ID-jeve pitanja i opcija (za seed glasova). */
async function createPoll(
  tx: Tx,
  poll: typeof polls.$inferInsert & { id: string },
  qs: QSeed[],
) {
  const inserted = await tx.insert(polls).values(poll).onConflictDoNothing().returning({ id: polls.id });
  if (!inserted.length) return null; // već postoji (inkrementalni seed)

  const result: { id: string; type: QSeed["type"]; options: string[] }[] = [];
  for (const [i, q] of qs.entries()) {
    const [qRow] = await tx
      .insert(questions)
      .values({
        pollId: poll.id,
        type: q.type,
        text: q.text,
        description: q.description ?? null,
        isRequired: q.isRequired ?? true,
        position: i + 1,
        minChoices: q.minChoices ?? null,
        maxChoices: q.maxChoices ?? null,
        scaleMin: q.type === "RATING" ? (q.scaleMin ?? 1) : null,
        scaleMax: q.type === "RATING" ? (q.scaleMax ?? 5) : null,
        scaleMinLabel: q.scaleMinLabel ?? null,
        scaleMaxLabel: q.scaleMaxLabel ?? null,
        maxLength: q.type === "TEXT" ? 1000 : null,
      })
      .returning({ id: questions.id });
    const optionIds: string[] = [];
    if (q.options?.length) {
      const rows = await tx
        .insert(options)
        .values(q.options.map((text, j) => ({ questionId: qRow.id, text, position: j + 1 })))
        .returning({ id: options.id });
      optionIds.push(...rows.map((r) => r.id));
    }
    result.push({ id: qRow.id, type: q.type, options: optionIds });
  }
  return result;
}

/** Upisuje glas jednog korisnika (učešće + listić + odgovori), isto kao pravo glasanje. */
async function seedVote(
  tx: Tx,
  pollId: string,
  userId: string,
  anonymous: boolean,
  votedAt: Date,
  answerRows: Omit<typeof answers.$inferInsert, "ballotId">[],
) {
  const part = await tx
    .insert(participations)
    .values({ pollId, userId, votedAt })
    .onConflictDoNothing()
    .returning({ id: participations.id });
  if (!part.length) return;
  const [ballot] = await tx
    .insert(ballots)
    .values({ pollId, voterId: anonymous ? null : userId, createdAt: anonymous ? null : votedAt })
    .returning({ id: ballots.id });
  await tx.insert(answers).values(answerRows.map((a) => ({ ...a, ballotId: ballot.id })));
}

async function main() {
  if (RESET) {
    console.log("Brišem postojeće podatke...");
    await db.execute(sql`TRUNCATE answers, ballots, participations, poll_invites, options, questions, polls,
      group_members, groups, audit_logs, users RESTART IDENTITY CASCADE`);
  }

  const hash = await bcrypt.hash("Lozinka123", 12);

  await db.transaction(async (tx) => {
    // ---------------------------- korisnici ----------------------------
    await tx
      .insert(users)
      .values([
        { id: U.admin, firstName: "Admin", lastName: "Sistema", email: "admin@glasaj.rs", passHash: hash, role: "ADMIN" },
        { id: U.ana, firstName: "Ana", lastName: "Petrović", email: "ana@glasaj.rs", passHash: hash, role: "ORGANIZER" },
        { id: U.marko, firstName: "Marko", lastName: "Jovanović", email: "marko@glasaj.rs", passHash: hash, role: "ORGANIZER" },
        { id: U.jelena, firstName: "Jelena", lastName: "Nikolić", email: "jelena@glasaj.rs", passHash: hash },
        { id: U.nikola, firstName: "Nikola", lastName: "Stojanović", email: "nikola@glasaj.rs", passHash: hash },
        { id: U.milica, firstName: "Milica", lastName: "Ilić", email: "milica@glasaj.rs", passHash: hash },
        { id: U.stefan, firstName: "Stefan", lastName: "Đorđević", email: "stefan@glasaj.rs", passHash: hash },
        { id: U.tamara, firstName: "Tamara", lastName: "Pavlović", email: "tamara@glasaj.rs", passHash: hash },
        { id: U.luka, firstName: "Luka", lastName: "Marković", email: "luka@glasaj.rs", passHash: hash, isBlocked: true },
      ])
      .onConflictDoNothing();

    // ---------------------------- grupe ----------------------------
    await tx
      .insert(groups)
      .values([
        { id: G.parlament, name: "Studentski parlament FON", description: "Članovi parlamenta sa pravom glasa", ownerId: U.ana },
        { id: G.tim, name: "Tim za hakaton", description: "Organizacioni tim", ownerId: U.marko },
      ])
      .onConflictDoNothing();
    await tx
      .insert(groupMembers)
      .values([
        { groupId: G.parlament, userId: U.jelena },
        { groupId: G.parlament, userId: U.nikola },
        { groupId: G.parlament, userId: U.milica },
        { groupId: G.parlament, userId: U.stefan },
        { groupId: G.parlament, userId: U.tamara },
        { groupId: G.tim, userId: U.jelena },
        { groupId: G.tim, userId: U.stefan },
      ])
      .onConflictDoNothing();

    // ---------------- 1) AKTIVNA javna anonimna anketa, rezultati uživo ----------------
    const nastava = await createPoll(
      tx,
      {
        id: P.nastava,
        title: "Zadovoljstvo nastavom iz Internet tehnologija",
        description:
          "Anonimna anketa o kvalitetu predavanja i vežbi. Vaši odgovori pomažu da predmet bude još bolji sledeće godine.",
        type: "SURVEY",
        status: "ACTIVE",
        accessMode: "PUBLIC",
        isAnonymous: true,
        resultsVisibility: "LIVE",
        startsAt: new Date(now - 2 * DAY),
        endsAt: new Date(now + 5 * DAY),
        publishedAt: new Date(now - 2 * DAY),
        ownerId: U.ana,
      },
      [
        { type: "RATING", text: "Koliko ste zadovoljni predavanjima?", scaleMin: 1, scaleMax: 5, scaleMinLabel: "Nimalo", scaleMaxLabel: "Veoma" },
        { type: "SINGLE_CHOICE", text: "Koji deo predmeta vam je bio najkorisniji?", options: ["Frontend (React)", "Backend i REST API", "Baze podataka", "Autentifikacija i bezbednost"] },
        { type: "MULTIPLE_CHOICE", text: "Koje teme biste voleli da budu detaljnije obrađene?", description: "Izaberite do 3 teme.", minChoices: 1, maxChoices: 3, options: ["Docker i deploy", "Testiranje", "WebSocket i realno vreme", "TypeScript", "Performanse"] },
        { type: "RANKING", text: "Poređajte načine učenja po korisnosti", options: ["Vežbe uživo", "Skripta", "Video materijali", "Samostalni projekat"] },
        { type: "TEXT", text: "Šta biste promenili na predmetu?", isRequired: false },
      ],
    );
    if (nastava) {
      const [q1, q2, q3, q4, q5] = nastava;
      const votes: [string, number, number, number[], number[], string | null][] = [
        [U.jelena, 5, 1, [0, 2], [0, 3, 1, 2], "Više primera iz prakse."],
        [U.nikola, 4, 1, [0, 1, 2], [3, 0, 1, 2], null],
        [U.milica, 4, 2, [2], [0, 1, 3, 2], "Odlične vežbe, sve pohvale!"],
        [U.stefan, 3, 0, [0, 3], [1, 0, 2, 3], "Malo sporiji tempo na početku."],
        [U.marko, 5, 3, [4, 2], [0, 3, 2, 1], null],
      ];
      for (const [i, [uid, rating, single, multi, rank, text]] of votes.entries()) {
        await seedVote(tx, P.nastava, uid, true, new Date(now - (40 - i * 7) * HOUR), [
          { questionId: q1.id, numericValue: rating },
          { questionId: q2.id, optionId: q2.options[single] },
          ...multi.map((m) => ({ questionId: q3.id, optionId: q3.options[m] })),
          ...rank.map((optIndex, pos) => ({ questionId: q4.id, optionId: q4.options[optIndex], rank: pos + 1 })),
          ...(text ? [{ questionId: q5.id, textValue: text }] : []),
        ]);
      }
    }

    // -------- 2) AKTIVNO ograničeno tajno glasanje, rezultati tek po zatvaranju --------
    const izbori = await createPoll(
      tx,
      {
        id: P.izbori,
        title: "Izbor predsednika Studentskog parlamenta",
        description: "Tajno glasanje članova parlamenta. Rezultati će biti objavljeni po završetku glasanja.",
        type: "ELECTION",
        status: "ACTIVE",
        accessMode: "RESTRICTED",
        isAnonymous: true,
        resultsVisibility: "AFTER_CLOSE",
        startsAt: new Date(now - 3 * HOUR),
        endsAt: new Date(now + 2 * DAY),
        publishedAt: new Date(now - 3 * HOUR),
        ownerId: U.ana,
      },
      [
        { type: "SINGLE_CHOICE", text: "Za koga glasate za predsednika parlamenta?", options: ["Jovana Ristić", "Petar Simić", "Ivana Kostić"] },
        { type: "SINGLE_CHOICE", text: "Da li podržavate predlog novog statuta parlamenta?", options: ["Za", "Protiv", "Uzdržan"] },
      ],
    );
    if (izbori) {
      await tx.insert(pollInvites).values({ pollId: P.izbori, groupId: G.parlament }).onConflictDoNothing();
      const [c, s] = izbori;
      await seedVote(tx, P.izbori, U.jelena, true, new Date(now - 2 * HOUR), [
        { questionId: c.id, optionId: c.options[0] },
        { questionId: s.id, optionId: s.options[0] },
      ]);
      await seedVote(tx, P.izbori, U.nikola, true, new Date(now - 1 * HOUR), [
        { questionId: c.id, optionId: c.options[1] },
        { questionId: s.id, optionId: s.options[0] },
      ]);
    }

    // ---------------- 3) ZAKAZANA javna anketa (počinje za 2 dana) ----------------
    await createPoll(
      tx,
      {
        id: P.hakaton,
        title: "Termin za FON hakaton 2027",
        description: "Pomozite nam da izaberemo vikend za hakaton. Rezultate vidite nakon što glasate.",
        type: "SURVEY",
        status: "SCHEDULED",
        accessMode: "PUBLIC",
        isAnonymous: true,
        resultsVisibility: "AFTER_VOTE",
        startsAt: new Date(now + 2 * DAY),
        endsAt: new Date(now + 9 * DAY),
        publishedAt: new Date(now - 1 * HOUR),
        ownerId: U.marko,
      },
      [
        { type: "MULTIPLE_CHOICE", text: "Koji vikendi vam odgovaraju?", minChoices: 1, maxChoices: 4, options: ["13–14. mart", "20–21. mart", "27–28. mart", "3–4. april"] },
        { type: "RATING", text: "Koliko je verovatno da ćete učestvovati?", scaleMin: 1, scaleMax: 10, scaleMinLabel: "Malo verovatno", scaleMaxLabel: "Sigurno" },
      ],
    );

    // ---------------- 4) ZATVORENA javna POIMENIČNA anketa ----------------
    const jezik = await createPoll(
      tx,
      {
        id: P.jezik,
        title: "Najomiljeniji programski jezik 2026",
        description: "Poimenična anketa: organizator vidi ko je šta glasao.",
        type: "SURVEY",
        status: "CLOSED",
        accessMode: "PUBLIC",
        isAnonymous: false,
        resultsVisibility: "LIVE",
        startsAt: new Date(now - 10 * DAY),
        endsAt: new Date(now - 1 * DAY),
        publishedAt: new Date(now - 10 * DAY),
        closedAt: new Date(now - 1 * DAY),
        ownerId: U.marko,
      },
      [{ type: "SINGLE_CHOICE", text: "Koji programski jezik najviše volite?", options: ["TypeScript", "Python", "Java", "C#", "Go"] }],
    );
    if (jezik) {
      const [q] = jezik;
      const picks: [string, number][] = [
        [U.jelena, 0], [U.nikola, 1], [U.milica, 0], [U.stefan, 2], [U.tamara, 0], [U.ana, 1],
      ];
      for (const [i, [uid, opt]] of picks.entries()) {
        await seedVote(tx, P.jezik, uid, false, new Date(now - (9 - i) * DAY), [{ questionId: q.id, optionId: q.options[opt] }]);
      }
    }

    // ---------------- 5) NACRT ----------------
    await createPoll(
      tx,
      {
        id: P.menza,
        title: "Anketa o ponudi u studentskoj menzi",
        description: "Nacrt: još nije objavljen.",
        type: "SURVEY",
        status: "DRAFT",
        accessMode: "PUBLIC",
        isAnonymous: true,
        resultsVisibility: "LIVE",
        startsAt: new Date(now + 1 * DAY),
        endsAt: new Date(now + 8 * DAY),
        ownerId: U.ana,
      },
      [
        { type: "RATING", text: "Ocenite kvalitet hrane", scaleMin: 1, scaleMax: 5 },
        { type: "SINGLE_CHOICE", text: "Da li biste želeli vegetarijanski meni svaki dan?", options: ["Da", "Ne", "Svejedno mi je"] },
      ],
    );
  });

  console.log("Seed završen. Demo nalozi (lozinka: Lozinka123):");
  console.log("  admin@glasaj.rs (ADMIN), ana@glasaj.rs i marko@glasaj.rs (ORGANIZER),");
  console.log("  jelena@, nikola@, milica@, stefan@, tamara@glasaj.rs (VOTER), luka@glasaj.rs (blokiran)");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
