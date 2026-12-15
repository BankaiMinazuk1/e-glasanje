import { z } from "zod";

/**
 * Zod šeme za validaciju ulaznih podataka.
 * Iste šeme koristi i frontend (forme), pa su pravila na jednom mestu.
 */

/* ------------------------------ Korisnici ------------------------------ */

const password = z
  .string()
  .min(8, "Lozinka mora imati najmanje 8 znakova.")
  .max(100, "Lozinka je predugačka.")
  .regex(/[A-Za-zČĆŽŠĐčćžšđ]/, "Lozinka mora sadržati bar jedno slovo.")
  .regex(/\d/, "Lozinka mora sadržati bar jedan broj.");

const name = (label: string) =>
  z.string().trim().min(2, `${label} mora imati najmanje 2 znaka.`).max(80, `${label} je predugačko.`);

export const registerSchema = z.object({
  firstName: name("Ime"),
  lastName: name("Prezime"),
  email: z.string().trim().toLowerCase().pipe(z.email("Unesite ispravnu email adresu.")),
  password,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Unesite email."),
  password: z.string().min(1, "Unesite lozinku."),
});

export const updateProfileSchema = z.object({
  firstName: name("Ime"),
  lastName: name("Prezime"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Unesite trenutnu lozinku."),
  newPassword: password,
});

export const adminUpdateUserSchema = z
  .object({
    role: z.enum(["VOTER", "ORGANIZER", "ADMIN"]).optional(),
    isBlocked: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isBlocked !== undefined, {
    message: "Nema izmena.",
  });

/* ------------------------------ Ankete ------------------------------ */

export const questionTypes = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "RANKING", "RATING", "TEXT"] as const;

export const optionInputSchema = z.object({
  text: z.string().trim().min(1, "Opcija ne može biti prazna.").max(500, "Opcija je predugačka."),
});

export const questionInputSchema = z.object({
  type: z.enum(questionTypes),
  text: z.string().trim().min(3, "Pitanje mora imati najmanje 3 znaka.").max(500),
  description: z.string().trim().max(1000).optional().nullable(),
  isRequired: z.boolean().default(true),
  minChoices: z.number().int().min(0).optional().nullable(),
  maxChoices: z.number().int().min(1).optional().nullable(),
  scaleMin: z.number().int().min(0).max(10).optional().nullable(),
  scaleMax: z.number().int().min(1).max(10).optional().nullable(),
  scaleMinLabel: z.string().trim().max(60).optional().nullable(),
  scaleMaxLabel: z.string().trim().max(60).optional().nullable(),
  maxLength: z.number().int().min(10).max(5000).optional().nullable(),
  options: z.array(optionInputSchema).max(30, "Najviše 30 opcija po pitanju.").default([]),
});

export const pollInputSchema = z
  .object({
    title: z.string().trim().min(3, "Naslov mora imati najmanje 3 znaka.").max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    type: z.enum(["ELECTION", "SURVEY"]),
    accessMode: z.enum(["PUBLIC", "RESTRICTED"]),
    isAnonymous: z.boolean(),
    resultsVisibility: z.enum(["LIVE", "AFTER_VOTE", "AFTER_CLOSE"]),
    startsAt: z.coerce.date({ error: "Unesite ispravan datum početka." }),
    endsAt: z.coerce.date({ error: "Unesite ispravan datum završetka." }),
    questions: z
      .array(questionInputSchema)
      .min(1, "Anketa mora imati bar jedno pitanje.")
      .max(50, "Najviše 50 pitanja."),
  })
  .superRefine((poll, ctx) => {
    if (poll.endsAt <= poll.startsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Kraj mora biti posle početka." });
    }
    poll.questions.forEach((q, i) => {
      const path = ["questions", i];
      const isChoice = q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE" || q.type === "RANKING";
      if (isChoice && q.options.length < 2) {
        ctx.addIssue({ code: "custom", path: [...path, "options"], message: "Potrebne su bar 2 opcije." });
      }
      if (isChoice) {
        const texts = q.options.map((o) => o.text.toLowerCase());
        if (new Set(texts).size !== texts.length) {
          ctx.addIssue({ code: "custom", path: [...path, "options"], message: "Opcije se ne smeju ponavljati." });
        }
      }
      if (q.type === "MULTIPLE_CHOICE") {
        const min = q.minChoices ?? 0;
        const max = q.maxChoices ?? q.options.length;
        if (min > max) {
          ctx.addIssue({ code: "custom", path: [...path, "minChoices"], message: "Minimum ne može biti veći od maksimuma." });
        }
        if (max > q.options.length) {
          ctx.addIssue({ code: "custom", path: [...path, "maxChoices"], message: "Maksimum ne može biti veći od broja opcija." });
        }
      }
      if (q.type === "RATING") {
        const min = q.scaleMin ?? 1;
        const max = q.scaleMax ?? 5;
        if (min >= max) {
          ctx.addIssue({ code: "custom", path: [...path, "scaleMax"], message: "Gornja granica skale mora biti veća od donje." });
        }
      }
    });
  });

export type PollInput = z.infer<typeof pollInputSchema>;
export type QuestionInput = z.infer<typeof questionInputSchema>;

export const inviteInputSchema = z
  .object({
    email: z.string().trim().toLowerCase().optional(),
    groupId: z.uuid("Neispravna grupa.").optional(),
  })
  .refine((v) => !!v.email !== !!v.groupId, { message: "Navedite ili email korisnika ili grupu." });

/* ------------------------------ Glasanje ------------------------------ */

/**
 * Jedan odgovor na pitanje. Koje polje se koristi zavisi od tipa pitanja:
 *  SINGLE_CHOICE → optionId, MULTIPLE_CHOICE → optionIds,
 *  RANKING → optionIds (redosled = rang), RATING → value, TEXT → text
 */
export const answerInputSchema = z.object({
  questionId: z.uuid(),
  optionId: z.uuid().optional(),
  optionIds: z.array(z.uuid()).max(30).optional(),
  value: z.number().int().optional(),
  text: z.string().max(5000).optional(),
});

export const voteInputSchema = z.object({
  answers: z.array(answerInputSchema).max(50),
});

export type VoteInput = z.infer<typeof voteInputSchema>;

/* ------------------------------ Grupe ------------------------------ */

export const groupInputSchema = z.object({
  name: z.string().trim().min(2, "Naziv mora imati najmanje 2 znaka.").max(120),
  description: z.string().trim().max(1000).optional().nullable(),
});

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Unesite ispravnu email adresu.")),
});

/* ------------------------------ Liste ------------------------------ */

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(12),
});

export const pollListQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["SCHEDULED", "ACTIVE", "CLOSED"]).optional(),
  type: z.enum(["ELECTION", "SURVEY"]).optional(),
  sort: z.enum(["newest", "ending", "popular"]).default("newest"),
});
