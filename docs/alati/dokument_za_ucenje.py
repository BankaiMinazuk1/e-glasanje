"""Generiše "Dokument za učenje" (docs/Dokument za ucenje.docx): detaljno objašnjenje celog koda.

Pokretanje (iz korena projekta):
    python -X utf8 docs/alati/dokument_za_ucenje.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
DIJ = os.path.join(ROOT, "docs", "slike", "dijagrami")
OUT = os.path.join(ROOT, "docs", "Dokument za ucenje.docx")

d = Doc(TEMPLATE)


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete: dokument za učenje")


# =====================================================================
# 0. UVOD
# =====================================================================
d.h1("Kako koristiti ovaj dokument")
d.p(
    "Ovaj dokument je namenjen članovima tima. Cilj mu je da svako od nas razume **ceo kod**, a ne samo deo koji je "
    "pisao, i da može da odgovori na pitanja na odbrani. Redosled poglavlja prati put jednog zahteva kroz aplikaciju: "
    "od baze podataka, preko serverske logike i REST API-ja, do React stranica u pregledaču."
)
d.bullets(
    [
        "**Poglavlje 2** je rečnik pojmova. Ako neki termin nije jasan (JWT, transakcija, SSE...), prvo pogledajte tu.",
        "**Poglavlja 3–7** objašnjavaju kod fajl po fajl, sa isečcima i obrazloženjem zašto je nešto urađeno baš tako.",
        "**Poglavlje 8** opisuje najvažnije tokove korak po korak (prijava, kreiranje ankete, glasanje, rezultati uživo).",
        "**Poglavlje 9** je bezbednost: od čega se aplikacija brani i kako.",
        "**Poglavlje 12** sadrži više od 60 pitanja koja profesor ili asistent mogu da postave, sa odgovorima.",
    ]
)
d.p(
    "Savet: dok čitate, otvorite isti fajl u VS Code-u. Putanje fajlova su uvek navedene u obliku `src/lib/votes.ts`. "
    "Komentari u kodu su na srpskom i često ponavljaju objašnjenja iz ovog dokumenta."
)

d.h2("Pokretanje projekta")
d.p("Potrebno je: Node.js 20 ili noviji, PostgreSQL 16/17 (lokalno ili preko Docker-a) i Git.")
d.numbered(
    [
        "Kopirati `.env.example` u `.env` i po potrebi izmeniti `DATABASE_URL` i `JWT_SECRET`.",
        "Pokrenuti bazu: `docker compose up -d` (ili koristiti lokalno instaliran PostgreSQL sa bazom `e_glasanje`).",
        "Instalirati pakete: `npm install`.",
        "Napraviti tabele: `npm run db:migrate` (izvršava SQL migracije iz `src/db/migrations`).",
        "Napuniti bazu test podacima: `npm run db:seed` (ili `npm run db:reset` da se sve obriše i napuni iznova).",
        "Pokrenuti razvojni server: `npm run dev`, pa otvoriti http://localhost:3000.",
    ]
)
d.table(
    ["Nalog", "Uloga", "Napomena"],
    [
        ["admin@glasaj.rs", "ADMIN", "administratorski panel"],
        ["ana@glasaj.rs, marko@glasaj.rs", "ORGANIZER", "imaju ankete i grupe"],
        ["jelena, nikola, milica, stefan, tamara @glasaj.rs", "VOTER", "obični glasači"],
        ["luka@glasaj.rs", "VOTER", "blokiran nalog (prijava se odbija)"],
    ],
    [38, 18, 44],
    caption="Demo nalozi (lozinka za sve je Lozinka123)",
)
d.h3("Skripte iz package.json")
d.table(
    ["Komanda", "Šta radi"],
    [
        ["npm run dev", "razvojni server sa automatskim osvežavanjem (HMR)"],
        ["npm run build / start", "produkcijski build i pokretanje"],
        ["npm run lint", "ESLint provera koda (pravila Next.js i React Hooks)"],
        ["npm run db:generate", "drizzle-kit poredi schema.ts sa bazom i pravi novu SQL migraciju"],
        ["npm run db:migrate", "izvršava migracije koje još nisu primenjene"],
        ["npm run db:seed / db:reset", "puni bazu demo podacima (reset prvo briše sve)"],
        ["npm run db:studio", "Drizzle Studio: pregled baze u pregledaču"],
    ],
    [32, 68],
)

# =====================================================================
# 1. PREGLED
# =====================================================================
d.h1("Pregled sistema")
d.p(
    "**Glasaj** je veb aplikacija za elektronsko glasanje i ankete. Organizator pravi anketu (pitanja više tipova), bira ko "
    "sme da glasa i u kom periodu, a glasači glasaju jednom. Rezultati se prikazuju grafikonima koji se osvežavaju "
    "uživo. Administrator upravlja korisnicima, moderira ankete i pregleda revizioni log."
)
d.h2("Uloge")
d.table(
    ["Uloga", "U bazi", "Šta može"],
    [
        ["Gost", "nije uloga (nije prijavljen)", "pregled javnih anketa i javnih rezultata, registracija, prijava"],
        ["Glasač", "VOTER", "glasa u anketama na koje ima pravo, vidi svoja glasanja, menja profil i lozinku"],
        ["Organizator", "ORGANIZER", "sve što i glasač + pravi, objavljuje, zatvara, klonira ankete, grupe, pozivi, CSV"],
        ["Administrator", "ADMIN", "sve + upravljanje korisnicima (uloga, blokiranje, brisanje), sve ankete, log, statistika"],
    ],
    [16, 22, 62],
)
d.h2("Tehnologije u jednoj rečenici")
d.table(
    ["Tehnologija", "Uloga u projektu"],
    [
        ["Next.js 16 (App Router)", "jedan projekat sadrži i frontend (React stranice) i backend (Route Handlers = REST API)"],
        ["React 19", "biblioteka za korisnički interfejs: komponente, stanje (state), hook-ovi"],
        ["TypeScript", "JavaScript sa tipovima: greške se hvataju pri pisanju, ne u radu"],
        ["PostgreSQL 17", "relaciona baza podataka"],
        ["Drizzle ORM", "pisanje SQL upita kroz TypeScript, šema baze u kodu, migracije"],
        ["Zod 4", "validacija podataka (iste šeme na klijentu i serveru)"],
        ["bcrypt", "heširanje lozinki"],
        ["jsonwebtoken (JWT)", "token za prijavu, čuva se u httpOnly kolačiću"],
        ["Tailwind CSS 4", "stilizovanje pomoću utility klasa direktno u JSX-u"],
        ["Recharts", "grafikoni (pita, stubići) za rezultate"],
        ["Server-Sent Events", "rezultati u realnom vremenu (server šalje pregledaču)"],
        ["Remix Icon", "ikonice"],
    ],
    [28, 72],
)
d.h2("Arhitektura")
d.image(os.path.join(DIJ, "arhitektura.png"), caption="Arhitektura sistema", width_in=6.3)
d.p(
    "Aplikacija je **monolit u slojevima**. Pregledač učitava React stranice i preko `fetch`-a poziva REST API "
    "(`/api/...`). Route Handler-i su tanki: provere prijave, validacija ulaza, poziv servisa iz `src/lib`, "
    "vraćanje JSON-a. Servisi (`polls.ts`, `votes.ts`, `results.ts`...) sadrže pravila poslovanja i rade sa bazom "
    "preko Drizzle-a. Za rezultate uživo postoji poseban kanal: SSE veza i event bus u memoriji servera."
)
d.h2("Struktura foldera")
d.code(
    """e-glasanje/
