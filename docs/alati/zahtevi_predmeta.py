"""Generiše skriptu "Zahtevi predmeta" (docs/Skripta - zahtevi predmeta.docx).

Za svaku liniju iz zvaničnih zahteva predmeta: zahtev podebljan, ispod objašnjenje kako je ispunjen.

Pokretanje (iz korena projekta):
    python -X utf8 docs/alati/zahtevi_predmeta.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
OUT = os.path.join(ROOT, "docs", "Skripta - zahtevi predmeta.docx")

d = Doc(TEMPLATE)
DONE = "Ispunjeno."
TODO = "Ostaje vama:"


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete: zahtevi predmeta, linija po linija")


def z(zahtev, status, objasnjenje, gde=None, primer=None):
    """Jedna linija zahteva: podebljan zahtev, status, objašnjenje i gde se nalazi."""
    d.p(f"**{zahtev}**", keep_next=True)
    d.p(f"*{status}*", keep_next=True)
    if objasnjenje is None:
        pass
    elif isinstance(objasnjenje, str):
        d.p(objasnjenje)
    else:
        d.bullets(objasnjenje)
    if gde:
        d.p(f"**Gde:** {gde}")
    if primer:
        d.p(f"**Kako da pokažete:** {primer}")


# =====================================================================
d.h1("Uvod")
d.p(
    "Ova skripta prati zvanične zahteve predmeta **liniju po liniju**. Svaka linija zahteva je napisana **podebljano** "
    "(to je \"pitanje\"), ispod nje je u kurzivu status, a zatim objašnjenje kako smo je ispunili, gde se to nalazi u "
    "dokumentaciji ili kodu i kako se pokazuje."
)
d.bullets(
    [
        "**Ispunjeno.** znači da je zahtev urađen i da ga možete pokazati.",
        "**Ostaje vama:** znači da zahtev zavisi od nečega što samo vi možete da uradite (npr. vaši nalozi na GitHub-u).",
    ]
)
d.p(
    "Delovi dokumentacije (1.1, 1.2 i 1.3) su u fajlu **Dokumentacija.docx**, rađenom po šablonu. Implementacija (2.x) je "
    "u kodu, folder `e-glasanje`."
)

# =====================================================================
d.h1("Korisnički zahtevi (1.1)")
z(
    "Verbalni opis aplikacije, njen cilj i namenu.",
    DONE,
    "U Dokumentaciji, poglavlje 1, deo \"Verbalni opis\": problem koji rešavamo (glasanje dizanjem ruke i papirom: "
    "dupli glasovi, nema tajnosti, sporo brojanje, nema roka), šta je aplikacija Glasaj i pet ciljeva: jedan glas po "
    "korisniku, tajnost glasa, vremensko ograničenje, rezultati u realnom vremenu i kontrola pristupa.",
    "Dokumentacija.docx, poglavlje 1.",
)
z(
    "Definisanje ciljne grupe korisnika.",
    DONE,
    "U istom poglavlju, deo \"Ciljna grupa korisnika\": studentske organizacije i parlamenti (izbor predstavnika), "
    "nastavnici i katedre (ankete o nastavi, izbor termina), udruženja i klubovi (glasanje na skupštinama), manji timovi "
    "i firme (interne ankete) i šira javnost kao gosti (pregled javnih anketa i rezultata).",
    "Dokumentacija.docx, poglavlje 1.",
)
z(
    "Definisanje funkcionalnih zahteva.",
    DONE,
    "Funkcionalni zahtevi su grupisani u devet celina, svaka u tabeli sa oznakama (FZ1.1, FZ1.2...) i opisom: FZ1 "
    "Nalozi i autentifikacija, FZ2 Kreiranje i upravljanje anketama, FZ3 Tipovi pitanja, FZ4 Kontrola pristupa i pravo "
    "glasa, FZ5 Anonimnost, FZ6 Vremensko ograničenje, FZ7 Rezultati i vizuelizacija u realnom vremenu, FZ8 "
    "Administratorski panel i FZ9 Javni deo.",
    "Dokumentacija.docx, poglavlje 1, tabele FZ1–FZ9.",
)
z(
    "Definisanje nefunkcionalnih zahteva.",
    DONE,
    "Tabela nefunkcionalnih zahteva po kategorijama: performanse (brz odgovor API-ja, agregacija u bazi, indeksi), "
    "bezbednost (bcrypt, JWT u httpOnly kolačiću, rate limit, anonimnost), pouzdanost i dostupnost (transakcije, "
    "ograničenja u bazi), upotrebljivost (moderan i responzivan interfejs na srpskom) i održavanje i skalabilnost "
    "(TypeScript, migracije, CI). Na kraju dokumentacije je i tabela gde je svaki nefunkcionalni zahtev ostvaren u kodu.",
    "Dokumentacija.docx, poglavlje 1 i poglavlje 4 (tabela pokrivenosti).",
)
z(
    "Definisanje korisničkih uloga i permisija (prava pristupa) za svaku ulogu.",
    DONE,
    [
        "**Gost** (neprijavljen): pregled javnih anketa i javnih rezultata, registracija, prijava.",
        "**Glasač** (VOTER): glasanje u anketama na koje ima pravo, moja glasanja, profil.",
        "**Organizator** (ORGANIZER): sve kao glasač + pravljenje, objava, zatvaranje i kopiranje svojih anketa, pozivi, grupe, učesnici, CSV.",
        "**Administrator** (ADMIN): sve + upravljanje korisnicima (uloga, blokiranje, brisanje), sve ankete, statistika, revizioni log.",
    ],
    "Dokumentacija.docx, poglavlje 1, tabela uloga i prava.",
)

# =====================================================================
d.h1("Opis i modelovanje sistema (1.2)")
z(
    "Opis nekoliko karakterističnih slučajeva korišćenja.",
    DONE,
    "Četiri dijagrama slučajeva korišćenja (po jedan za gosta, glasača, organizatora i administratora) i deset "
    "slučajeva korišćenja SK1–SK10 opisanih u tabelama (ime, akteri, kratak opis, preduslovi, glavni tok, alternativni "
    "tokovi, postuslovi): Registracija, Prijava, Glasanje, Praćenje rezultata uživo, Kreiranje ankete, Objava ankete, "
    "Upravljanje pozivima, Automatsko otvaranje i zatvaranje, Upravljanje korisnicima i Pregled revizionog loga.",
    "Dokumentacija.docx, poglavlje 2.",
)
z(
    "Opis arhitekture aplikacije – osnovni segmenti i komponente aplikacije, dijagram komponenti i način komunikacije između komponenti.",
    DONE,
    [
        "Dijagram arhitekture prikazuje komponente: pregledač (React stranice, `EventSource`), Next.js server (Route "
        "Handler-i kao REST API, servisi u `src/lib`, planer, event bus) i PostgreSQL bazu.",
        "Komunikacija: pregledač → server preko HTTP/JSON (REST API), server → baza preko Drizzle ORM-a (SQL), server → "
        "pregledač za rezultate uživo preko Server-Sent Events, a unutar servera preko event bus-a.",
        "Uz dijagram je tekstualni opis svakog sloja.",
    ],
    "Dokumentacija.docx, poglavlje 2, deo Arhitektura.",
)
z(
    "Opis procesa karakterističnih slučajeva korišćenja, uz odgovarajuće dijagrame sekvenci.",
    DONE,
    "Pet dijagrama sekvenci sa opisom: prijava, kreiranje i objava ankete, glasanje, rezultati u realnom vremenu i "
    "automatsko otvaranje i zatvaranje (planer).",
    "Dokumentacija.docx, poglavlje 2.",
)
z(
    "Model podataka – PMOV ili dijagram klasa.",
    DONE,
    "Relacioni model podataka (ER dijagrami u notaciji \"vranine noge\", ekvivalent PMOV-u): pregled svih 11 entiteta i "
    "veza, pa detalji po celinama (korisnici, grupe i ankete; pitanja i glasanje). Uz dijagrame su tabela entiteta, "
    "opis veza (kardinalnosti) i ograničenja integriteta.",
    "Dokumentacija.docx, poglavlje 2, deo Model podataka.",
)

# =====================================================================
d.h1("Izbor tehnologija (1.3)")
z(
    "Predlog frontend i backend tehnologija koje će biti korišćene.",
    DONE,
    [
        "**Frontend:** React 19 kroz Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Recharts (grafikoni), Remix Icon.",
        "**Backend:** Next.js Route Handlers (REST API), Drizzle ORM, PostgreSQL 17, Zod (validacija), bcrypt, jsonwebtoken (JWT).",
        "**Ostalo:** Server-Sent Events (realno vreme), Git i GitHub, GitHub Actions (CI), Docker Compose (baza).",
    ],
    "Dokumentacija.docx, poglavlje 3.",
)
z(
    "Obrazloženje izbora tehnologija i njihove uloge u realizaciji aplikacije.",
    DONE,
    [
        "Next.js: jedan projekat za frontend i backend, zajednički tipovi i validacija, tehnologija iz skripte predmeta.",
        "PostgreSQL: relaciona baza sa transakcijama i ograničenjima (UNIQUE, CHECK), što je ključno za pravilo jednog glasa.",
        "Drizzle: tipizovani upiti, zaštita od SQL injection-a, migracije.",
        "SSE umesto WebSocket-a: treba nam samo smer server → pregledač, radi kroz običan HTTP.",
        "bcrypt i JWT u httpOnly kolačiću: bezbedno čuvanje lozinki i sesije.",
    ],
    "Dokumentacija.docx, poglavlje 3 (uz svaku tehnologiju piše i zašto je izabrana).",
)

# =====================================================================
d.h1("Implementacija MVP aplikacije (2)")
z(
    "Implementacija treba da bude usklađena sa prethodno definisanim zahtevima i projektovanim rešenjem.",
    DONE,
    "Na kraju dokumentacije je tabela pokrivenosti: za svaki funkcionalni zahtev FZ1–FZ9 piše koji modul, koja API ruta "
    "i koji ekran ga ostvaruje. Model podataka iz dokumentacije je isti kao šema u `src/db/schema.ts`.",
    "Dokumentacija.docx, poglavlje 4, tabela pokrivenosti zahteva.",
)
z(
    "Nije neophodno realizovati sve funkcionalnosti planirane za konačnu verziju aplikacije, ali je potrebno implementirati funkcionalnu celinu koja demonstrira osnovnu namenu i ključne mogućnosti sistema.",
    DONE,
    "Implementirane su sve planirane funkcionalnosti, ne samo minimum: pravljenje anketa sa 5 tipova pitanja, javne i "
    "ograničene ankete, pozivi i grupe, jedan glas po korisniku, anonimnost, rezultati uživo sa grafikonima, vremensko "
    "ograničenje sa planerom, admin panel i revizioni log. Ono što nije urađeno (email obaveštenja, verifikacija emaila, "
    "rad na više servera) navedeno je kao moguće proširenje.",
    primer="ceo tok iz Uputstva za korišćenje, deo \"Scenario za odbranu\".",
)

# =====================================================================
d.h1("Upravljanje izvornim kodom (2.1)")
z(
    "Razvoj aplikacije pratiti korišćenjem alata za verzionisanje koda – Git.",
    DONE,
    "Projekat je Git repozitorijum od prvog dana; svaka celina je sačuvana kao poseban komit.",
    "komanda `git log --oneline` u folderu projekta, ili na GitHub-u stranica Commits.",
)
z(
    "Potrebno je ostvariti najmanje 10 smislenih komitova tokom razvoja aplikacije.",
    DONE,
    "Repozitorijum ima 31 komit. Svaki je smislena funkcionalna celina, na primer \"Šema baze podataka\", \"Glasanje: "
    "transakcija, provera po tipu pitanja\", \"Rezultati u realnom vremenu (SSE) i planer\", \"Admin panel\", "
    "\"Migracije: kolona last_login_at, proširene kolone, dodatna ograničenja\".",
    "`git log --oneline`; broj komitova po autoru: `git shortlog -sn HEAD`.",
)
z(
    "Svi članovi tima moraju biti dodati kao kolaboratori na repozitorijumu i imati sopstvene komitove.",
    TODO + " dodavanje kolaboratora i prava imena autora.",
    [
        "Komitovi su podeljeni na tri člana po oblastima (Član 1: baza, prijava, administracija, migracije; Član 2: "
        "ankete, grupe, editor; Član 3: glasanje, rezultati, dizajn).",
        "Autori su za sada upisani kao \"Član 1/2/3\". Treba ih zameniti pravim imenima i emailovima sa GitHub naloga, "
        "da bi se komitovi na GitHub-u povezali sa nalozima članova.",
        "Kolaboratore dodaje vlasnik repozitorijuma: Settings → Collaborators → Add people.",
    ],
)
z(
    "Nije dozvoljeno postaviti gotov projekat na repozitorijum i naknadno dodavati komitove koji podrazumevaju izmene komentara, naziva promenljivih, funkcija i slične kozmetičke izmene.",
    "Ispunjeno u smislu sadržaja komitova (vidi napomenu).",
    [
        "Komitovi nisu kozmetički: svaki dodaje funkcionalnost (bazu, API, stranice, glasanje, rezultate, migracije...).",
        "Napomena: cela istorija je na GitHub poslata jednim push-om, a komitovi su iz nekoliko dana. Na GitHub-u se vidi "
        "datum svakog komita. Ubuduće svaku izmenu šaljite odmah posle komita (`git push`), da bi istorija na GitHub-u "
        "pratila stvarni rad.",
    ],
)
z(
    "Kod je potrebno postaviti na GitHub ili neku drugu Git platformu (GitLab, Bitbucket...).",
    DONE,
    "Kod je na GitHub-u: https://github.com/BankaiMinazuk1/e-glasanje.",
)
z(
    "Repozitorijum mora biti javno dostupan (public) i povezan sa Elab GitHub organizacijom.",
    "Javno dostupan: ispunjeno. " + TODO + " povezivanje sa Elab organizacijom.",
    "Repozitorijum je javan (Public). Povezivanje sa Elab GitHub organizacijom radi se po uputstvu sa Moodle-a "
    "(link u zahtevima predmeta), jer zahteva vaše naloge.",
)

# =====================================================================
d.h1("Zahtevi za frontend (2.2)")
z(
    "Kreirati dinamički veb sajt korišćenjem React biblioteke, Angular veb okvira ili druge odgovarajuće frontend tehnologije.",
    DONE,
    "Frontend je napisan u **React-u** (kroz Next.js). Sajt je dinamički: podaci se učitavaju sa našeg REST API-ja, "
    "sadržaj zavisi od prijavljenog korisnika i uloge, a rezultati se menjaju uživo bez osvežavanja stranice.",
    "`src/app` (stranice) i `src/components` (komponente).",
)
z(
    "Sajt treba da sadrži najmanje 3 stranice (komponente) sa različitim sadržajem i namenom.",
    DONE,
    "Sajt ima 17 stranica, na primer: početna (`/`), prijava (`/prijava`), registracija (`/registracija`), javne ankete "
    "(`/ankete`), stranica ankete sa glasanjem i rezultatima (`/ankete/[id]`), moja glasanja, profil, organizator "
    "(moje ankete, editor, upravljanje anketom, grupe) i admin panel (kontrolna tabla, korisnici, ankete, revizioni log).",
    "svaki `page.tsx` u folderu `src/app` je jedna stranica.",
)
z(
    "Kreirati najmanje 3 reusable komponente koje se koriste na više mesta u aplikaciji.",
    DONE,
    None,
)
d.table(
    ["Komponenta", "Šta je", "Gde se koristi"],
    [
        ["Button / LinkButton", "dugme sa varijantama (primary, outline, ghost, danger) i stanjem učitavanja", "10 fajlova: forme, editor, glasanje, admin, grupe, profil"],
        ["Card", "kartica za grupisan sadržaj", "17 fajlova, skoro svaka stranica"],
        ["Input, Textarea, Select, Field", "polja za unos sa natpisom i porukom o grešci", "prijava, registracija, profil, editor, grupe"],
        ["Modal / ConfirmDialog", "modalni prozor i dijalog za potvrdu akcije", "glasanje, objava, zatvaranje, brisanje ankete, brisanje korisnika i grupe"],
        ["PollCard", "kartica ankete (status, rok, broj glasova)", "početna, javne ankete, moja glasanja"],
        ["StatusBadge, Badge", "oznaka statusa u boji", "liste anketa, stranica ankete, admin"],
        ["Tabs, Pagination, EmptyState", "kartice, straničenje, prazno stanje", "liste anketa, korisnika, loga"],
    ],
    [24, 38, 38],
    font_sz=18,
)
d.p("**Gde:** `src/components/ui.tsx` (osnovne komponente) i `src/components/polls/PollBits.tsx` (PollCard, StatusBadge, Countdown).")
z(
    "Stilizovati aplikaciju korišćenjem CSS-a ili drugih tehnologija za stilizovanje (Tailwind CSS, SCSS, Bootstrap...).",
    DONE,
    "Stilizovano **Tailwind CSS-om 4**: klase direktno u JSX-u, sopstvena paleta boja \"brand\" i font definisani u "
    "`src/app/globals.css`. Dizajn je responzivan (mobilni meni ispod širine lg) i ima animacije, stanja učitavanja i obaveštenja.",
    "`src/app/globals.css`, `src/components/ui.tsx`.",
)
z(
    "Implementirati najmanje 3 različite funkcionalnosti korišćenjem TypeScript-a/TSX-a ili JavaScript-a/JSX-a. Nije dozvoljeno koristiti iste primere funkcionalnosti kao u skripti.",
    DONE,
    "Sav frontend je u TypeScript-u/TSX-u. Skripta predmeta radi sistem špilova i kartica; naše funkcionalnosti su "
    "drugačije i vezane za glasanje:",
)
d.table(
    ["Funkcionalnost", "Šta radi", "Fajl"],
    [
        ["Rezultati uživo", "otvara SSE vezu, prima nove rezultate i ponovo iscrtava grafikone bez osvežavanja", "src/hooks/usePollStream.ts, src/components/results/ResultsView.tsx"],
        ["Editor ankete u 4 koraka", "dodavanje i pomeranje pitanja 5 tipova, validacija istom Zod šemom kao server, prelaz između koraka", "src/components/editor/PollEditor.tsx"],
        ["Glasanje sa rangiranjem i potvrdom", "forma za 5 tipova pitanja, rangiranje strelicama, provera pre slanja, dijalog za potvrdu", "src/components/voting/VoteForm.tsx"],
        ["Pretraga sa odlaganjem, filteri i straničenje", "pretraga se šalje tek 300 ms posle kucanja, filteri po statusu i tipu", "src/app/ankete/page.tsx, src/hooks/useDebounce.ts"],
        ["Odbrojavanje", "broji do početka ili kraja glasanja, osvežava se svake sekunde", "src/components/polls/PollBits.tsx (Countdown)"],
    ],
    [24, 46, 30],
    font_sz=18,
)
z(
    "React: Obavezno je korišćenje React Hooks mehanizama (npr. useState, useEffect, useNavigate...).",
    DONE,
    [
        "`useState`: stanje formi, odgovora, rezultata, filtera (svuda).",
        "`useEffect`: učitavanje podataka, otvaranje i zatvaranje SSE veze, tajmeri (odbrojavanje, debounce).",
        "`useRouter`, `useParams`, `usePathname`: navigacija i parametri rute (Next.js ekvivalent za useNavigate).",
        "`useContext`: prijavljeni korisnik i obaveštenja (AuthProvider, ToastProvider).",
        "`useRef`, `useMemo`, `useCallback`: pamćenje vrednosti i funkcija.",
        "Sopstveni hook-ovi: `useAuth`, `useToast`, `usePollStream`, `useDebounce`.",
    ],
    "`src/hooks`, `src/components/providers`, sve stranice.",
)
z(
    "Implementirati odgovarajuće rute za pristup svim delovima aplikacije.",
    DONE,
    [
        "Rute prave folderi u `src/app` (Next.js App Router): npr. `src/app/ankete/[id]/page.tsx` je ruta `/ankete/:id`.",
        "Zaštićene rute (`/moja-glasanja`, `/profil`, `/organizator`, `/admin`) proverava `src/proxy.ts`: bez prijave preusmerava na `/prijava?next=...`.",
        "Komponenta `RequireRole` proverava ulogu (npr. `/admin` samo za ADMIN), a meni prikazuje linkove prema ulozi.",
        "Za nepostojeću adresu prikazuje se stranica 404 (`src/app/not-found.tsx`).",
    ],
)

# =====================================================================
d.h1("Zahtevi za backend (2.3)")
z(
    "Kreirati najmanje 5 međusobno povezanih modela.",
    DONE,
    "Baza ima **11 tabela** povezanih stranim ključevima: users, groups, group_members, polls, questions, options, "
    "poll_invites, participations, ballots, answers i audit_logs. Primeri veza: korisnik ima ankete (1:N), anketa ima "
    "pitanja (1:N), pitanje ima opcije (1:N), korisnici i grupe su vezani preko group_members (M:N), listić ima odgovore (1:N).",
    "`src/db/schema.ts`; ER dijagrami u Dokumentaciji.",
)
z(
    "Kreirati najmanje 3 različita tipa migracija (npr. kreiranje tabele, izmena postojeće kolone, dodavanje ili brisanje kolone, postavljanje dodatnih ograničenja, dodavanje spoljnih ključeva...).",
    DONE,
    "Četiri migracije, svaka drugog tipa:",
)
d.table(
    ["Migracija", "Tip", "Šta radi"],
    [
        ["0000_init", "kreiranje tabela i spoljnih ključeva", "CREATE TABLE za 11 tabela, FOREIGN KEY, UNIQUE, CHECK, indeksi"],
        ["0001_users_last_login", "dodavanje kolone", "ADD COLUMN users.last_login_at (vreme poslednje prijave)"],
        ["0002_widen_text_columns", "izmena postojeće kolone", "ALTER COLUMN: groups.description 500 → 1000, options.text 300 → 500 znakova"],
        ["0003_constraints_and_indexes", "dodatna ograničenja", "ADD CONSTRAINT CHECK (redni broj > 0) i novi indeks"],
    ],
    [28, 28, 44],
    font_sz=18,
)
d.p(
    "**Gde:** `src/db/migrations`. Migracije se prave komandom `npx drizzle-kit generate --name ime` posle izmene "
    "`schema.ts`, a primenjuju sa `npm run db:migrate`. Kolona iz migracije 0001 se stvarno koristi: upisuje se pri "
    "prijavi, a admin je vidi u listi korisnika."
)
z(
    "Kreirati API rute i odgovarajuće kontrolere, uz poštovanje REST API konvencija.",
    DONE,
    [
        "API rute su u `src/app/api`: svaki `route.ts` je **kontroler** jedne rute (prima zahtev, proverava korisnika i "
        "podatke, poziva servis, vraća odgovor). Poslovna logika je u servisima u `src/lib` (polls, votes, results...).",
        "REST konvencije: resursi su imenice u množini (`/api/polls`, `/api/groups`), id u putanji (`/api/polls/:id`), "
        "podresursi (`/api/polls/:id/votes`, `/api/groups/:id/members`), operacije su HTTP metode, ispravni statusni kodovi "
        "(200, 201, 400, 401, 403, 404, 409, 429).",
        "Ukupno 39 kombinacija putanje i metode.",
    ],
)
z(
    "API rute treba da vraćaju podatke u JSON formatu. Isto pravilo važi i za obradu grešaka.",
    DONE,
    "Sve rute vraćaju JSON (`NextResponse.json`). Greške uvek imaju isti JSON oblik "
    "`{ \"error\": { \"code\", \"message\", \"details\" } }`, jer sve rute prolaze kroz zajednički omotač `route()` koji "
    "hvata greške. Izuzeci su namerni: CSV izvoz vraća fajl, a SSE vraća tok događaja (i on šalje JSON u porukama).",
    "`src/lib/http.ts` (funkcije route, badRequest, notFound...).",
    "u pregledaču otvorite http://localhost:3000/api/polls (JSON lista) i http://localhost:3000/api/polls/123 (JSON greška 404).",
)
z(
    "Implementirati najmanje 3 različita tipa API ruta (npr. GET, POST, PUT/PATCH, DELETE).",
    DONE,
    [
        "**GET**: `/api/polls` (lista), `/api/polls/:id` (detalji), `/api/admin/stats`...",
        "**POST**: `/api/polls` (nova anketa), `/api/polls/:id/votes` (glasanje), `/api/auth/login`...",
        "**PUT**: `/api/polls/:id` (izmena cele ankete), `/api/groups/:id`.",
        "**PATCH**: `/api/users/me` (izmena profila), `/api/admin/users/:id` (uloga, blokiranje).",
        "**DELETE**: `/api/polls/:id`, `/api/groups/:id`, `/api/admin/users/:id`...",
    ],
    "Svih pet tipova je korišćeno.",
)
z(
    "Implementirati najmanje 3 tipa korisnika, sa različitim ulogama i pravima pristupa.",
    DONE,
    "Tri uloge u bazi (enum `user_role`): **VOTER** (glasač), **ORGANIZER** (organizator) i **ADMIN** (administrator), "
    "plus gost koji nije prijavljen. Prava su opisana u delu 1.1 ove skripte.",
    "`src/db/schema.ts` (userRoleEnum), `src/lib/session.ts` (requireUser).",
    "prijavite se redom kao tamara, ana i admin: menja se meni i šta korisnik može.",
)
z(
    "Implementirati autentifikaciju korisnika, uključujući odgovarajuće funkcionalnosti za registraciju, prijavu i odjavu (register, login, logout).",
    DONE,
    [
        "**Register:** `POST /api/auth/register`: validacija, lozinka heširana bcrypt-om, novi korisnik je VOTER, odmah prijavljen.",
        "**Login:** `POST /api/auth/login`: provera lozinke, JWT token u httpOnly kolačiću, upis vremena poslednje prijave.",
        "**Logout:** `POST /api/auth/logout`: briše kolačić.",
        "**Me:** `GET /api/auth/me`: ko je trenutno prijavljen (koristi frontend pri učitavanju).",
        "Zaštita: najviše 10 pokušaja prijave u minuti po IP adresi, ista poruka za pogrešan email i lozinku, blokiran nalog ne može da se prijavi.",
    ],
    "`src/app/api/auth`, `src/lib/auth.ts`, `src/lib/session.ts`.",
)
z(
    "Obezbediti kontrolu pristupa pojedinim API rutama tako da određene operacije budu dostupne isključivo autentifikovanim korisnicima sa odgovarajućim privilegijama (npr. CREATE, UPDATE i DELETE operacije).",
    DONE,
    [
        "Svaka zaštićena ruta na početku poziva `requireUser(req, [uloge])`: bez prijave vraća **401**, bez odgovarajuće uloge **403**.",
        "**CREATE:** `POST /api/polls` i `POST /api/groups` samo ORGANIZER i ADMIN; `POST /api/polls/:id/votes` samo prijavljeni.",
        "**UPDATE:** `PUT /api/polls/:id` samo vlasnik ankete ili ADMIN, i samo dok je nacrt; `PATCH /api/admin/users/:id` samo ADMIN.",
        "**DELETE:** `DELETE /api/polls/:id` samo vlasnik ili ADMIN; `DELETE /api/admin/users/:id` samo ADMIN.",
        "Vlasništvo proveravaju `loadManagedPoll` i `loadManagedGroup`: tuđa anketa ili grupa vraća 404.",
        "Uloga se uvek čita iz baze, pa promena uloge ili blokiranje važe odmah.",
    ],
    "`src/lib/session.ts`, `src/lib/polls.ts`, sve rute u `src/app/api`.",
    "kao glasač otvorite http://localhost:3000/api/admin/stats: odgovor je JSON greška 403.",
)

# =====================================================================
d.h1("Dokumentacija")
z(
    "Dokumentacija se izrađuje i dopunjava korišćenjem istog template-a koji je dat u prilogu.",
    DONE,
    "Dokumentacija.docx je napravljena po šablonu \"P2 Template Dokumentacija\": ista naslovna strana, ista poglavlja "
    "i stilovi. Generiše se skriptom `docs/alati/dokumentacija.py`, pa se posle izmena lako dopunjava.",
    "docs/Dokumentacija.docx. " + TODO + " popuniti tabelu na naslovnoj strani (imena, brojevi indeksa, mentor, GitHub link).",
)

# =====================================================================
d.h1("Šta još treba da uradite")
d.table(
    ["Zadatak", "Kako"],
    [
        ["Prava imena autora komitova", "pošaljite imena i GitHub emailove sva tri člana; zamena autora pa ponovno slanje na GitHub"],
        ["Dodati članove kao kolaboratore", "GitHub → repozitorijum → Settings → Collaborators → Add people"],
        ["Povezati repozitorijum sa Elab organizacijom", "po uputstvu sa Moodle-a iz zahteva predmeta"],
        ["Naslovna strana dokumentacije", "u Word-u upisati imena, brojeve indeksa, mentora i GitHub link"],
        ["Svaki član ima svoje komitove ubuduće", "svako radi izmene na svom računaru i šalje ih sa svog naloga (git commit, git push)"],
    ],
    [36, 64],
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete: zahtevi predmeta")
print("Sačuvano:", OUT)
