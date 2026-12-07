# Glasaj: platforma za e-glasanje i ankete

Veb aplikacija za kreiranje glasanja i anketa sa različitim tipovima pitanja, kontrolom ko sme da glasa (jedan glas po korisniku), anonimnošću glasova, rezultatima u realnom vremenu uz vizuelizaciju i vremenski ograničenim glasanjem.

Projekat iz predmeta **Internet tehnologije**, Fakultet organizacionih nauka.

## Funkcionalnosti

- **Ankete i glasanja** sa 5 tipova pitanja: jedan izbor, više izbora (sa min/max), rangiranje (Borda), ocena na skali i slobodan tekst.
- **Kontrola pristupa:** javne ankete ili samo za pozvane (pojedinačni korisnici ili grupe).
- **Jedan glas po korisniku:** jedinstveno ograničenje u bazi i upis u transakciji, otporno i na istovremene zahteve.
- **Anonimnost:** evidencija *da je* neko glasao je odvojena od listića *šta je* glasao; anonimni listić nema ni glasača ni vreme.
- **Rezultati uživo** (Server-Sent Events) sa grafikonima, pravilima vidljivosti (uživo / posle glasanja / posle zatvaranja) i izvozom u CSV.
- **Vremenski ograničeno glasanje:** početak i kraj, automatsko otvaranje i zatvaranje, odbrojavanje.
- **Uloge:** gost, glasač, organizator, administrator. Admin panel sa statistikom, upravljanjem korisnicima i anketama i revizionim logom.

## Tehnologije

Next.js 16 (App Router, Route Handlers kao REST API) · React 19 · TypeScript · Tailwind CSS v4 · PostgreSQL · Drizzle ORM · Zod · JWT (httpOnly kolačić) · bcrypt · Recharts

## Pokretanje

Potrebno: Node.js 20+ i PostgreSQL 15+ (lokalno ili preko Dockera).

```bash
# 1. zavisnosti
npm install

# 2. podešavanja: kopirati .env.example u .env i po potrebi izmeniti
cp .env.example .env

# 3. baza (ako nemate lokalni PostgreSQL)
docker compose up -d

# 4. migracije i demo podaci
npm run db:migrate
npm run db:seed

# 5. razvojni server
npm run dev
```

Aplikacija je na http://localhost:3000.

### Skripte

| Skripta | Opis |
|---|---|
| `npm run dev` | Razvojni server |
| `npm run build` / `npm start` | Produkcijski build i pokretanje |
| `npm run lint` | ESLint |
| `npm run db:generate` | Nova migracija iz izmena u `src/db/schema.ts` |
| `npm run db:migrate` | Primena migracija |
| `npm run db:seed` | Demo podaci |
| `npm run db:reset` | Brisanje svih podataka i ponovni seed |
| `npm run db:studio` | Drizzle Studio (pregled baze) |

## Demo nalozi

Lozinka za sve naloge: `Lozinka123`

| Email | Uloga |
|---|---|
| admin@glasaj.rs | Administrator |
| ana@glasaj.rs, marko@glasaj.rs | Organizator |
| jelena@, nikola@, milica@, stefan@, tamara@glasaj.rs | Glasač |
| luka@glasaj.rs | Glasač (blokiran nalog) |

## Struktura

```
src/
├── app/            stranice (page.tsx) i REST API (app/api/**/route.ts)
├── components/     React komponente (dizajn sistem, glasanje, rezultati, editor)
├── db/             Drizzle šema, migracije, seed
├── hooks/          usePollStream (rezultati uživo), useDebounce
├── lib/            serverska logika (auth, prava, glasanje, rezultati, planer)
└── shared/         DTO tipovi zajednički za klijent i server
```

Detaljan plan je u [docs/PROJEKTNI-PLAN.md](docs/PROJEKTNI-PLAN.md).