├─ src/
│  ├─ app/                  stranice (page.tsx) i API (api/**/route.ts)
│  │  ├─ api/               REST API: auth, users, polls, groups, admin
│  │  ├─ ankete/            lista i stranica ankete (glasanje, rezultati)
│  │  ├─ organizator/       kontrolna tabla, editor, grupe
│  │  ├─ admin/             administratorski panel
│  │  ├─ layout.tsx         zajednički layout (provajderi, meni, podnožje)
│  │  └─ globals.css        Tailwind i boje brenda
│  ├─ components/           React komponente (ui, editor, voting, results...)
│  ├─ hooks/                usePollStream, useDebounce
│  ├─ lib/                  serverska logika + api-client i format za klijent
│  ├─ db/                   schema.ts, index.ts, seed.ts, migrations/
│  ├─ shared/types.ts       DTO tipovi zajednički za server i klijent
│  ├─ proxy.ts              brza provera kolačića pre zaštićenih stranica
│  └─ instrumentation.ts    pokretanje planera pri startu servera
├─ docs/                    plan, dokumentacija, slike, alati za generisanje
├─ docker-compose.yml       PostgreSQL u kontejneru
├─ drizzle.config.ts        podešavanja za drizzle-kit
└─ .github/workflows/ci.yml automatska provera na GitHub-u""",
    title="Najvažniji folderi",
)
d.p(
    "Pravilo u Next.js App Router-u: **folder = URL**. Fajl `src/app/ankete/[id]/page.tsx` je stranica `/ankete/123`, "
    "a `src/app/api/polls/[id]/route.ts` je API ruta `/api/polls/123`. Uglaste zagrade označavaju dinamički deo "
    "putanje (parametar). Iz `route.ts` se izvoze funkcije nazvane po HTTP metodama: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`."
)

# =====================================================================
# 2. POJMOVNIK
# =====================================================================
d.h1("Rečnik pojmova")
d.p("Pojmovi su grupisani po oblastima. Uz svaki je navedeno gde se koristi u našem projektu.")

GLOSS = [
    ("Veb i HTTP", [
        ("HTTP", "Protokol zahtev–odgovor između klijenta (pregledača) i servera. Zahtev ima metodu, putanju, zaglavlja i "
                 "opciono telo; odgovor ima statusni kod, zaglavlja i telo."),
        ("HTTP metode", "GET čita, POST pravi novo ili pokreće akciju, PUT menja ceo resurs, PATCH menja deo, DELETE briše. "
                        "Kod nas: `PUT /api/polls/:id` menja celu anketu, `PATCH /api/users/me` samo ime i prezime."),
        ("Statusni kodovi", "200 OK, 201 Created (napravljeno), 400 Bad Request (loš ulaz), 401 Unauthorized (niste "
                            "prijavljeni), 403 Forbidden (prijavljeni ste, ali nemate pravo), 404 Not Found, 409 Conflict "
                            "(sukob, npr. već ste glasali), 429 Too Many Requests, 500 greška servera."),
        ("REST", "Stil API-ja: resursi imaju URL (`/api/polls/:id`), operacije su HTTP metode, odgovori su JSON, server ne "
                 "čuva stanje sesije između zahteva (stateless), sve što treba je u zahtevu (token u kolačiću)."),
        ("JSON", "Tekstualni format podataka `{\"kljuc\": \"vrednost\"}`. Svi naši API odgovori su JSON (osim CSV izvoza i SSE)."),
        ("Kolačić (cookie)", "Mali podatak koji server postavi zaglavljem `Set-Cookie`, a pregledač ga automatski šalje uz "
                             "svaki naredni zahtev ka istom sajtu. Mi u njemu čuvamo JWT (kolačić `auth`)."),
        ("httpOnly", "Oznaka kolačića: JavaScript na stranici ne može da ga pročita (`document.cookie`). Ako napadač ubaci "
                     "skriptu (XSS), ne može da ukrade token."),
        ("SameSite=Lax", "Pregledač ne šalje kolačić uz POST zahteve pokrenute sa drugog sajta. To je zaštita od CSRF napada."),
        ("CORS / same-origin", "Frontend i API su na istoj adresi (isti Next.js server), pa nema problema sa CORS-om i "
                               "kolačić se šalje automatski (`credentials: \"same-origin\"`)."),
    ]),
    ("Prijava i bezbednost", [
        ("Autentifikacija", "Provera KO je korisnik (prijava email + lozinka). Kod nas: `/api/auth/login` i JWT."),
        ("Autorizacija", "Provera ŠTA korisnik sme. Kod nas: `requireUser(req, [\"ADMIN\"])` i `getPollAccess`."),
        ("JWT", "JSON Web Token: tri dela odvojena tačkom, `header.payload.potpis`, kodirana Base64URL. Payload sadrži "
                "podatke (sub = id korisnika, email, ime, uloga, exp = rok). Potpis (HMAC SHA-256 tajnim ključem) "
                "garantuje da token niko nije menjao. Payload NIJE šifrovan, samo potpisan, zato u njega ne stavljamo lozinke."),
        ("HS256", "Simetričan algoritam potpisa: isti tajni ključ (`JWT_SECRET`) i potpisuje i proverava."),
        ("Heširanje", "Jednosmerna funkcija: iz heša se ne može dobiti lozinka. Pri prijavi heširamo unetu lozinku i "
                      "poredimo heševe. U bazi je samo `pass_hash`."),
        ("bcrypt", "Spor algoritam za heširanje lozinki sa ugrađenom solju (salt). Faktor 12 znači 2^12 rundi, oko 250 ms "
                   "po hešu, pa je pogađanje lozinki napamet (brute force) jako sporo."),
        ("Salt (so)", "Nasumični dodatak lozinki pre heširanja; ista lozinka kod dva korisnika daje različite heševe. "
                      "bcrypt ga čuva unutar samog heša."),
        ("XSS", "Ubacivanje zlonamernog JavaScript-a u stranicu. React automatski escape-uje tekst u JSX-u, a token je u "
                "httpOnly kolačiću."),
        ("CSRF", "Napad gde tuđi sajt natera pregledač da pošalje zahtev našem sajtu sa našim kolačićem. Štiti SameSite=Lax."),
        ("SQL injection", "Ubacivanje SQL koda kroz ulaz. Drizzle šalje vrednosti kao parametre ($1, $2), nikad ih ne "
                          "lepi u SQL tekst, pa injection nije moguć."),
        ("Rate limiting", "Ograničenje broja zahteva u vremenu (npr. 10 prijava u minuti po IP adresi) protiv pogađanja lozinki."),
        ("Timing napad", "Zaključivanje po vremenu odgovora. Ako bi odgovor za nepostojeći email bio brži, napadač bi "
                         "saznao koji email postoji. Zato radimo bcrypt poređenje i sa lažnim hešom."),
    ]),
    ("Baza podataka", [
        ("Relaciona baza", "Podaci u tabelama (redovi i kolone), veze preko stranih ključeva, upiti u SQL-u."),
        ("Primarni ključ (PK)", "Kolona koja jedinstveno identifikuje red. Kod nas uvek `id uuid` (osim `group_members` "
                                "gde je složeni ključ `(group_id, user_id)`)."),
        ("UUID", "128-bitni nasumični identifikator (npr. `3f2a...`). Ne otkriva redosled ni broj zapisa kao 1, 2, 3, "
                 "što je bitno za anonimnost listića."),
        ("Strani ključ (FK)", "Kolona koja pokazuje na PK druge tabele. `ON DELETE CASCADE` znači: obriši i zavisne redove; "
                              "`ON DELETE SET NULL`: postavi na NULL."),
        ("UNIQUE", "Ograničenje: kombinacija kolona ne sme da se ponovi. `UNIQUE(poll_id, user_id)` u `participations` "
                   "je srce pravila jedan glas po korisniku."),
        ("CHECK", "Ograničenje koje proverava uslov nad redom, npr. `ends_at > starts_at`."),
        ("Indeks", "Struktura (B-stablo) koja ubrzava pretragu po kolonama, kao indeks na kraju knjige."),
        ("Transakcija", "Grupa SQL naredbi koja se izvršava kao celina (ACID): ili sve uspe (COMMIT) ili ništa (ROLLBACK)."),
        ("ACID", "Atomicity (sve ili ništa), Consistency (ograničenja važe), Isolation (istovremene transakcije se ne "
                 "mešaju), Durability (posle COMMIT-a podatak ostaje i posle pada servera)."),
        ("Agregacija", "`COUNT`, `SUM`, `AVG` uz `GROUP BY`: baza sabira umesto aplikacije. Tako računamo rezultate."),
        ("Podupit (subquery)", "SELECT unutar drugog SELECT-a, npr. broj glasova za svaku anketu u listi."),
        ("ENUM", "Tip kolone sa unapred zadatim vrednostima (npr. `user_role`: VOTER, ORGANIZER, ADMIN)."),
        ("ORM", "Object-Relational Mapping: rad sa bazom kroz objekte i funkcije jezika umesto ručnog SQL-a. Mi koristimo Drizzle."),
        ("Migracija", "SQL fajl koji menja šemu baze (CREATE TABLE, ALTER...). Čuva se u Git-u, pa svi imaju istu bazu."),
        ("Seed", "Skripta koja puni bazu početnim (demo) podacima: `src/db/seed.ts`."),
        ("Connection pool", "Skup otvorenih konekcija ka bazi koje se ponovo koriste; otvaranje nove konekcije je skupo."),
    ]),
    ("React i Next.js", [
        ("Komponenta", "Funkcija koja vraća JSX (HTML-oliki zapis). Npr. `<PollCard poll={p} />`."),
        ("Props", "Ulazni parametri komponente (`poll`, `onVoted`...)."),
        ("State (stanje)", "`useState`: podatak koji kad se promeni, React ponovo iscrta komponentu."),
        ("useEffect", "Kod koji se izvršava posle iscrtavanja, za spoljne stvari: učitavanje podataka, otvaranje SSE veze, "
                      "tajmeri. Funkcija koju vrati je čišćenje (cleanup)."),
        ("useRef", "Promenljiva koja preživljava iscrtavanja ali njena promena ne izaziva novo iscrtavanje."),
        ("useMemo / useCallback", "Pamćenje vrednosti/funkcije između iscrtavanja da se ne bi pravile iznova."),
        ("Context", "Način da se podatak (npr. prijavljeni korisnik) prosledi celom stablu komponenti bez prosleđivanja "
                    "kroz props. Kod nas `AuthProvider` i `ToastProvider`."),
        ("Hook", "Funkcija koja počinje sa `use` i koristi React mogućnosti. Pravimo i svoje: `useAuth`, `usePollStream`, `useDebounce`."),
        ("\"use client\"", "Oznaka na vrhu fajla: komponenta radi u pregledaču (može da koristi state i efekte). Bez nje "
                           "komponenta je serverska. Naše stranice su klijentske jer zavise od prijavljenog korisnika."),
        ("App Router", "Next.js sistem rutiranja zasnovan na folderima unutar `src/app`."),
        ("Route Handler", "Fajl `route.ts` koji izvozi `GET`, `POST`... i prima standardni `Request`, a vraća `Response`. "
                          "To je naš backend, tj. REST API."),
        ("Layout", "`layout.tsx` obavija sve stranice ispod sebe (meni, podnožje, provajderi)."),
        ("Proxy (middleware)", "`src/proxy.ts` se izvršava pre zahteva za zaštićene stranice; u Next.js 16 middleware je "
                               "preimenovan u proxy."),
        ("HMR", "Hot Module Replacement: u razvoju se izmenjeni moduli ponovo učitavaju bez restarta servera. Zbog toga "
                "pool baze, event bus i planer čuvamo na `globalThis`."),
    ]),
    ("Ostalo", [
        ("Zod", "Biblioteka za opis oblika podataka i validaciju. `schema.parse(x)` vraća tipizovane podatke ili baca ZodError."),
        ("DTO", "Data Transfer Object: oblik podatka koji API šalje (npr. `UserDto` bez heša lozinke). Tipovi su u `src/shared/types.ts`."),
        ("SSE", "Server-Sent Events: jednosmerna, stalno otvorena HTTP veza preko koje server šalje događaje pregledaču. "
                "Pregledač ih prima ugrađenim `EventSource` objektom koji se sam ponovo poveže ako veza pukne."),
        ("WebSocket", "Dvosmerna veza. Nama treba samo smer server → klijent, pa je SSE jednostavniji i radi kroz običan Route Handler."),
        ("EventEmitter", "Node.js objekat za objavi/pretplati se (publish/subscribe) unutar jednog procesa. Naš event bus."),
        ("Borda metod", "Bodovanje rangiranja: sa n opcija, 1. mesto dobija n bodova, 2. mesto n-1, ..., poslednje 1 bod."),
        ("CSV", "Tekstualna tabela, vrednosti odvojene separatorom. Mi koristimo `;` i BOM da Excel ispravno prikaže č, ć, š."),
        ("CI", "Continuous Integration: GitHub pri svakom push-u sam instalira projekat, pokrene lint, proveru tipova, "
               "migracije, seed i build."),
    ]),
]
for group, items in GLOSS:
    d.h2(group)
    d.table(["Pojam", "Objašnjenje"], [[t, e] for t, e in items], [22, 78], font_sz=19)

# =====================================================================
# 3. BAZA PODATAKA
# =====================================================================
d.h1("Baza podataka")
d.p(
    "Šema baze je opisana u TypeScript-u u fajlu `src/db/schema.ts`. Iz nje drizzle-kit pravi SQL migraciju "
    "(`src/db/migrations/0000_init.sql`), a TypeScript iz nje izvodi tipove redova (`User`, `Poll`...). Imamo **11 "
    "tabela** i **6 ENUM tipova**."
)
d.image(os.path.join(DIJ, "er-pregled.png"), caption="Pregled tabela i veza", width_in=6.3)
d.h2("ENUM tipovi")
d.table(
    ["ENUM", "Vrednosti", "Značenje"],
    [
        ["user_role", "VOTER, ORGANIZER, ADMIN", "uloga korisnika (gost nije u bazi)"],
        ["poll_type", "ELECTION, SURVEY", "formalno glasanje ili anketa (utiče na prikaz)"],
        ["poll_status", "DRAFT, SCHEDULED, ACTIVE, CLOSED, ARCHIVED", "životni ciklus ankete"],
        ["access_mode", "PUBLIC, RESTRICTED", "svi prijavljeni ili samo pozvani"],
        ["results_visibility", "LIVE, AFTER_VOTE, AFTER_CLOSE", "kada učesnici vide rezultate"],
        ["question_type", "SINGLE_CHOICE, MULTIPLE_CHOICE, RANKING, RATING, TEXT", "tip pitanja"],
    ],
    [22, 40, 38],
)
d.h2("Tabele jedna po jedna")
TABLES = [
    ("users", "Korisnici sistema.",
     ["id uuid PK (defaultRandom = gen_random_uuid())", "first_name, last_name varchar(80)",
      "email varchar(255) UNIQUE: ne mogu dva naloga sa istim emailom",
      "pass_hash: bcrypt heš, nikad sama lozinka", "role user_role default VOTER: svako ko se registruje je glasač",
      "is_blocked boolean: blokiran korisnik ne može da se prijavi, a postojeći token mu prestaje da važi",
      "created_at timestamptz",
      "last_login_at timestamptz: vreme poslednje prijave; dodata migracijom 0001, upisuje se u login ruti, admin je vidi u listi korisnika"]),
    ("groups", "Imenovane grupe korisnika (npr. Studentski parlament) za brzo pozivanje u ograničene ankete.",
     ["owner_id FK → users ON DELETE CASCADE: brisanjem organizatora brišu se i njegove grupe",
      "name varchar(120), description varchar(1000) (proširena migracijom 0002)"]),
    ("group_members", "Veza više-prema-više između korisnika i grupa.",
     ["složeni PK (group_id, user_id): isti korisnik ne može dvaput u istu grupu",
      "oba FK sa CASCADE", "created_at = kada je dodat"]),
    ("polls", "Ankete i glasanja.",
     ["title, description, type, status (default DRAFT), access_mode, is_anonymous (default true), results_visibility",
      "starts_at, ends_at: period glasanja; CHECK polls_time_range_check: ends_at > starts_at",
      "published_at: kada je objavljena; closed_at: kada je stvarno zatvorena (ručno ili istekom)",
      "owner_id FK → users CASCADE",
      "indeksi: (status, ends_at) za planer i owner_id za listu mojih anketa"]),
    ("questions", "Pitanja u anketi.",
     ["poll_id FK CASCADE, type, text, description, is_required, position (redosled)",
      "min_choices, max_choices: samo za MULTIPLE_CHOICE; CHECK min <= max",
      "scale_min, scale_max, scale_min_label, scale_max_label: samo za RATING; CHECK min < max",
      "max_length: samo za TEXT",
      "kolone koje ne važe za dati tip su NULL (jedna tabela za sve tipove umesto pet tabela)"]),
    ("options", "Ponuđeni odgovori za SINGLE_CHOICE, MULTIPLE_CHOICE i RANKING.",
     ["question_id FK CASCADE, text varchar(500) (proširena migracijom 0002), position; CHECK position > 0 (migracija 0003)"]),
    ("poll_invites", "Ko sme da glasa u RESTRICTED anketi: pojedinac ILI grupa.",
     ["user_id i group_id su oba nullable, ali CHECK poll_invites_target_check zahteva da je tačno jedno popunjeno",
      "UNIQUE(poll_id, user_id) i UNIQUE(poll_id, group_id): nema duplih poziva",
      "poziv grupe je dinamičan: ko se kasnije doda u grupu, i on ima pravo glasa"]),
    ("participations", "Evidencija DA JE korisnik glasao (ne i KAKO).",
     ["poll_id, user_id, voted_at", "**UNIQUE(poll_id, user_id)**: garancija jednog glasa po korisniku na nivou baze"]),
    ("ballots", "Glasački listić: sadržaj glasa.",
     ["poll_id FK CASCADE", "voter_id FK → users ON DELETE SET NULL; **NULL kod anonimnih anketa**",
      "created_at je takođe **NULL kod anonimnih**, da se listić ne bi uparivao sa participations.voted_at po vremenu",
      "id je nasumičan UUID, pa ni redosled upisa ne otkriva ništa"]),
    ("answers", "Odgovor na jedno pitanje u okviru listića.",
     ["ballot_id FK CASCADE, question_id FK CASCADE",
      "option_id: izabrana opcija (SINGLE: 1 red, MULTIPLE: po red za svaku opciju, RANKING: po red za svaku opciju)",
      "rank: pozicija u rangiranju (1 = prvo mesto); numeric_value: ocena; text_value: slobodan tekst",
      "indeksi (question_id, option_id) i (ballot_id) ubrzavaju agregaciju rezultata"]),
    ("audit_logs", "Revizioni log: ko, kada, šta.",
     ["actor_id FK SET NULL (log ostaje i kad se korisnik obriše), action, entity_type, entity_id, metadata jsonb",
      "indeks po created_at za sortiranje; **nikad ne sadrži sadržaj glasa**"]),
]
for name, desc, cols in TABLES:
    d.h3(name)
    d.p(desc)
    d.bullets(cols)

d.h2("Zašto su učešće i listić odvojeni")
d.p(
    "Ovo je najvažnija odluka u modelu podataka i skoro sigurno pitanje na odbrani. Da bismo istovremeno imali "
    "**jedan glas po korisniku** i **anonimnost**, podatke o glasanju delimo u dve tabele:"
)
d.table(
    ["", "participations", "ballots + answers"],
    [
        ["Šta čuva", "KO je glasao i KADA", "ŠTA je glasano"],
        ["Veza sa korisnikom", "da (user_id)", "kod anonimnih ne (voter_id = NULL)"],
        ["Svrha", "sprečava drugi glas (UNIQUE)", "računanje rezultata"],
    ],
    [22, 39, 39],
)
d.p(
    "Između te dve tabele **ne postoji kolona koja ih povezuje**. Oba reda se upisuju u istoj transakciji, ali kada se "
    "transakcija završi, u bazi ne ostaje trag koji listić pripada kom učešću: listić nema `voter_id`, nema vreme, a "
    "`id` je nasumičan UUID. Zato ni administrator sa pristupom bazi ne može da sazna kako je neko glasao. Kod "
    "poimeničnih anketa (`is_anonymous = false`) `voter_id` i `created_at` se popunjavaju i organizator vidi odgovore po učesniku."
)
d.image(os.path.join(DIJ, "er-glasanje.png"), caption="Tabele za glasanje", width_in=6.0)

d.h2("Kaskadno brisanje")
d.bullets(
    [
        "Brisanje ankete briše njena pitanja, opcije, pozive, učešća, listiće i odgovore (sve `CASCADE`).",
        "Brisanje korisnika briše njegove ankete i grupe, članstva i učešća; listići poimeničnih anketa ostaju sa "
        "`voter_id = NULL` (`SET NULL`), pa se rezultati tuđih anketa ne menjaju. Audit log ostaje sa `actor_id = NULL`.",
        "Brisanje grupe briše članstva i pozive te grupe.",
    ]
)

d.h2("Drizzle šema u kodu")
d.code(
    """export const participations = pgTable(
  "participations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id").notNull()
      .references(() => polls.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    votedAt: timestamp("voted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("participations_poll_user_uq").on(t.pollId, t.userId)],
);""",
    title="src/db/schema.ts (isečak)",
)
d.p(
    "Objašnjenje: `pgTable(ime, kolone, ograničenja)`. Prvi argument kolone (npr. `\"poll_id\"`) je ime u bazi "
    "(snake_case), a ključ objekta (`pollId`) je ime u TypeScript-u (camelCase). `.references()` pravi strani ključ, "
    "`unique(...).on(...)` pravi UNIQUE ograničenje. Na dnu fajla su `relations(...)` definicije: one ne prave ništa u "
    "bazi, nego omogućavaju Drizzle-ovom relacionom API-ju upite tipa "
    "`db.query.polls.findFirst({ with: { questions: { with: { options: true } } } })` koji vraćaju ugnežđene objekte."
)
d.p(
    "`timestamp(..., { withTimezone: true })` je PostgreSQL tip `timestamptz`: vreme se čuva u UTC-u, a pregledač ga "
    "prikazuje u lokalnoj zoni. Zato nema problema sa vremenskim zonama pri poređenju sa `now()`."
)
d.h2("Konekcija: src/db/index.ts")
d.code(
    """const globalForDb = globalThis as unknown as { pgPool?: Pool };
const pool = globalForDb.pgPool ??
  new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;
export const db = drizzle(pool, { schema });""",
    title="src/db/index.ts",
)
d.bullets(
    [
        "`Pool` iz paketa `pg` drži najviše 10 konekcija koje se ponovo koriste.",
        "Pool se čuva na `globalThis` jer Next.js u razvoju (HMR) ponovo učitava module; bez toga bi svaka izmena "
        "koda otvorila novih 10 konekcija i baza bi uskoro odbila nove.",
        "`drizzle(pool, { schema })` pravi `db` objekat; prosleđena šema omogućava `db.query...` relacioni API.",
        "Tip `Tx` je tip objekta transakcije, da bi funkcije (npr. `audit`, `insertQuestions`) mogle da rade i unutar transakcije.",
    ]
)
d.h2("Migracije i seed")
d.p(
    "`drizzle.config.ts` kaže drizzle-kit-u gde je šema i gde da piše migracije. Tok rada pri izmeni baze: izmeni se "
    "`schema.ts` → `npm run db:generate` (nastane novi SQL fajl) → `npm run db:migrate` (primeni ga). Drizzle u tabeli "
    "`__drizzle_migrations` pamti koje su migracije već primenjene."
)
d.p("Projekat ima četiri migracije različitih tipova (sve su u folderu `src/db/migrations`):")
d.table(
    ["Migracija", "Tip", "Šta radi"],
    [
        ["0000_init", "kreiranje tabela i stranih ključeva", "CREATE TYPE (enum), CREATE TABLE za svih 11 tabela, FOREIGN KEY, UNIQUE, CHECK, indeksi"],
        ["0001_users_last_login", "dodavanje kolone", "ALTER TABLE users ADD COLUMN last_login_at"],
        ["0002_widen_text_columns", "izmena postojeće kolone", "ALTER COLUMN ... SET DATA TYPE: groups.description 500 → 1000, options.text 300 → 500"],
        ["0003_constraints_and_indexes", "dodatna ograničenja i indeks", "ADD CONSTRAINT CHECK (position > 0, max_length > 0) i CREATE INDEX participations(user_id)"],
    ],
    [26, 26, 48],
    font_sz=18,
)
d.p(
    "Svaka migracija je nastala istim tokom: izmena u `schema.ts` (uz komentar \"migracija 000N\"), pa "
    "`npx drizzle-kit generate --name ime` i `npm run db:migrate`. Uz svaki SQL fajl drizzle-kit čuva i snimak šeme "
    "(`meta/000N_snapshot.json`), po kome sledeći put zna šta se promenilo."
)
d.p(
    "`src/db/seed.ts` pravi 9 korisnika (admin, 2 organizatora, 6 glasača od kojih je jedan blokiran), grupe, 5+ anketa "
    "različitih tipova i statusa i glasove. Vremena anketa računa **relativno od trenutka pokretanja** (npr. aktivna "
    "anketa počela pre 2 dana, traje još 5), pa demo uvek izgleda ažurno. Glasove upisuje istom logikom kao prava "
    "aplikacija (participation + ballot + answers). `--reset` prvo izvrši `TRUNCATE` svih tabela."
)

# =====================================================================
# 4. BACKEND INFRASTRUKTURA
# =====================================================================
d.h1("Backend: infrastruktura")
d.p(
    "Ovo su fajlovi u `src/lib` koje koriste sve API rute. Kada se razume ovih nekoliko fajlova, svaka ruta se čita za minut."
)
d.h2("Tok jednog API zahteva")
d.numbered(
    [
        "Pregledač pošalje npr. `POST /api/polls/123/votes` sa JSON telom; kolačić `auth` ide automatski.",
        "Next.js pronađe `src/app/api/polls/[id]/votes/route.ts` i pozove izvezenu funkciju `POST`.",
        "Funkcija je obmotana sa `route(...)`: sve greške koje se bace unutra pretvaraju se u JSON odgovor.",
        "`rateLimit(...)` proveri da IP nije poslao previše zahteva (inače 429).",
        "`requireUser(req)` pročita token, proveri potpis, učita korisnika iz baze (inače 401/403).",
        "`parseBody(req, voteInputSchema)` pročita JSON i validira ga Zod-om (inače 400 sa greškama po poljima).",
        "Poziva se servis `castVote(...)` koji primenjuje pravila i radi transakciju.",
        "Vraća se `NextResponse.json(..., { status: 201 })`.",
    ]
)
d.h2("src/lib/http.ts: greške i omotač route()")
d.code(
    """export class HttpError extends Error {
  constructor(public status: number, public code: string,
              message: string, public details?: unknown) { super(message); }
}
export const badRequest = (msg, details?) => new HttpError(400, "BAD_REQUEST", msg, details);
export const unauthorized = (msg = "Morate biti prijavljeni.") => new HttpError(401, ...);
export const forbidden = ...403;  export const notFound = ...404;
export const conflict = (msg) => new HttpError(409, "CONFLICT", msg);

export function route(handler) {
  return async (req, ctx) => {
    try { return await handler(req, ctx); }
    catch (err) {
      if (err instanceof HttpError) return errorResponse(err.status, err.code, ...);
      if (err instanceof ZodError) return errorResponse(400, "VALIDATION_ERROR", ...);
      console.error("[API] Neočekivana greška:", err);
      return errorResponse(500, "INTERNAL_ERROR", "Došlo je do greške na serveru.");
    }
  };
}""",
    title="src/lib/http.ts (skraćeno)",
)
d.p(
    "Ideja: u bilo kom servisu dovoljno je napisati `throw notFound(\"Anketa ne postoji.\")` i klijent dobija "
    "status 404 i telo `{ \"error\": { \"code\": \"NOT_FOUND\", \"message\": \"Anketa ne postoji.\" } }`. Nema "
    "ponavljanja try/catch-a u svakoj ruti. Neočekivane greške (npr. pala baza) se loguju na serveru, a klijentu "
    "se vraća opšta poruka, bez detalja koji bi mogli da pomognu napadaču."
)
d.bullets(
    [
        "`zodDetails` pretvara Zod greške u `{ \"questions.0.options\": \"Potrebne su bar 2 opcije.\" }`: ključ je putanja "
        "polja, pa forma na frontendu može da prikaže grešku tačno ispod polja.",
        "`parseBody` vraća 400 ako telo nije ispravan JSON, pa poziva `schema.parse` (baca ZodError).",
        "`parseQuery` pravi objekat od `?page=2&q=...` i validira ga (Zod `coerce` pretvara tekst \"2\" u broj).",
        "`assertUuid` proverava format id-a iz URL-a; bez toga bi PostgreSQL bacio grešku za `/api/polls/abc` i dobili bismo 500 umesto 404.",
        "`isUniqueViolation` prepoznaje PostgreSQL kod greške **23505** (kršenje UNIQUE ograničenja), da bismo ga pretvorili u 409.",
        "`getClientIp` čita `x-forwarded-for` (iza proksija) za rate limit.",
    ]
)
d.h2("src/lib/auth.ts: JWT i kolačić")
d.code(
    """export const AUTH_COOKIE = "auth";
export function signAuthToken(claims: JwtUserClaims): string {
  const expiresIn = process.env.JWT_EXPIRES ?? "7d";
  return jwt.sign(claims, getSecret(), { algorithm: "HS256", expiresIn });
}
export function verifyAuthToken(token: string): JwtUserClaims {
  const payload = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
  ...
}
export function cookieOpts() {
  return { httpOnly: true, sameSite: "lax", path: "/",
           secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 7 };
}""",
    title="src/lib/auth.ts (skraćeno)",
)
d.bullets(
    [
        "Token sadrži `sub` (id korisnika), `email`, `name`, `role`, a biblioteka dodaje `iat` (izdat) i `exp` (ističe).",
        "`algorithms: [\"HS256\"]` pri proveri je bitno: sprečava napad gde napadač u header-u napiše `alg: none`.",
        "`secure` je uključen samo u produkciji jer lokalno radimo preko HTTP-a, a secure kolačić ide samo preko HTTPS-a.",
        "Ako `JWT_SECRET` nije postavljen, server odmah baca grešku umesto da potpisuje praznim ključem.",
    ]
)
d.h2("src/lib/session.ts: ko je prijavljen")
d.code(
    """export function readToken(req: Request): string | null {
  // 1) kolačić "auth" (pregledač)  2) Authorization: Bearer <token> (Postman)
}
export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const token = readToken(req);
  if (!token) return null;
  try {
    const claims = verifyAuthToken(token);
    const [u] = await db.select({...}).from(users).where(eq(users.id, claims.sub));
    if (!u || u.isBlocked) return null;
    return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role };
  } catch { return null; }
}
export async function requireUser(req: Request, roles?: UserRole[]) {
  const user = await getSessionUser(req);
  if (!user) throw unauthorized();
  if (roles && !roles.includes(user.role)) throw forbidden();
  return user;
}""",
    title="src/lib/session.ts (skraćeno)",
)
d.p(
    "**Zašto čitamo korisnika iz baze iako token već sadrži ulogu?** Zato što JWT važi 7 dana i ne može se "
    "\"opozvati\". Da verujemo samo tokenu, korisnik kome admin oduzme ulogu organizatora ili ga blokira i dalje bi "
    "imao stara prava do isteka tokena. Ovako je svaka promena trenutna. Cena je jedan brz SELECT po primarnom ključu "
    "po zahtevu, što je zanemarljivo."
)
d.p(
    "`getSessionUser` se koristi tamo gde je prijava opciona (npr. `GET /api/polls/:id`: gost vidi javnu anketu, "
    "prijavljen korisnik dobija i informaciju da li je glasao). `requireUser` se koristi gde je prijava obavezna; sa "
    "drugim argumentom proverava i ulogu: `requireUser(req, [\"ORGANIZER\", \"ADMIN\"])`."
)
d.h2("src/lib/rate-limit.ts")
d.p(
    "Jednostavan **fixed window** brojač u memoriji: za ključ `ime:IP` čuva `{ count, resetAt }`. Prvi zahtev otvara "
    "prozor (npr. 60 s); svaki sledeći povećava brojač; kad pređe limit, baca se 429 sa porukom koliko sekundi treba "
    "sačekati. Mapa je na `globalThis` (zbog HMR-a). Ograničenje: radi za jednu instancu servera; za više instanci bi "
    "se brojači čuvali u Redis-u."
)
d.table(
    ["Ruta", "Limit"],
    [
        ["POST /api/auth/login", "10 / minut po IP"],
        ["POST /api/auth/register", "10 / minut po IP"],
        ["POST /api/polls/:id/votes", "20 / minut po IP"],
        ["PATCH /api/users/me/password", "10 / minut po IP"],
    ],
    [55, 45],
)
d.h2("src/lib/audit.ts: revizioni log")
d.p(
    "Funkcija `audit({ actorId, action, entityType, entityId, metadata }, tx?)` upisuje red u `audit_logs`. Tip "
    "`AuditAction` nabraja 26 dozvoljenih radnji (USER_LOGIN, POLL_PUBLISHED, VOTE_CAST, GROUP_MEMBER_ADDED...), pa "
    "TypeScript ne dozvoljava grešku u kucanju. Opcioni `tx` omogućava da se log upiše **u istoj transakciji** kao i "
    "radnja (npr. glasanje): ako transakcija padne, nema ni loga. Za glasanje se beleži samo `VOTE_CAST` sa id-em "
    "ankete, nikad sadržaj glasa."
)
d.h2("src/proxy.ts: zaštita stranica")
d.code(
    """export function proxy(request: NextRequest) {
  if (!request.cookies.has("auth")) {
    const url = new URL("/prijava", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/moja-glasanja/:path*", "/profil/:path*", "/organizator/:path*", "/admin/:path*"],
};""",
    title="src/proxy.ts",
)
d.p(
    "Proxy proverava samo **da li kolačić postoji** (optimistična provera), bez provere potpisa, jer bi to zahtevalo "
    "učitavanje `jsonwebtoken` i bazu pri svakom zahtevu za stranicu. Cilj je samo UX: neprijavljen korisnik odmah "
    "dobija prijavu sa `?next=` (posle prijave se vraća gde je krenuo). **Prava zaštita su API rute**: i da neko "
    "zaobiđe proxy ili `RequireRole`, bez ispravnog tokena ne dobija nikakve podatke."
)
d.h2("src/instrumentation.ts")
d.p(
    "Next.js poziva `register()` jednom pri pokretanju servera. Tu pokrećemo planer (`startScheduler`), ali samo u "
    "Node.js okruženju i ne tokom `next build` (inače bi build pokušao da se poveže na bazu i nikad se ne bi završio "
    "zbog `setInterval`)."
)

# =====================================================================
# 5. DOMENSKA LOGIKA
# =====================================================================
d.h1("Backend: pravila poslovanja")
d.h2("src/lib/validation.ts: Zod šeme")
d.p(
    "Sve šeme za ulazne podatke su na jednom mestu i **koriste ih i server i frontend** (`PollEditor` poziva "
    "`pollInputSchema.safeParse`). Tako se pravila ne mogu razići."
)
d.table(
    ["Šema", "Pravila"],
    [
        ["registerSchema", "ime/prezime 2–80 znakova (trim), email se prevodi u mala slova i proverava, lozinka min 8, bar jedno slovo i jedan broj"],
        ["loginSchema", "email (mala slova) i lozinka neprazni; namerno bez pravila jačine, da ne otkrivamo pravila napadaču"],
        ["changePasswordSchema", "trenutna lozinka + nova lozinka sa istim pravilima kao pri registraciji"],
        ["adminUpdateUserSchema", "role i/ili isBlocked; `.refine` zahteva bar jedno"],
        ["questionInputSchema", "tip, tekst 3–500, opcije max 30, polja za skalu (0–10), maxLength 10–5000"],
        ["pollInputSchema", "naslov 3–200, datumi (`z.coerce.date`), 1–50 pitanja + `superRefine` pravila ispod"],
        ["inviteInputSchema", "ili email ili groupId, ne oba (`!!email !== !!groupId`)"],
        ["voteInputSchema", "niz odgovora; svaki ima questionId i jedno od: optionId, optionIds, value, text"],
        ["paginationSchema", "page >= 1, pageSize 1–100 (default 12)"],
        ["pollListQuerySchema", "q, status, type, sort (newest, ending, popular)"],
    ],
    [28, 72],
)
d.p("`superRefine` u `pollInputSchema` proverava pravila koja zavise od više polja:")
d.bullets(
    [
        "kraj mora biti posle početka;",
        "pitanja sa izborom i rangiranjem moraju imati bar 2 opcije, i opcije se ne smeju ponavljati (bez obzira na velika/mala slova);",
        "za višestruki izbor: min <= max i max <= broj opcija;",
        "za ocenu: donja granica skale manja od gornje.",
    ]
)
d.p(
    "Greška nosi `path` (npr. `[\"questions\", 2, \"options\"]`), pa korisnik vidi poruku baš kod trećeg pitanja."
)

d.h2("src/lib/polls.ts: status i prava pristupa")
d.h3("effectiveStatus: stvarni status u ovom trenutku")
d.code(
    """export function effectiveStatus(p, now = new Date()): PollStatus {
  if (p.status === "DRAFT" || p.status === "ARCHIVED") return p.status;
  if (p.status === "CLOSED" || p.closedAt) return "CLOSED";
  if (now >= p.endsAt) return "CLOSED";
  if (now < p.startsAt) return "SCHEDULED";
  return "ACTIVE";
}""",
    title="src/lib/polls.ts",
)
d.p(
    "Status u bazi menja planer svakih 15 s. Da glasanje ne bi zavisilo od planera (npr. ako zakasni ili server bude "
    "ugašen u trenutku isteka), status se **uvek računa iz vremena**. Primer: anketa ističe u 12:00:00, planer je "
    "poslednji put radio u 11:59:55. Glas u 12:00:03 se odbija jer `effectiveStatus` već vraća CLOSED, iako u bazi "
    "piše ACTIVE. `statusFilter` je isto pravilo napisano u SQL-u, za filtriranje lista u bazi (`now()` je vreme baze)."
)
d.h3("getPollAccess: sva pravila na jednom mestu")
d.p(
    "Funkcija vraća objekat sa poljima `status`, `canView`, `canManage`, `hasVoted`, `canVote`, `canSeeResults` i "
    "`voteBlockedReason`. Koriste je detalji ankete, glasanje, rezultati i SSE stream, pa su pravila svuda ista."
)
d.table(
    ["Pravo", "Kada je true"],
    [
        ["canManage", "korisnik je ADMIN ili vlasnik ankete"],
        ["canView", "canManage, ILI (anketa je objavljena I (PUBLIC ili je korisnik pozvan))"],
        ["canVote", "prijavljen, nije glasao, objavljena, ima pristup, status ACTIVE (inače voteBlockedReason kaže zašto)"],
        ["canSeeResults", "canManage; ili LIVE; ili AFTER_VOTE i (glasao ili zatvorena); ili AFTER_CLOSE i zatvorena"],
    ],
    [22, 78],
)
d.p(
    "Redosled provera u `voteBlockedReason` je bitan jer korisnik vidi prvi razlog: \"Prijavite se\" → \"Već ste "
    "glasali\" → \"Anketa nije objavljena\" → \"Niste na listi\" → \"Glasanje još nije počelo\" → \"Glasanje je završeno\"."
)
d.p(
    "`isInvited` jednim upitom proverava i direktan poziv i poziv preko grupe: `poll_invites LEFT JOIN group_members` "
    "gde je `poll_invites.user_id = korisnik` ILI `group_members.user_id = korisnik`."
)
d.h3("loadViewablePoll i loadManagedPoll: 404 umesto 403")
d.p(
    "Ako korisnik nema pravo da vidi anketu (npr. tuđ nacrt ili ograničena anketa na koju nije pozvan), vraćamo **404, "
    "ne 403**. Odgovor 403 bi otkrio da anketa sa tim id-em postoji. Isto važi za `loadManagedPoll` (upravljanje tuđom anketom) i `loadManagedGroup`."
)
d.h3("Liste i DTO")
d.p(
    "`pollListColumns` su kolone za liste, uključujući dva podupita: broj pitanja i broj glasova po anketi. "
    "`toPollSummary` pretvara red iz baze u `PollSummaryDto`: datume u ISO tekst, status u `effectiveStatus`. "
    "`getPollDetail` učitava anketu sa vlasnikom, pitanjima i opcijama (sortirano po `position`) i dodaje `permissions` "
    "za trenutnog korisnika, da frontend zna da li da prikaže formu za glasanje ili rezultate."
)
d.p(
    "Zamka na koju smo naišli: u Drizzle `sql` podupitu, `${polls.id}` se ispisuje kao `\"id\"` bez imena tabele, pa "
    "bi podupit `WHERE q.poll_id = \"id\"` poredio sa kolonom unutrašnje tabele i brojevi bi bili pogrešni. Zato je u "
    "podupitima napisano doslovno `\"polls\".\"id\"`."
)
d.h3("insertQuestions i pollValues")
d.p(
    "`insertQuestions(tx, pollId, pitanja)` upisuje pitanja redom (`position = index + 1`) i, za tipove sa izborom, "
    "njihove opcije. Polja koja ne važe za dati tip upisuje kao NULL i postavlja podrazumevane vrednosti (skala 1–5, "
    "maxLength 1000, maxChoices = broj opcija). Koristi se pri kreiranju, izmeni i kloniranju ankete."
)

d.h2("src/lib/votes.ts: predaja glasa")
d.p("Ovo je srce aplikacije. Funkcija `castVote(pollId, user, input)` ima četiri koraka.")
d.h3("Korak 1: prava")
d.p(
    "Učitava anketu sa pitanjima i opcijama i poziva `getPollAccess`. Ako ne sme da je vidi → 404; ako je već glasao → "
    "409; ako ne sme da glasa → 403 sa razlogom."
)
d.h3("Korak 2: validacija odgovora po tipu pitanja")
d.p(
    "Zod je proverio samo oblik (UUID-ovi, brojevi). Ovde se proverava značenje, prema podešavanjima svakog pitanja. "
    "Najpre se odbijaju odgovori na pitanja koja nisu u ovoj anketi. Zatim za svako pitanje:"
)
d.table(
    ["Tip", "Provera", "Šta se upisuje u answers"],
    [
        ["SINGLE_CHOICE", "obavezno → mora optionId; opcija mora pripadati pitanju", "1 red sa option_id"],
        ["MULTIPLE_CHOICE", "duplikati se uklanjaju (Set); sve opcije iz pitanja; broj između min i max", "po 1 red za svaku izabranu opciju"],
        ["RANKING", "niz mora sadržati SVE opcije tačno jednom", "po 1 red za svaku opciju sa rank = 1, 2, 3..."],
        ["RATING", "vrednost u opsegu [scaleMin, scaleMax]", "1 red sa numeric_value"],
        ["TEXT", "trim, neprazan ako je obavezno, dužina <= maxLength", "1 red sa text_value"],
    ],
    [20, 46, 34],
)
d.p(
    "Greške se skupljaju u `fieldErrors` po id-u pitanja i vraćaju odjednom (400), pa korisnik vidi sve problematična "
    "pitanja, ne samo prvo. Neobavezno pitanje bez odgovora se preskače (ne upisuje se ništa)."
)
d.h3("Korak 3: transakcija")
d.code(
    """await db.transaction(async (tx) => {
  if (effectiveStatus(poll, new Date()) !== "ACTIVE") throw forbidden("Glasanje je završeno.");
  await tx.insert(participations).values({ pollId: poll.id, userId: user.id, votedAt: now });
  const [ballot] = await tx.insert(ballots).values({
    pollId: poll.id,
    voterId: poll.isAnonymous ? null : user.id,
    createdAt: poll.isAnonymous ? null : now,
  }).returning({ id: ballots.id });
  if (rows.length) await tx.insert(answers).values(rows.map((r) => ({ ...r, ballotId: ballot.id })));
  await audit({ actorId: user.id, action: "VOTE_CAST", entityType: "poll", entityId: poll.id }, tx);
});
// catch: if (isUniqueViolation(err)) throw conflict("Već ste glasali u ovoj anketi.");""",
    title="src/lib/votes.ts (srž)",
)
d.bullets(
    [
        "**Atomičnost**: učešće, listić, odgovori i log se upisuju zajedno. Ako bilo šta padne, nema ni učešća, pa "
        "korisnik može ponovo da pokuša. Ne može nastati stanje \"zabeleženo da je glasao, a glas ne postoji\".",
        "**Trka zahteva (race condition)**: ako korisnik dva puta brzo klikne ili pošalje dva zahteva paralelno, oba "
        "mogu proći proveru `hasVoted` iz koraka 1 (oba vide da još nije glasao). Ali drugi INSERT u `participations` "
        "krši `UNIQUE(poll_id, user_id)`, PostgreSQL vraća grešku 23505, cela druga transakcija se poništava i "
        "korisnik dobija 409. **Pravilo jednog glasa garantuje baza, ne aplikacija.**",
        "**Rok**: status se proverava još jednom unutar transakcije, pa se glas koji stigne tačno na isteku odbija.",
        "**Anonimnost**: kod anonimne ankete listić nema ni `voter_id` ni `created_at`.",
    ]
)
d.h3("Korak 4: rezultati uživo")
d.p(
    "Posle uspešnog upisa, `computeResults` izračuna nove rezultate i `publishPollEvent` ih pošalje svim otvorenim SSE "
    "vezama te ankete. Funkcija vraća `{ ok: true, votedAt }`, a ruta odgovara statusom 201."
)
d.image(os.path.join(DIJ, "seq-glasanje.png"), caption="Sekvenca glasanja", width_in=6.0)

d.h2("src/lib/results.ts: računanje rezultata")
d.p("`computeResults(pollId)` sve sabira u bazi, sa nekoliko agregatnih upita, nezavisno od broja glasova:")
d.numbered(
    [
        "ukupan broj listića (`count` nad `ballots`);",
        "jedan `GROUP BY (question_id, option_id, rank, numeric_value)` nad svim netekstualnim odgovorima: koliko puta "
        "je svaka kombinacija izabrana;",
        "broj različitih listića koji su odgovorili na svako pitanje (`countDistinct(ballot_id)`), jer neobavezna pitanja "
        "mogu biti preskočena; procenti se računaju od tog broja, ne od ukupnog;",
        "tekstualni odgovori (najviše 1000), kod anonimnih anketa **nasumičnim redosledom** (`ORDER BY random()`), da "
        "redosled ne bi otkrio ko je šta napisao (npr. poslednji odgovor = poslednji glasač).",
    ]
)
d.table(
    ["Tip", "Rezultat"],
    [
        ["SINGLE / MULTIPLE", "za svaku opciju: broj i procenat (zaokruženo na 1 decimalu). Kod višestrukog zbir procenata može biti > 100%."],
        ["RANKING", "Borda bodovi i prosečan rang za svaku opciju, sortirano po bodovima"],
        ["RATING", "raspodela (koliko puta svaka ocena od min do max) i prosek na 2 decimale"],
        ["TEXT", "lista odgovora"],
    ],
    [24, 76],
)
d.h3("Borda metod, primer")
d.p(
    "Pitanje sa 3 opcije (A, B, C). Glasač 1: A, B, C. Glasač 2: B, A, C. Glasač 3: A, C, B. Bodovi: 1. mesto = 3, "
    "2. = 2, 3. = 1. A = 3 + 2 + 3 = 8; B = 2 + 3 + 1 = 6; C = 1 + 1 + 2 = 4. Pobednik je A. U kodu: "
    "`points += (n - rank + 1) * broj_glasova` za svaki red iz GROUP BY rezultata."
)
d.h3("Izlaznost")
d.p(
    "Za RESTRICTED anketu `countEligible` broji korisnike sa pravom glasa: `UNION` direktno pozvanih i članova "
    "pozvanih grupa, pa `count(DISTINCT)` (korisnik pozvan i direktno i preko grupe se broji jednom). Izlaznost = glasovi / pravo glasa × 100."
)
d.h3("CSV izvoz")
d.p(
    "`resultsToCsv` pravi tekst sa separatorom `;` (Excel sa srpskim regionalnim podešavanjima očekuje `;` jer je "
    "zarez decimalni separator), svaku vrednost stavlja u navodnike i udvostručuje unutrašnje navodnike, redove "
    "deli sa `\\r\\n` i dodaje **BOM** (U+FEFF) na početak da Excel prepozna UTF-8 i ispravno prikaže č, ć, š, ž, đ."
)

d.h2("Rezultati u realnom vremenu")
d.h3("src/lib/realtime.ts: event bus")
d.p(
    "Jedan `EventEmitter` na `globalThis`, kanal po anketi (`poll:<id>`). `publishPollEvent(e)` emituje događaj, a "
    "`subscribeToPoll(id, fn)` se pretplaćuje i vraća funkciju za odjavu. Dve vrste događaja: `status` (promena "
    "statusa) i `results` (novi rezultati). `setMaxListeners(0)` uklanja Node upozorenje kad više od 10 pregledača "
    "prati istu anketu."
)
d.h3("src/app/api/polls/[id]/stream/route.ts: SSE ruta")
d.code(
    """const stream = new ReadableStream({
  async start(controller) {
    const send = (event, data) =>
      controller.enqueue(encoder.encode(`event: ${event}\\ndata: ${JSON.stringify(data)}\\n\\n`));
    send("status", { status: access.status });                       // 1) početno stanje
    if (access.canSeeResults) send("results", await computeResults(poll.id));
    const unsubscribe = subscribeToPoll(poll.id, async (e) => {      // 2) budući događaji
      if (e.type === "status") send("status", { status: e.status });
      else if (await allowed(e.status)) send("results", e.results);
    });
    const heartbeat = setInterval(() => controller.enqueue(encoder.encode(": ping\\n\\n")), 20_000);
    req.signal.addEventListener("abort", cleanup);                   // 3) korisnik zatvorio stranicu
  },
});
return new Response(stream, { headers: { "Content-Type": "text/event-stream", ... } });""",
    title="SSE ruta (skraćeno)",
)
d.bullets(
    [
        "Format SSE poruke: linija `event: ime`, linija `data: JSON`, prazna linija. Linija koja počinje sa `:` je komentar (ping).",
        "Pre otvaranja se proverava `loadViewablePoll` (404 ako ne sme da vidi anketu).",
        "**Vidljivost se proverava za svaki događaj** (`allowed`): kod AFTER_VOTE korisnik koji nije glasao ne dobija "
        "rezultate dok ne glasa; kod AFTER_CLOSE tek kad stigne status CLOSED. Organizator uvek dobija.",
        "Ping na 20 s sprečava da proksi ili pregledač zatvore vezu zbog neaktivnosti.",
        "Kada korisnik ode sa stranice, `req.signal` javlja abort: odjavljujemo se sa bus-a i gasimo tajmer (nema curenja memorije).",
        "Zaglavlja `Cache-Control: no-cache, no-transform` i `X-Accel-Buffering: no` sprečavaju da proksi baferuje poruke.",
    ]
)
d.h3("src/hooks/usePollStream.ts: klijentska strana")
d.code(
    """useEffect(() => {
  if (!enabled) return;
  const es = new EventSource(`/api/polls/${pollId}/stream`);
  es.onopen = () => setConnected(true);
  es.onerror = () => setConnected(false);           // EventSource se sam ponovo povezuje
  es.addEventListener("results", (e) => setResults(JSON.parse(e.data)));
  es.addEventListener("status", (e) => onStatusRef.current?.(JSON.parse(e.data).status));
  return () => { es.close(); setConnected(false); };
}, [pollId, enabled, version]);""",
    title="src/hooks/usePollStream.ts",
)
d.p(
    "Kad stigne `results`, menja se state i React ponovo iscrta grafikone. `version` je trik: posle glasanja stranica "
    "poveća `version`, efekat se ponovo pokrene, otvara se nova veza i server ponovo proveri prava (korisnik je sada "
    "glasao, pa kod AFTER_VOTE dobija rezultate). `onStatus` se čuva u `useRef` da nova funkcija pri svakom "
    "iscrtavanju ne bi zatvarala i otvarala vezu. Indikator \"Uživo\" na stranici prikazuje `connected`."
)
d.p(
    "**Zašto SSE a ne WebSocket?** Treba nam samo server → klijent; SSE je običan HTTP (radi kroz Next.js Route Handler "
    "bez posebnog servera), ima ugrađeno ponovno povezivanje i šalje kolačić automatski. **Zašto ne polling** (pitanje "
    "servera na svake 2 s)? Polling pravi zahteve i kad se ništa ne menja i kasni do intervala; SSE šalje odmah i samo kad ima promene."
)
d.p(
    "Ograničenje: event bus je u memoriji jednog procesa. Sa više instanci servera, glas na instanci A ne bi stigao do "
    "pregledača povezanih na instancu B. Rešenje bi bio Redis Pub/Sub ili PostgreSQL `LISTEN/NOTIFY` umesto EventEmitter-a; "
    "ostatak koda se ne bi menjao jer je bus izdvojen u `realtime.ts`."
)

d.h2("src/lib/scheduler.ts: automatsko otvaranje i zatvaranje")
d.p("Svakih 15 sekundi `runSchedulerTick` radi dva UPDATE-a:")
d.numbered(
    [
        "`SCHEDULED → ACTIVE` gde je `starts_at <= now` i anketa nije zatvorena; za svaku objavi događaj `status` i upiše `POLL_AUTO_OPENED`;",
        "`SCHEDULED/ACTIVE → CLOSED` gde je `ends_at <= now`; postavlja `closed_at = ends_at` (stvarno vreme isteka, ne "
        "vreme kada je planer primetio), objavi `status` i konačne `results`, upiše `POLL_AUTO_CLOSED`.",
    ]
)
d.p(
    "`UPDATE ... RETURNING` vraća samo redove koji su stvarno promenjeni, pa se događaji šalju tačno jednom. Indeks "
    "`(status, ends_at)` ubrzava ove upite. `startScheduler` proverava `globalThis.pollScheduler` da se planer ne bi "
    "pokrenuo dvaput. Kao što je rečeno, ispravnost glasanja ne zavisi od planera (effectiveStatus); planer drži bazu "
    "ažurnom i javlja pregledačima trenutak otvaranja i zatvaranja."
)
d.image(os.path.join(DIJ, "seq-planer.png"), caption="Planer", width_in=5.8)

d.h2("src/lib/groups.ts i users.ts")
d.bullets(
    [
        "`groupColumns` + podupit za broj članova; `toGroupDto` pretvara red u DTO sa vlasnikom.",
        "`loadManagedGroup(id, user)`: grupa kojom korisnik upravlja (vlasnik ili admin), inače 404.",
        "`toUserDto(u)`: red iz `users` → DTO **bez `passHash`**. Svaka ruta koja vraća korisnika prolazi kroz ovu funkciju, pa heš nikad ne napušta server.",
        "`IdParams`: tip za `{ params: Promise<{ id: string }> }`. U Next.js 16 parametri rute su Promise, zato `const { id } = await params`.",
    ]
)

# =====================================================================
# 6. REST API
# =====================================================================
d.h1("REST API: sve rute")
d.p(
    "Sve rute vraćaju JSON. Greške imaju oblik `{ \"error\": { \"code\", \"message\", \"details\"? } }`. Kolona "
    "\"Ko\" kaže ko sme da pozove rutu (Svi = i gost). Svaka ruta sa `:id` prvo radi `assertUuid` (neispravan id → 404)."
)
API = [
    ("Prijava i nalog", [
        ["POST", "/api/auth/register", "Svi", "registracija (VOTER), postavlja kolačić", "201, 400, 409, 429"],
        ["POST", "/api/auth/login", "Svi", "prijava, postavlja kolačić, vraća i token", "200, 400, 401, 403, 429"],
        ["POST", "/api/auth/logout", "Svi", "briše kolačić (maxAge 0)", "200"],
        ["GET", "/api/auth/me", "Svi", "trenutni korisnik ili { user: null }", "200"],
        ["PATCH", "/api/users/me", "Prijavljen", "izmena imena i prezimena", "200, 400, 401"],
        ["PATCH", "/api/users/me/password", "Prijavljen", "promena lozinke (traži trenutnu)", "200, 400, 401, 429"],
        ["GET", "/api/users/search?q=", "Org, Admin", "pretraga (min 2 znaka, max 10, bez blokiranih)", "200, 400, 401, 403"],
    ]),
    ("Ankete", [
        ["GET", "/api/polls", "Svi", "javne objavljene ankete: pretraga, filteri, sortiranje, straničenje", "200, 400"],
        ["POST", "/api/polls", "Org, Admin", "nova anketa (nacrt) sa pitanjima, u transakciji", "201, 400, 401, 403"],
        ["GET", "/api/polls/available", "Prijavljen", "ankete za mene (pozvan, glasao ili javne); tab filter", "200, 401"],
        ["GET", "/api/polls/mine", "Org, Admin", "moje ankete (arhivirane samo uz filter)", "200, 401, 403"],
        ["GET", "/api/polls/:id", "Svi*", "detalji + permissions (*ako sme da vidi)", "200, 404"],
        ["PUT", "/api/polls/:id", "Vlasnik, Admin", "izmena, samo dok je DRAFT", "200, 400, 404"],
        ["DELETE", "/api/polls/:id", "Vlasnik, Admin", "brisanje; sa glasovima arhiviranje; ?hard=true za admina", "200, 404"],
        ["POST", "/api/polls/:id/publish", "Vlasnik, Admin", "objava: ACTIVE ili SCHEDULED", "200, 400, 404"],
        ["POST", "/api/polls/:id/close", "Vlasnik, Admin", "prevremeno zatvaranje", "200, 400, 404"],
        ["POST", "/api/polls/:id/duplicate", "Vlasnik, Admin", "kopija kao novi nacrt (pitanja, pozivi)", "201, 404"],
    ]),
    ("Pozivi i učesnici", [
        ["GET", "/api/polls/:id/invites", "Vlasnik, Admin", "lista poziva + broj korisnika sa pravom glasa", "200, 404"],
        ["POST", "/api/polls/:id/invites", "Vlasnik, Admin", "poziv po emailu ili grupi; ne za zatvorenu anketu", "201, 400, 404, 409"],
        ["DELETE", "/api/polls/:id/invites/:inviteId", "Vlasnik, Admin", "uklanjanje poziva, samo DRAFT/SCHEDULED", "200, 400, 404"],
        ["GET", "/api/polls/:id/participants", "Vlasnik, Admin", "ko je glasao; kod poimeničnih i odgovori", "200, 404"],
    ]),
    ("Glasanje i rezultati", [
        ["POST", "/api/polls/:id/votes", "Prijavljen", "predaja glasa (castVote)", "201, 400, 401, 403, 404, 409, 429"],
        ["GET", "/api/polls/:id/my-participation", "Prijavljen", "da li sam glasao i kada", "200, 401, 404"],
        ["GET", "/api/polls/:id/results", "Svi*", "rezultati ako canSeeResults", "200, 403, 404"],
        ["GET", "/api/polls/:id/results/export", "Vlasnik, Admin", "CSV fajl (Content-Disposition: attachment)", "200, 404"],
        ["GET", "/api/polls/:id/stream", "Svi*", "SSE: događaji status i results", "200 (stream), 404"],
    ]),
    ("Grupe", [
        ["GET", "/api/groups", "Org, Admin", "moje grupe (admin vidi sve)", "200"],
        ["POST", "/api/groups", "Org, Admin", "nova grupa", "201, 400"],
        ["GET", "/api/groups/:id", "Vlasnik, Admin", "grupa sa članovima", "200, 404"],
        ["PUT", "/api/groups/:id", "Vlasnik, Admin", "izmena naziva i opisa", "200, 400, 404"],
        ["DELETE", "/api/groups/:id", "Vlasnik, Admin", "brisanje (kaskadno članstva i pozivi)", "200, 404"],
        ["POST", "/api/groups/:id/members", "Vlasnik, Admin", "dodavanje člana po emailu", "201, 400, 404, 409"],
        ["DELETE", "/api/groups/:id/members/:userId", "Vlasnik, Admin", "uklanjanje člana", "200, 404"],
    ]),
    ("Administracija", [
        ["GET", "/api/admin/stats", "Admin", "brojevi korisnika, anketa, glasova, aktivnost 14 dana, top 5", "200, 401, 403"],
        ["GET", "/api/admin/users", "Admin", "korisnici: pretraga, filter po ulozi, straničenje", "200"],
        ["PATCH", "/api/admin/users/:id", "Admin", "promena uloge, blokiranje (ne sebi)", "200, 400, 404"],
        ["DELETE", "/api/admin/users/:id", "Admin", "brisanje korisnika (ne sebe)", "200, 400, 404"],
        ["GET", "/api/admin/polls", "Admin", "sve ankete u sistemu", "200"],
        ["GET", "/api/admin/audit-logs", "Admin", "log: filter po radnji i emailu, straničenje", "200"],
    ]),
]
for group, rows in API:
    d.h2(group)
    d.table(["Metoda", "Putanja", "Ko", "Opis", "Statusi"], rows, [9, 30, 14, 31, 16], font_sz=17)

d.h2("Zanimljivi detalji pojedinih ruta")
d.h3("POST /api/auth/login")
d.code(
    """rateLimit(req, "login", 10, 60_000);
const { email, password } = await parseBody(req, loginSchema);
const [user] = await db.select().from(users).where(eq(users.email, email));
const ok = await bcrypt.compare(password, user?.passHash ?? (await getDummyHash()));
if (!user || !ok) throw new HttpError(401, "INVALID_CREDENTIALS", "Pogrešan email ili lozinka.");
if (user.isBlocked) throw new HttpError(403, "ACCOUNT_BLOCKED", "Vaš nalog je blokiran...");
const token = signAuthToken({ sub: user.id, email: user.email, name: ..., role: user.role });
const res = NextResponse.json({ user: toUserDto(user), token });
res.cookies.set(AUTH_COOKIE, token, cookieOpts());""",
    title="src/app/api/auth/login/route.ts (srž)",
)
d.bullets(
    [
        "**Ista poruka** za nepostojeći email i pogrešnu lozinku: napadač ne može da sazna koji emailovi postoje.",
        "**Lažni heš**: ako korisnik ne postoji, ipak se radi `bcrypt.compare` sa hešom izmišljene lozinke, pa odgovor traje "
        "isto (oko 250 ms). Heš se pravi jednom i pamti (`dummyHash ??= ...`).",
        "Blokiranost se proverava **posle** provere lozinke, da se ne bi otkrilo da je nalog blokiran nekome ko ne zna lozinku.",
        "Neuspešna prijava postojećeg korisnika se beleži (`USER_LOGIN_FAILED`), što adminu pomaže da uoči napad.",
        "Token se vraća i u telu, da bi se API mogao testirati iz Postman-a sa `Authorization: Bearer`.",
    ]
)
d.h3("POST /api/auth/register")
d.p(
    "Proverava da email nije zauzet (409), hešira lozinku (bcrypt, 12), upisuje korisnika sa ulogom VOTER, odmah ga "
    "prijavljuje (kolačić) i vraća 201. Provera zauzetosti postoji i kao SELECT i kroz hvatanje greške 23505, jer dva "
    "istovremena zahteva sa istim emailom oba mogu proći SELECT; tada UNIQUE u bazi odbije drugi. **Uloga se ne može "
    "izabrati pri registraciji** (šema je ne prima), pa niko ne može sam sebe da napravi adminom."
)
d.h3("POST /api/polls/:id/publish")
d.p(
    "Proverava: anketa je DRAFT, kraj nije u prošlosti, ima bar jedno pitanje, a ograničena anketa ima bar jedan poziv. "
    "Ako je početak već prošao, status odmah postaje ACTIVE, inače SCHEDULED. Upisuje `published_at`, audit i objavljuje događaj `status`."
)
d.h3("PUT /api/polls/:id")
d.p(
    "Izmena je dozvoljena **samo dok je anketa nacrt**: posle objave neko je možda već glasao, a promena pitanja bi "
    "promenila značenje tih glasova. Pitanja se ne menjaju jedno po jedno, nego se u transakciji obrišu sva (kaskadno "
    "i opcije) i upišu nova iz forme. To je jednostavno i sigurno, jer nacrt nema glasove."
)
d.h3("DELETE /api/polls/:id")
d.p(
    "Ako anketa ima glasove, ne briše se nego dobija status ARCHIVED (čuva se istorija, nestaje iz lista). Samo "
    "administrator sa `?hard=true` može trajno da obriše anketu sa glasovima. Anketa bez glasova se briše odmah."
)
d.h3("GET /api/admin/stats")
d.p(
    "Koristi PostgreSQL `count(*) FILTER (WHERE ...)` da u jednom upitu dobije više brojeva (npr. ukupno korisnika, "
    "glasača, organizatora, admina, blokiranih). Aktivnost za poslednjih 14 dana pravi se sa `generate_series` (niz "
    "datuma), pa se i dani bez glasova vide kao nula na grafikonu."
)
d.h3("PATCH /api/admin/users/:id")
d.p(
    "Admin ne može da menja ulogu ni blokira **sebe** (inače bi mogao slučajno da ostane bez administratora). Promena "
    "uloge i blokiranje se beleže u log sa starom i novom vrednošću. Pošto `getSessionUser` čita korisnika iz baze, "
    "blokiran korisnik je odmah odjavljen na sledećem zahtevu."
)
d.h3("GET /api/polls/:id/participants")
d.p(
    "Organizator vidi **ko je glasao** (to je u redu i kod anonimnih anketa, kao spisak na biračkom mestu). Kod "
    "poimeničnih anketa dobija i odgovore svakog učesnika (preko `ballots.voter_id`). Kod anonimnih se odgovori ne "
    "vraćaju jer ih nije ni moguće povezati."
)

# =====================================================================
# 7. FRONTEND
# =====================================================================
d.h1("Frontend")
d.h2("Layout i provajderi")
d.p(
    "`src/app/layout.tsx` obavija svaku stranicu: učitava font Geist (sa `latin-ext` zbog č, ć, š), postavlja "
    "`<html lang=\"sr\">`, metapodatke (naslov sa šablonom `%s · Glasaj`) i redom: `AuthProvider` → `ToastProvider` → "
    "`Navbar`, `<main>{children}</main>`, `Footer`."
)
d.h3("AuthProvider (src/components/providers/AuthProvider.tsx)")
d.p(
    "React Context koji celoj aplikaciji daje `user`, `loading` i funkcije `login`, `register`, `logout`, `refresh`. "
    "Pošto je token u httpOnly kolačiću, JavaScript ne zna da li je korisnik prijavljen; zato pri prvom učitavanju "
    "zove `GET /api/auth/me`. Dok čeka, `loading` je true i stranice prikazuju spinner. Komponente pristupaju sa "
    "`const { user } = useAuth()`. Vrednost konteksta je u `useMemo` da se potrošači ne bi bespotrebno ponovo iscrtavali."
)
d.h3("ToastProvider")
d.p(
    "Kratka obaveštenja u donjem desnom uglu (\"Vaš glas je uspešno zabeležen\"). `toast(poruka, tip)` dodaje poruku u "
    "niz, a `setTimeout` je uklanja posle 4 s. `aria-live=\"polite\"` omogućava čitačima ekrana da pročitaju obaveštenje."
)
d.h2("src/lib/api-client.ts")
d.p(
    "Tanak omotač oko `fetch`: `api.get/post/put/patch/delete`. Šalje JSON, šalje kolačić (`credentials: "
    "\"same-origin\"`), isključuje keš (`cache: \"no-store\"`), i ako odgovor nije OK baca `ApiError` sa statusom, kodom, "
    "porukom i `details` sa servera. Komponente zato pišu prirodno:"
)
d.code(
    """try {
  await api.post(`/api/polls/${poll.id}/votes`, { answers: payload });
  onVoted();
} catch (err) {
  if (err instanceof ApiError) {
    if (err.details) setErrors(err.details);  // greške po pitanjima, sa servera
    setFormError(err.message);
  }
}""",
    title="Upotreba api klijenta (VoteForm)",
)
d.p("`qs({ page: 2, q: \"\" })` pravi query string i preskače prazne vrednosti (rezultat `?page=2`).")
d.h2("Zaštita stranica na klijentu")
d.p(
    "Tri sloja: (1) `proxy.ts` preusmerava bez kolačića; (2) `RequireRole` komponenta: dok se proverava prijava "
    "prikazuje spinner, neprijavljenog šalje na `/prijava?next=...`, a korisniku bez uloge prikazuje poruku \"Nemate "
    "pristup\"; (3) **API proverava sve ponovo**. Prva dva sloja su samo za korisničko iskustvo; korisnik može da "
    "izmeni JavaScript u pregledaču, ali ne može da natera server da mu da podatke."
)
d.p(
    "Layout-i `src/app/admin/layout.tsx` i stranice organizatora obavijaju sadržaj u `<RequireRole roles={[\"ADMIN\"]}>` "
    "odnosno `roles={[\"ORGANIZER\", \"ADMIN\"]}`."
)
d.h2("Stranice")
d.table(
    ["URL", "Fajl", "Šta prikazuje"],
    [
        ["/", "app/page.tsx", "početna: hero, prednosti, aktivne ankete, poziv na registraciju"],
        ["/ankete", "app/ankete/page.tsx", "javne ankete: pretraga (debounce), filteri statusa i tipa, sortiranje, straničenje"],
        ["/ankete/[id]", "app/ankete/[id]/page.tsx", "anketa: info, odbrojavanje, kartice Glasanje / Rezultati uživo"],
        ["/moja-glasanja", "app/moja-glasanja/page.tsx", "ankete dostupne meni, kartice aktivne / predstojeće / završene"],
        ["/prijava, /registracija", "AuthForm", "forme za prijavu i registraciju"],
        ["/profil", "app/profil/page.tsx", "izmena imena i promena lozinke"],
        ["/organizator", "app/organizator/page.tsx", "moje ankete sa statistikom i filterima"],
        ["/organizator/ankete/nova", "PollEditor", "čarobnjak za novu anketu u 4 koraka"],
        ["/organizator/ankete/[id]", "...[id]/page.tsx", "upravljanje: objavi, zatvori, kloniraj, obriši, pozivi, učesnici, rezultati, CSV"],
        ["/organizator/ankete/[id]/izmena", "PollEditor", "izmena nacrta"],
        ["/organizator/grupe, /[id]", "grupe/...", "lista grupa, članovi, dodavanje po emailu"],
        ["/admin", "app/admin/page.tsx", "kontrolna tabla: statistika, grafikon aktivnosti, top ankete"],
        ["/admin/korisnici", "admin/korisnici", "tabela korisnika: uloga, blokiranje, brisanje"],
        ["/admin/ankete", "admin/ankete", "sve ankete, filter po statusu, brisanje"],
        ["/admin/log", "admin/log", "revizioni log sa filterom po radnji"],
    ],
    [26, 26, 48],
    font_sz=18,
)
d.h2("Stranica ankete (src/app/ankete/[id]/page.tsx)")
d.numbered(
    [
        "Učita anketu `GET /api/polls/:id` (ponovo kad se promeni prijavljeni korisnik, jer se menjaju prava).",
        "Ako korisnik ne može da glasa a sme da vidi rezultate, odmah otvara karticu Rezultati.",
        "Otvara SSE preko `usePollStream`. Kada stigne promena statusa, ponovo učita anketu (nova prava), poveća "
        "`streamVersion` i prikaže toast \"Glasanje je počelo!\" ili \"Glasanje je upravo završeno.\"",
        "Kartica Glasanje prikazuje `VoteForm` ili razlog zašto glasanje nije moguće (`voteBlockedReason`).",
        "Posle glasanja (`handleVoted`): toast, ponovno učitavanje, `streamVersion + 1` (server ponovo proverava pravo na "
        "rezultate) i prelazak na rezultate ako su dozvoljeni.",
        "Bočna kolona: vreme početka i kraja, odbrojavanje (`Countdown`), broj glasova, način glasanja, vidljivost rezultata.",
    ]
)
d.h2("VoteForm (src/components/voting/VoteForm.tsx)")
d.p(
    "Stanje `answers` je mapa `id pitanja → odgovor`. Za rangiranje početna vrednost je redosled koji je zadao "
    "organizator. Komponenta `QuestionInput` iscrtava odgovarajuću kontrolu po tipu:"
)
d.table(
    ["Tip", "Kontrola"],
    [
        ["SINGLE_CHOICE", "radio kartice (cela kartica je klikabilna)"],
        ["MULTIPLE_CHOICE", "checkbox kartice, natpis \"izaberite od X do Y\", onemogućava izbor preko maksimuma"],
        ["RANKING", "lista sa dugmićima gore/dole (pristupačno i na telefonu, sa aria-label)"],
        ["RATING", "niz dugmića od min do max sa oznakama krajeva skale"],
        ["TEXT", "textarea sa brojačem znakova"],
    ],
    [24, 76],
)
d.p(
    "Pre slanja: `validate()` radi iste provere kao server (bolje iskustvo, odmah vidi grešku), pa se otvara "
    "**dijalog za potvrdu** (\"Glas se ne može promeniti\"). Neobavezno rangiranje koje korisnik nije dirao se ne šalje "
    "(`touchedRanking`), da se podrazumevani redosled ne bi računao kao glas. Iznad forme je obaveštenje o anonimnosti "
    "ili poimeničnosti ankete."
)
d.h2("ResultsView (src/components/results/ResultsView.tsx)")
d.bullets(
    [
        "Zaglavlje: ukupno glasova, izlaznost (kod ograničenih), oznaka \"Uživo\" sa pulsirajućom tačkom.",
        "SINGLE_CHOICE: pita (Recharts `PieChart`) + trake sa procentima.",
        "MULTIPLE_CHOICE: horizontalne trake (napomena da zbir može preći 100%).",
        "RANKING: poredak sa peharom za prvo mesto, Borda bodovi i prosečan rang.",
        "RATING: stubičasti grafikon raspodele (`BarChart`) i veliki prosek.",
        "TEXT: lista citata.",
        "`ResultsLocked`: poruka zašto rezultati još nisu vidljivi.",
    ]
)
d.p(
    "Recharts koristi `ResponsiveContainer` da se grafikon prilagodi širini ekrana. Kad stigne novi objekat rezultata "
    "preko SSE, React ponovo iscrta komponentu i Recharts animira promenu."
)
d.h2("PollEditor (src/components/editor/PollEditor.tsx)")
d.p("Čarobnjak u 4 koraka: **Osnovno → Pitanja → Pravila i vreme → Pregled**.")
d.bullets(
    [
        "Stanje forme je jedan objekat `PollForm`; `fromPoll` ga pravi iz postojeće ankete (izmena), `emptyPoll` za novu.",
        "Pitanja: dodavanje po tipu, pomeranje gore/dole (`moveQ` sa `splice`), dupliranje, brisanje, promena tipa "
        "(`changeType` dodaje 2 prazne opcije ako novi tip traži opcije).",
        "`validate()` poziva **istu Zod šemu kao server** (`pollInputSchema.safeParse(toPayload(form))`) i pravi mapu "
        "grešaka po putanji (`questions.1.options`). Dugme Dalje ne pušta dalje ako trenutni korak ima greške; pri "
        "čuvanju se skače na prvi korak sa greškom.",
        "`toPayload` pretvara formu u oblik koji API očekuje (datumi iz `datetime-local` polja u ISO, prazna polja u null).",
        "Čuvanje: `POST /api/polls` ili `PUT /api/polls/:id`, toast i prelazak na stranicu za upravljanje. Greške sa servera "
        "(`details`) prikazuju se kod polja isto kao klijentske.",
    ]
)
d.h2("UI komponente (src/components/ui.tsx)")
d.p(
    "Sopstveni mali dizajn sistem nad Tailwind-om (bez gotove biblioteke komponenti): `Button` i `LinkButton` (varijante "
    "primary, secondary, ghost, danger; veličine), `Field`, `Input`, `Textarea`, `Select`, `Switch`, `Card`, `Badge`, "
    "`Spinner`, `PageLoader`, `EmptyState`, `ErrorBox`, `PageHeader`, `StatCard`, `Modal`, `ConfirmDialog`, "
    "`Pagination`, `Tabs`, `Avatar`. Funkcija `cn(...)` spaja CSS klase i preskače false/undefined vrednosti. Boje "
    "brenda (`brand-50` ... `brand-900`, indigo) su definisane u `globals.css` kroz Tailwind 4 `@theme`."
)
d.p(
    "`src/components/polls/PollBits.tsx`: `StatusBadge` (boja po statusu), `Countdown` (odbrojavanje koje se osvežava "
    "svake sekunde), `PollTimeInfo`, `PollCard` (kartica ankete u listama) i `PollCardSkeleton` (siva animirana kartica dok se učitava)."
)
d.p(
    "`src/lib/format.ts`: srpski nazivi za enum vrednosti (`STATUS_LABEL`, `ROLE_LABEL`...), formatiranje datuma "
    "(`toLocaleString` sa lokalom `sr-Latn-RS`), relativno vreme (\"za 3 dana\") i `pluralGlas(n)` (1 glas, 2 glasa, 5 glasova)."
)
d.h2("Navbar")
d.p(
    "Meni prikazuje linkove prema ulozi (Organizator, Administracija samo kad korisnik ima ulogu), avatar sa padajućim "
    "menijem (profil, odjava) i mobilni meni ispod `lg` širine. Mobilni meni se zatvara kad se promeni putanja."
)
d.h2("React obrasci koje koristimo (i zašto)")
d.p(
    "Novi ESLint za React 19 (pravilo `react-hooks/set-state-in-effect`) ne dozvoljava sinhrono postavljanje state-a "
    "u `useEffect`, jer to izaziva dvostruko iscrtavanje. Zato koristimo sledeće obrasce:"
)
d.bullets(
    [
        "**Učitavanje podataka u efektu sa `.then`**: `useEffect(() => { api.get(url).then(setData) }, [url])`; "
        "state se postavlja asinhrono, kad stigne odgovor.",
        "**Resetovanje stranice pri promeni filtera tokom renderovanja**: čuva se prethodni ključ filtera; ako se "
        "razlikuje, odmah se postavi `page = 1` (React to podržava i ponovo iscrta pre prikaza).",
        "**Rezultat vezan za ključ zahteva**: `result = { key, data }`; ako `result.key !== trenutniKljuč`, smatra se da "
        "se učitava. Tako ne treba `setData(null)` na početku efekta.",
        "**Callback u ref-u** (`usePollStream`): poslednja verzija funkcije bez ponovnog pokretanja efekta.",
        "**useDebounce**: pretraga se šalje tek 300 ms posle poslednjeg pritiska tastera, a ne pri svakom slovu.",
    ]
)
d.code(
    """const filterKey = [q, status, type, sort].join("|");
const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
if (prevFilterKey !== filterKey) {   // tokom renderovanja, ne u efektu
  setPrevFilterKey(filterKey);
  setPage(1);
}""",
    title="Reset stranice pri promeni filtera (ankete/page.tsx)",
)

# =====================================================================
# 8. TOKOVI
# =====================================================================
d.h1("Ključni tokovi korak po korak")
d.h2("Registracija i prijava")
d.numbered(
    [
        "Korisnik popuni formu (`AuthForm`); klijent proveri osnovna pravila.",
        "`useAuth().register(...)` → `POST /api/auth/register`.",
        "Server: rate limit → Zod → email nije zauzet → bcrypt heš → INSERT → audit → JWT → `Set-Cookie: auth=...; HttpOnly; SameSite=Lax`.",
        "Odgovor `{ user, token }`; AuthProvider postavi `user`; Navbar se odmah promeni; preusmerenje na `next` ili početnu.",
        "Svaki sledeći zahtev nosi kolačić; `getSessionUser` proverava potpis i čita korisnika iz baze.",
        "Odjava: `POST /api/auth/logout` postavlja isti kolačić sa `maxAge: 0`, pa ga pregledač briše.",
    ]
)
d.image(os.path.join(DIJ, "seq-prijava.png"), caption="Sekvenca prijave", width_in=5.8)
d.h2("Kreiranje i objava ankete")
d.numbered(
    [
        "Organizator prođe 4 koraka editora; Zod proverava na svakom koraku.",
        "`POST /api/polls`: u transakciji INSERT ankete (DRAFT) + pitanja + opcije + audit. Odgovor 201 `{ id }`.",
        "Na stranici upravljanja, za RESTRICTED anketu dodaje pozive (po emailu ili grupi; pretraga korisnika `GET /api/users/search`).",
        "Klik Objavi → `POST /api/polls/:id/publish` → provere → ACTIVE (ako je početak prošao) ili SCHEDULED.",
        "Ako je SCHEDULED, planer je u trenutku početka prebaci u ACTIVE i javi otvorenim stranicama.",
    ]
)
d.image(os.path.join(DIJ, "seq-kreiranje.png"), caption="Sekvenca kreiranja i objave", width_in=5.8)
d.h2("Glasanje i rezultati uživo")
d.numbered(
    [
        "Glasač otvori `/ankete/:id`; stranica učita detalje (sa `permissions.canVote = true`) i otvori SSE vezu.",
        "Popuni formu, potvrdi u dijalogu; `POST /api/polls/:id/votes`.",
        "Server: rate limit → prijava → Zod → `castVote` (prava, validacija po tipu, transakcija).",
        "Posle COMMIT-a: `computeResults` → `publishPollEvent(results)`.",
        "Svaka otvorena SSE veza te ankete primi događaj, proveri vidljivost i pošalje `event: results` svom pregledaču.",
        "Kod svih koji gledaju rezultate, `usePollStream` postavi novi state i grafikoni se pomere, bez osvežavanja stranice.",
        "Glasač dobija toast, njegova stranica otvara novu SSE vezu (version + 1) i prebacuje se na rezultate.",
    ]
)
d.image(os.path.join(DIJ, "seq-rezultati.png"), caption="Sekvenca rezultata uživo", width_in=5.8)
d.h2("Pokušaj drugog glasanja")
d.bullets(
    [
        "U interfejsu: forma se ne prikazuje (`canVote = false`, razlog \"Već ste glasali\").",
        "Ako neko pošalje zahtev ručno (Postman): `getPollAccess` vidi `hasVoted` → 409.",
        "Ako dva zahteva stignu istovremeno: oba prođu proveru, ali UNIQUE u bazi odbije drugi INSERT → 409, druga transakcija poništena.",
    ]
)
d.h2("Istek roka")
d.bullets(
    [
        "U trenutku `ends_at` glas se odbija (effectiveStatus = CLOSED, provera i u transakciji).",
        "U roku od 15 s planer postavi CLOSED i `closed_at`, pošalje status i konačne rezultate.",
        "Otvorene stranice dobiju toast \"Glasanje je upravo završeno\", forma nestaje; kod AFTER_CLOSE rezultati se tek sada pojavljuju.",
    ]
)

# =====================================================================
# 9. BEZBEDNOST
# =====================================================================
d.h1("Bezbednost")
d.table(
    ["Pretnja", "Odbrana u našem kodu"],
    [
        ["Krađa lozinki iz baze", "bcrypt heš sa solju, faktor 12; DTO nikad ne sadrži heš"],
        ["Pogađanje lozinke", "rate limit 10/min po IP; bcrypt je spor; pravila jačine lozinke"],
        ["Otkrivanje postojećih emailova", "ista poruka za pogrešan email i lozinku; lažni heš izjednačava vreme"],
        ["Krađa tokena preko XSS-a", "httpOnly kolačić; React escape-uje sav tekst u JSX-u"],
        ["CSRF", "SameSite=Lax kolačić; API prima samo JSON telo"],
        ["Falsifikovan token / promena uloge u tokenu", "HS256 potpis tajnim ključem; algoritam fiksiran pri proveri"],
        ["Zastarela prava posle promene uloge ili blokade", "korisnik se čita iz baze pri svakom zahtevu"],
        ["Pristup tuđim podacima", "requireUser sa ulogama; loadManagedPoll/Group proverava vlasništvo"],
        ["Otkrivanje postojanja tuđe ankete", "404 umesto 403"],
        ["Dvostruko glasanje", "UNIQUE(poll_id, user_id) + transakcija + 409"],
        ["Glasanje van roka", "effectiveStatus iz vremena na serveru, i unutar transakcije"],
        ["Otkrivanje kako je neko glasao", "listić bez voter_id i vremena; nasumičan UUID; tekst izmešan; log bez sadržaja"],
        ["Neispravan ili zlonamerni ulaz", "Zod na svakoj ruti + provera po tipu pitanja + CHECK ograničenja u bazi"],
        ["SQL injection", "Drizzle parametrizovani upiti; ni jedan upit ne lepi korisnički tekst u SQL"],
        ["Zaobilaženje zaštite na frontendu", "sve provere se ponavljaju na serveru"],
        ["Curenje detalja greške", "route() vraća opštu poruku za 500, detalji samo u logu servera"],
        ["Self-escalation", "uloga se ne bira pri registraciji; admin ne može da menja sebe"],
        ["Tajne u repozitorijumu", ".env je u .gitignore; u Git-u je samo .env.example"],
    ],
    [34, 66],
    font_sz=18,
)
d.p(
    "**Šta je u logu, a šta ne**: log beleži prijave, promene naloga, sve radnje nad anketama, pozivima i grupama i "
    "činjenicu da je neko glasao (`VOTE_CAST`). Sadržaj glasa se ne beleži nigde osim u listiću."
)
d.p(
    "**Da li admin može da vidi kako sam glasao u anonimnoj anketi?** Ne. Ni kroz aplikaciju ni direktno u bazi: veza "
    "korisnik–listić ne postoji. Može da vidi samo da je korisnik glasao i kada (iz participations)."
)

# =====================================================================
# 10. GIT, CI, DOCKER
# =====================================================================
d.h1("Git, CI i Docker")
d.h2("Git")
d.p(
    "Repozitorijum ima komitove podeljene na tri člana tima, po oblastima rada, tako da istorija pokazuje doprinos svih:"
)
d.table(
    ["Član", "Oblast"],
    [
        ["Aleksa Stojković", "postavka projekta, plan, šema baze, tipovi, infrastruktura (http, auth, sesija, rate limit, audit), "
                   "Zod, prijava/registracija, API za korisnike i administraciju, seed, stranice prijave, admin panel"],
        ["Sergej Dokić", "logika i API anketa, grupe i pozivi, editor anketa, stranice organizatora i grupa, README i CI"],
        ["Aleksa Ćirović", "glasanje, rezultati, SSE i planer, dizajn sistem i layout, početna i lista anketa, stranica ankete, moja glasanja"],
    ],
    [22, 78],
)
d.p(
    "Korisne komande: `git log --oneline --author=\"Sergej\"` (komitovi jednog člana), `git shortlog -sn` (broj komitova "
    "po autoru), `git show <hash>` (šta je promenjeno u komitu)."
)
d.h2("CI (.github/workflows/ci.yml)")
d.p(
    "Na svaki push i pull request GitHub Actions podigne PostgreSQL servis, pa redom: `npm ci` → `npm run lint` → "
    "`npx tsc --noEmit` (provera tipova) → `npm run db:migrate` → `npm run db:seed` → `npm run build`. Ako bilo koji "
    "korak padne, komit je označen crvenim X-om. Tako se greška otkrije pre nego što stigne do ostalih članova."
)
d.h2("Docker")
d.p(
    "`docker-compose.yml` podiže `postgres:17` sa korisnikom i lozinkom `postgres`, bazom `e_glasanje` na portu 5432 "
    "i imenovanim volumenom `pgdata` (podaci ostaju i kad se kontejner ugasi). Komande: `docker compose up -d`, "
    "`docker compose down` (bez `-v` podaci ostaju)."
)

# =====================================================================
# 11. PROŠIRENJA
# =====================================================================
d.h1("Kako proširiti aplikaciju")
d.h2("Primer: novi tip pitanja (npr. DA/NE)")
d.numbered(
    [
        "`src/db/schema.ts`: dodati vrednost u `questionTypeEnum`, pa `npm run db:generate` i `npm run db:migrate`.",
        "`src/shared/types.ts`: dodati tip u `QuestionType` i oblik rezultata u `QuestionResultDto`.",
        "`src/lib/validation.ts`: dodati u `questionTypes` i pravila u `superRefine`.",
        "`src/lib/polls.ts` → `insertQuestions`: koja polja se popunjavaju za novi tip.",
        "`src/lib/votes.ts` → novi `case` u `switch`: provera odgovora i redovi za `answers`.",
        "`src/lib/results.ts` → računanje rezultata za novi tip; `resultsToCsv` → izvoz.",
        "Frontend: `QuestionEditor` (podešavanja), `QuestionInput` u VoteForm (kontrola), `QuestionResult` u ResultsView (grafikon), `QUESTION_TYPE_LABEL` u format.ts.",
    ]
)
d.p("TypeScript pomaže: posle koraka 2, svaki `switch` koji ne obrađuje novi tip biće označen kao greška.")
d.h2("Ostale ideje")
d.bullets(
    [
        "**Više instanci servera**: event bus i rate limit preseliti u Redis (Pub/Sub i INCR sa istekom).",
        "**Email obaveštenja**: pri pozivu u anketu i pri otvaranju glasanja (npr. Resend ili Nodemailer); poziv bi se upisao u red poslova.",
        "**Dvofaktorska prijava** za administratore.",
        "**Verifikacija emaila** pri registraciji.",
        "**Testovi**: jedinični za `effectiveStatus`, `castVote` validaciju i Borda računanje; integracioni za API (Vitest + test baza).",
    ]
)

# =====================================================================
# 12. PITANJA ZA ODBRANU
# =====================================================================
d.h1("Pitanja za odbranu sa odgovorima")
QA = [
    ("Arhitektura i tehnologije", [
        ("Zašto Next.js, a ne odvojen React frontend i Express backend?",
         "Next.js u jednom projektu daje i stranice i API (Route Handlers), sa zajedničkim TypeScript tipovima i Zod "
         "šemama. Nema CORS-a, kolačić radi automatski, jedno pokretanje i jedan deploy. Takođe je stack iz skripte predmeta."),
        ("Gde je backend u vašem projektu?",
         "U `src/app/api/**/route.ts` (REST API, 39 kombinacija putanja i metoda) i `src/lib` (servisi: polls, votes, results, scheduler, realtime...)."),
        ("Šta je Route Handler?",
         "Fajl `route.ts` koji izvozi funkcije `GET`, `POST`... One primaju standardni Web `Request` i vraćaju `Response`. Putanja fajla određuje URL."),
        ("Zašto ORM i zašto baš Drizzle?",
         "ORM daje tipizovane upite (greška u imenu kolone se vidi u editoru), štiti od SQL injection-a parametrima i "
         "omogućava migracije. Drizzle je lagan i blizak SQL-u: kad treba, pišemo i čist SQL (`sql` template), npr. za statistiku."),
        ("Šta je migracija i kako ste napravili bazu?",
         "SQL fajl sa izmenama šeme. Šemu pišemo u `schema.ts`, `drizzle-kit generate` pravi `0000_init.sql`, a `db:migrate` ga izvršava. Fajl je u Git-u, pa svi imaju istu bazu."),
        ("Koliko modela imate?",
         "11 tabela: users, groups, group_members, polls, questions, options, poll_invites, participations, ballots, answers i audit_logs (zahtev je bar 5)."),
        ("Koje uloge postoje i gde se proveravaju?",
         "VOTER, ORGANIZER, ADMIN (plus gost koji nije prijavljen). Proveravaju se na serveru `requireUser(req, [uloge])`, "
         "a za vlasništvo `loadManagedPoll`/`loadManagedGroup`. Na frontendu `RequireRole` i Navbar samo prilagođavaju prikaz."),
        ("Zašto TypeScript?",
         "Tipovi hvataju greške pre pokretanja; DTO tipovi u `shared/types.ts` garantuju da frontend i backend govore isti jezik."),
        ("Zašto su skoro sve stranice klijentske (\"use client\")?",
         "Sadržaj zavisi od prijavljenog korisnika i menja se uživo (SSE, forme, state). Podaci dolaze iz našeg REST API-ja, što je i zahtev projekta."),
    ]),
    ("Autentifikacija", [
        ("Kako radi prijava?",
         "POST email i lozinka → traženje korisnika → `bcrypt.compare` → potpisan JWT → kolačić `auth` (httpOnly, SameSite=Lax, 7 dana)."),
        ("Šta je JWT i šta sadrži vaš?",
         "Potpisan token header.payload.potpis. Naš payload: sub (id), email, name, role, iat, exp. Potpis HS256 tajnim ključem iz `.env`."),
        ("Da li je JWT šifrovan?",
         "Nije, samo potpisan. Svako može da pročita payload (Base64), ali ne može da ga promeni bez tajnog ključa. Zato u njemu nema osetljivih podataka."),
        ("Zašto token u kolačiću a ne u localStorage?",
         "localStorage može da pročita svaki JavaScript na stranici, pa bi ga XSS ukrao. httpOnly kolačić JavaScript ne vidi, a pregledač ga sam šalje."),
        ("Kako frontend zna ko je prijavljen ako ne vidi token?",
         "AuthProvider pri učitavanju zove `GET /api/auth/me`; server pročita kolačić i vrati korisnika."),
        ("Kako radi odjava ako je JWT stateless?",
         "Server postavi kolačić sa `maxAge: 0`, pregledač ga obriše. Token sam po sebi ostaje važeći do isteka, ali ga pregledač više nema. "
         "Pošto korisnika svaki put čitamo iz baze, blokada odmah onemogućava i ukradeni token."),
        ("Šta se desi kad admin blokira korisnika koji je trenutno prijavljen?",
         "Na prvom sledećem zahtevu `getSessionUser` vidi `is_blocked = true` i vraća null → 401. Ne čeka se istek tokena."),
        ("Zašto bcrypt i šta znači 12?",
         "bcrypt je namerno spor i ima so. 12 je faktor cene: 2^12 iteracija, oko četvrt sekunde po pokušaju, pa je masovno pogađanje nepraktično."),
        ("Zašto ista poruka za pogrešan email i pogrešnu lozinku?",
         "Da napadač ne može da sazna koji emailovi imaju nalog. Iz istog razloga radimo bcrypt i sa lažnim hešom kada korisnik ne postoji (isto vreme odgovora)."),
        ("Može li se API koristiti bez pregledača?",
         "Da. Login vraća token i u telu, a `readToken` prihvata i zaglavlje `Authorization: Bearer <token>` (Postman)."),
    ]),
    ("Jedan glas i anonimnost", [
        ("Kako garantujete jedan glas po korisniku?",
         "Tabela `participations` ima `UNIQUE(poll_id, user_id)`. Upis učešća je u istoj transakciji kao listić. Drugi pokušaj krši UNIQUE, baza ga odbija, transakcija se poništava i vraćamo 409."),
        ("Zar nije dovoljno proveriti u kodu da li je već glasao?",
         "Nije: dva istovremena zahteva mogu oba proći proveru pre nego što se bilo koji upiše (race condition). Samo ograničenje u bazi je atomično. Provera u kodu služi za lepu poruku."),
        ("Šta je transakcija i zašto je ovde bitna?",
         "Niz naredbi koji uspeva ceo ili nikako. Bez nje bi pad posle upisa učešća a pre upisa listića ostavio korisnika \"glasao\" bez glasa."),
        ("Kako je glas anoniman?",
         "Učešće (ko) i listić (šta) su u odvojenim tabelama bez veze. Kod anonimne ankete listić nema voter_id ni created_at, a id je nasumičan UUID. Tekst odgovora vraćamo izmešan."),
        ("Zašto i created_at mora biti NULL?",
         "Jer bi se po vremenu mogli upariti: participations.voted_at = 10:15:03.123 i ballots.created_at = 10:15:03.123 odaju ko je šta glasao."),
        ("Zašto nasumični UUID a ne autoinkrement?",
         "Redni broj listića bi se mogao upariti sa redosledom učešća (peti glasač = listić 5)."),
        ("Može li organizator videti kako je neko glasao?",
         "Kod anonimne ankete ne, vidi samo ko je glasao. Kod poimenične ankete (organizator to bira unapred, a glasač vidi upozorenje pre glasanja) vidi odgovore po učesniku."),
        ("Može li korisnik da promeni glas?",
         "Ne. Odluka je namerna (kao papirni listić u kutiji); zato pre slanja postoji dijalog za potvrdu. Kod anonimnih anketa promena ne bi ni bila moguća jer ne znamo koji je listić njegov."),
        ("Šta ako admin obriše korisnika koji je glasao?",
         "Učešće se briše (CASCADE), a listić ostaje (anonimni nema vezu; poimeničnom se voter_id postavi na NULL). Rezultati se ne menjaju."),
    ]),
    ("Vreme i status", [
        ("Kako radi vremensko ograničenje?",
         "Anketa ima starts_at i ends_at (CHECK ends > starts). Server pri svakom zahtevu računa `effectiveStatus` iz vremena, a glas proverava i unutar transakcije. Planer svakih 15 s ažurira status u bazi i šalje obaveštenja."),
        ("Šta ako planer ne radi?",
         "Glasanje je i dalje ispravno, jer status računamo iz vremena. Samo bi status u bazi kasnio i pregledači ne bi dobili trenutno obaveštenje."),
        ("Zašto se ne veruje vremenu klijenta?",
         "Korisnik može da promeni sat na računaru ili da pošalje zahtev ručno. Odbrojavanje na stranici je samo prikaz; odluku donosi server."),
        ("Koji je životni ciklus ankete?",
         "DRAFT (nacrt, menja se) → objava → SCHEDULED (čeka početak) ili ACTIVE → CLOSED (istek ili ručno zatvaranje). Brisanje ankete sa glasovima → ARCHIVED."),
        ("Zašto se objavljena anketa ne može menjati?",
         "Jer su neki možda već glasali; promena pitanja ili opcija bi promenila značenje njihovih glasova. Organizator može da je klonira i napravi novu."),
        ("Šta znači closed_at = ends_at kod automatskog zatvaranja?",
         "Beležimo stvarno vreme isteka, a ne trenutak kada je planer to primetio (koji može kasniti do 15 s)."),
    ]),
    ("Rezultati u realnom vremenu", [
        ("Kako rade rezultati uživo?",
         "Pregledač otvori SSE vezu (`EventSource` ka `/api/polls/:id/stream`). Posle svakog glasa server izračuna rezultate i preko event bus-a ih pošalje svim otvorenim vezama te ankete; React ponovo iscrta grafikone."),
        ("Šta je SSE i po čemu se razlikuje od WebSocket-a?",
         "SSE je jednosmeran tok poruka server → klijent preko običnog HTTP-a, sa automatskim ponovnim povezivanjem. WebSocket je dvosmeran i traži poseban protokol. Nama treba samo jedan smer."),
        ("Zašto ne polling?",
         "Polling šalje zahteve i kada nema promena i kasni do sledećeg intervala. SSE šalje odmah i samo kada ima šta."),
        ("Da li SSE poštuje pravila vidljivosti rezultata?",
         "Da. Pre otvaranja proverava pravo da se vidi anketa, a za svaki događaj `allowed()` proverava LIVE / AFTER_VOTE / AFTER_CLOSE za tu konkretnu vezu."),
        ("Šta se dešava kad korisnik zatvori karticu?",
         "Pregledač prekine zahtev, `req.signal` javi abort, mi se odjavimo sa bus-a i ugasimo ping tajmer. U React-u, cleanup efekta poziva `es.close()`."),
        ("Čemu služi ping na 20 sekundi?",
         "Proksiji i pregledači zatvaraju veze bez saobraćaja; komentar `: ping` održava vezu živom, a EventSource ga ignoriše."),
        ("Kako bi ovo radilo sa više servera?",
         "EventEmitter radi u jednom procesu. Za više instanci zamenili bismo ga Redis Pub/Sub-om ili PostgreSQL LISTEN/NOTIFY; ostatak koda ostaje jer je bus izdvojen u `realtime.ts`."),
        ("Kako računate rezultate rangiranja?",
         "Borda metodom: sa n opcija, prvo mesto n bodova, ..., poslednje 1. Pobednik ima najviše bodova. Prikazujemo i prosečan rang."),
        ("Zašto se procenti računaju od broja odgovora na pitanje, a ne od ukupnog broja glasova?",
         "Neobavezna pitanja neko preskoči; procenat treba da bude udeo među onima koji su odgovorili."),
        ("Zašto se rezultati računaju u bazi?",
         "GROUP BY agregacija vraća nekoliko desetina redova bez obzira da li je glasova 10 ili 100.000, umesto da se svi odgovori prenose u aplikaciju."),
    ]),
    ("Kontrola pristupa i pozivi", [
        ("Kako se ograničava ko sme da glasa?",
         "access_mode RESTRICTED + poll_invites: poziv konkretnog korisnika ili cele grupe. `isInvited` proverava oba u jednom upitu. Ograničena anketa se ne može objaviti bez poziva."),
        ("Zašto poll_invites ima i user_id i group_id?",
         "Jedan poziv je ili za korisnika ili za grupu; CHECK ograničenje zahteva da je tačno jedno popunjeno. Tako ne treba dve tabele."),
        ("Šta ako se korisnik doda u grupu posle poziva grupe?",
         "Ima pravo glasa, jer se članstvo proverava u trenutku glasanja (poziv grupe je dinamičan)."),
        ("Zašto vraćate 404 za tuđu anketu a ne 403?",
         "403 bi potvrdio da anketa sa tim id-em postoji; 404 ne otkriva ništa."),
        ("Kako se računa izlaznost?",
         "Broj glasova / broj korisnika sa pravom glasa; pravo glasa = UNION direktno pozvanih i članova pozvanih grupa, count DISTINCT."),
    ]),
    ("Validacija, greške, API", [
        ("Gde se radi validacija?",
         "Na tri nivoa: Zod na klijentu (odmah prikazuje greške), Zod + poslovna pravila na serveru (jedini kome verujemo) i ograničenja u bazi (UNIQUE, CHECK, NOT NULL, FK) kao poslednja linija."),
        ("Kako ista Zod šema radi na klijentu i serveru?",
         "Šema je u `src/lib/validation.ts`, običan TypeScript modul bez serverskih zavisnosti; uvoze ga i `PollEditor` i API rute."),
        ("Kako izgleda odgovor sa greškom?",
         "`{ error: { code: \"VALIDATION_ERROR\", message: \"Podaci nisu ispravni.\", details: { \"questions.0.options\": \"Potrebne su bar 2 opcije.\" } } }` sa statusom 400."),
        ("Koja je razlika između 401 i 403?",
         "401: niste prijavljeni (nema ili je neispravan token). 403: prijavljeni ste, ali nemate pravo (npr. glasač zove admin rutu)."),
        ("Šta vraća 409?",
         "Konflikt sa stanjem: već ste glasali, email je zauzet, korisnik je već pozvan ili već član grupe."),
        ("Kako se rešava straničenje?",
         "Query parametri page i pageSize (Zod: min 1, max 100). Server radi `LIMIT pageSize OFFSET (page-1)*pageSize` i posebno `count(*)`, pa vraća items, total i totalPages."),
        ("Šta je DTO i zašto ga koristite?",
         "Oblik podatka koji API šalje. Odvaja bazu od API-ja (npr. heš lozinke nikad ne izlazi, datumi su ISO tekst, status je izračunat)."),
    ]),
    ("Admin i ostalo", [
        ("Šta sve admin može?",
         "Statistika sistema, svi korisnici (promena uloge, blokiranje, brisanje), sve ankete (pregled, zatvaranje, brisanje, i trajno sa glasovima), revizioni log."),
        ("Zašto admin ne može da menja sebe?",
         "Da slučajno ne bi oduzeo sebi ulogu ili se blokirao i ostavio sistem bez administratora."),
        ("Šta je revizioni log i šta beleži?",
         "Tabela audit_logs: ko, kada, koja radnja, nad kojim entitetom i dodatni podaci (jsonb). Beleži 26 vrsta radnji, ali nikad sadržaj glasa."),
        ("Zašto se anketa sa glasovima arhivira umesto da se obriše?",
         "Da se sačuva istorija i rezultati; brisanje bi uništilo glasove. Samo admin može trajno, uz `?hard=true`."),
        ("Kako ste zaštitili aplikaciju od previše zahteva?",
         "In-memory rate limiter (fixed window) po IP: prijava, registracija i promena lozinke 10/min, glasanje 20/min. Prekoračenje vraća 429."),
        ("Šta radi proxy.ts?",
         "Pre zaštićenih stranica proverava da li postoji kolačić i ako ne, preusmerava na prijavu sa `?next=`. To je samo UX; prava provera je u API-ju."),
        ("Zašto čuvate pool, event bus i planer na globalThis?",
         "U razvoju Next.js ponovo učitava module pri izmeni koda; bez globalThis bi nastajali novi pool-ovi konekcija, više bus-ova (događaji ne bi stizali) i više planera."),
        ("Šta biste poboljšali da imate više vremena?",
         "Automatske testove, Redis za više instanci, email obaveštenja, verifikaciju emaila i 2FA za administratore."),
    ]),
]
n = 0
for group, items in QA:
    d.h2(group)
    for q, a in items:
        n += 1
        d.p(f"**{n}. {q}**", keep_next=True)
        d.p(a)

# =====================================================================
# 13. OGRANIČENJA
# =====================================================================
d.h1("Poznata ograničenja")
d.p("Dobro je znati ih unapred i reći ih iskreno ako se pitaju:")
d.bullets(
    [
        "Event bus, rate limiter i planer su u memoriji jednog Node.js procesa; za horizontalno skaliranje treba Redis ili LISTEN/NOTIFY.",
        "Glas se ne može promeniti posle slanja.",
        "Nema verifikacije emaila pri registraciji ni zaboravljene lozinke (zahteva slanje emaila).",
        "Anonimnost štiti od organizatora i administratora aplikacije, ali ne od nekoga ko u trenutku glasanja prisluškuje "
        "server (npr. loguje sve SQL upite). To je granica svakog sistema bez kriptografskog glasanja.",
        "Nema automatskih testova; provera je rađena ručno, kroz lint, proveru tipova i build u CI-ju.",
    ]
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete: dokument za učenje")
print("Sačuvano:", OUT)
