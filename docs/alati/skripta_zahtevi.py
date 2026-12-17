"""Generiše kratku skriptu organizovanu po zahtevima projekta (docs/Skripta - zahtevi.docx).

Za svaki zahtev: šta se traži, kako je urađeno, gde je u kodu, kako se pokazuje u aplikaciji i pitanja sa odgovorima.

Pokretanje (iz korena projekta):
    python -X utf8 docs/alati/skripta_zahtevi.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
OUT = os.path.join(ROOT, "docs", "Skripta - zahtevi.docx")

d = Doc(TEMPLATE)


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete: skripta po zahtevima")


def zahtev(naslov, trazi, kako, fajlovi, demo, pitanja, kod=None, kod_naslov=None):
    """Jedan zahtev u istom obliku: šta se traži, kako, gde, demo, pitanja."""
    d.h2(re.sub(r"^\d+\. ", "", naslov))
    d.h4("Šta se traži")
    d.p(trazi)
    d.h4("Kako smo uradili")
    if isinstance(kako, str):
        d.p(kako)
    else:
        d.bullets(kako)
    if kod:
        d.code(kod, title=kod_naslov)
    d.h4("Gde je u kodu")
    d.table(["Fajl", "Šta je tu"], fajlovi, [42, 58], font_sz=18)
    d.h4("Kako da pokažeš u aplikaciji")
    d.numbered(demo)
    d.h4("Moguća pitanja")
    for q, a in pitanja:
        d.p(f"**P: {q}**", keep_next=True)
        d.p(f"O: {a}")


# =====================================================================
d.h1("Uvod")
d.p(
    "Ova skripta je skraćena verzija \"Dokumenta za učenje\", organizovana **po zahtevima projekta**. Za svaki zahtev "
    "ima isti raspored: šta se traži, kako smo ga ispunili (prostim rečima), u kojim fajlovima je kod, kako da ga "
    "pokažete uživo u aplikaciji i koja pitanja mogu da postave. Za detalje o bilo kom fajlu pogledajte \"Dokument za učenje\"."
)
d.p("Demo nalozi (lozinka za sve: **Lozinka123**):")
d.table(
    ["Nalog", "Uloga"],
    [
        ["admin@glasaj.rs", "Administrator"],
        ["ana@glasaj.rs", "Organizator"],
        ["tamara@glasaj.rs, jelena@glasaj.rs", "Glasač"],
        ["luka@glasaj.rs", "Blokiran glasač"],
    ],
    [60, 40],
)
d.p("Pre odbrane pokrenite `npm run db:reset` da baza bude u početnom stanju, pa `npm run dev`.")
d.h2("Pregled zahteva")
d.table(
    ["#", "Zahtev", "Ispunjeno kroz"],
    [
        ["1", "Ankete sa različitim tipovima pitanja", "5 tipova pitanja, editor u 4 koraka"],
        ["2", "Kontrola ko sme da glasa", "javne i ograničene ankete, pozivi pojedinaca i grupa"],
        ["3", "Jedan glas po korisniku", "UNIQUE ograničenje u bazi + transakcija"],
        ["4", "Anonimnost glasova", "odvojene tabele učešća i listića"],
        ["5", "Rezultati u realnom vremenu uz vizuelizaciju", "SSE + grafikoni (Recharts)"],
        ["6", "Vremenski ograničena glasanja", "početak i kraj, status iz vremena, planer"],
        ["7", "Frontend, backend, baza", "Next.js (React + Route Handlers) + PostgreSQL"],
        ["8", "Sopstveni REST API", "39 ruta pod /api"],
        ["9", "Autentifikacija i autorizacija", "bcrypt, JWT u httpOnly kolačiću, provera uloge"],
        ["10", "Najmanje 3 uloge", "glasač, organizator, administrator (+ gost)"],
        ["11", "Administratorski panel", "statistika, korisnici, ankete, revizioni log"],
        ["12", "Najmanje 5 modela", "11 tabela"],
        ["13", "Moderan UI, bez CMS-a", "sopstvene komponente na Tailwind CSS-u"],
        ["14", "Git doprinos svih članova", "komitovi podeljeni na 3 člana"],
    ],
    [6, 44, 50],
)

# =====================================================================
d.h1("Zahtevi teme")

zahtev(
    "1. Kreiranje glasanja i anketa sa različitim tipovima pitanja",
    "Organizator mora moći da napravi glasanje ili anketu i da u njoj koristi pitanja različitih tipova.",
    [
        "Postoje dve vrste: **ELECTION** (formalno glasanje) i **SURVEY** (anketa).",
        "Pet tipova pitanja: **jedan izbor** (radio), **više izbora** (checkbox, sa min/max), **rangiranje** "
        "(poređaj opcije), **ocena** na skali (npr. 1–5) i **slobodan tekst**.",
        "Editor ima 4 koraka: Osnovno → Pitanja → Pravila i vreme → Pregled. Pitanja se dodaju, pomeraju, dupliraju, brišu.",
        "Pravila (bar 2 opcije, opcije se ne ponavljaju, min <= max, kraj posle početka) proverava **ista Zod šema** "
        "i u pregledaču i na serveru.",
        "Anketa se prvo čuva kao **nacrt** (menja se slobodno), pa se objavljuje. Posle objave se ne menja.",
        "Sva pitanja su u jednoj tabeli `questions`; kolone koje ne važe za dati tip su NULL. Opcije su u `options`.",
    ],
    [
        ["src/components/editor/PollEditor.tsx", "editor u 4 koraka"],
        ["src/lib/validation.ts (pollInputSchema)", "pravila za anketu i pitanja"],
        ["src/app/api/polls/route.ts (POST)", "čuvanje nove ankete u transakciji"],
        ["src/app/api/polls/[id]/route.ts (PUT)", "izmena, samo dok je nacrt"],
        ["src/app/api/polls/[id]/publish/route.ts", "objava"],
        ["src/lib/polls.ts (insertQuestions)", "upis pitanja i opcija"],
        ["src/db/schema.ts (questions, options)", "tabele"],
    ],
    [
        "Prijavite se kao ana@glasaj.rs → meni Moje ankete → Nova anketa.",
        "Dodajte po jedno pitanje svakog tipa; pokušajte Dalje sa samo jednom opcijom (vidi se greška).",
        "Sačuvajte nacrt, pa na stranici ankete kliknite Objavi.",
    ],
    [
        ("Koji tipovi pitanja postoje?", "Jedan izbor, više izbora, rangiranje, ocena na skali i slobodan tekst."),
        ("Zašto su sva pitanja u jednoj tabeli?",
         "Jednostavnije je: jedna tabela sa kolonom `type`, a polja specifična za tip (npr. skala, min/max izbora) su NULL kad ne važe."),
        ("Zašto se objavljena anketa ne može menjati?",
         "Neko je možda već glasao; promena pitanja bi promenila značenje tog glasa. Može se klonirati i napraviti nova."),
        ("Gde se proverava da pitanje ima bar 2 opcije?",
         "U Zod šemi `pollInputSchema` (superRefine). Istu šemu koristi i editor i server."),
    ],
)

zahtev(
    "2. Kontrola ko sme da glasa",
    "Organizator određuje ko ima pravo glasa u njegovoj anketi.",
    [
        "Svaka anketa je ili **PUBLIC** (glasa svako prijavljen) ili **RESTRICTED** (samo pozvani).",
        "Pozivi su u tabeli `poll_invites`: poziva se **konkretan korisnik** (po emailu) ili **cela grupa**.",
        "Grupe (npr. \"Studentski parlament\") organizator pravi jednom i koristi u više anketa. Ko se kasnije doda u grupu, i on dobija pravo glasa.",
        "Ograničena anketa se ne može objaviti bez bar jednog poziva.",
        "Sva pravila su u jednoj funkciji `getPollAccess`, koju koriste prikaz, glasanje i rezultati.",
        "Ko nije pozvan ne može ni da **vidi** ograničenu anketu: server vraća 404.",
    ],
    [
        ["src/lib/polls.ts (getPollAccess, isInvited)", "sva pravila pristupa"],
        ["src/app/api/polls/[id]/invites/route.ts", "dodavanje i lista poziva"],
        ["src/app/api/groups/**", "grupe i članovi"],
        ["src/db/schema.ts (poll_invites, groups, group_members)", "tabele"],
        ["src/app/organizator/grupe/**", "stranice za grupe"],
    ],
    [
        "Kao ana@glasaj.rs otvorite anketu \"Izbor predsednika Studentskog parlamenta\" (ograničena) → kartica Pristup i pozivi.",
        "Prijavite se kao korisnik koji nije pozvan: anketa se ne vidi u listi, a direktan link daje \"Anketa nije pronađena\".",
        "Meni Grupe → Studentski parlament FON: prikažite članove grupe.",
    ],
    [
        ("Kako proveravate da li je korisnik pozvan?",
         "Jednim upitom: poll_invites LEFT JOIN group_members, gde je pozvan direktno ILI je član pozvane grupe."),
        ("Zašto 404, a ne 403 za tuđu ograničenu anketu?", "403 bi otkrio da anketa postoji; 404 ne otkriva ništa."),
        ("Može li se pozvati i korisnik i grupa u isti poziv?",
         "Ne. CHECK ograničenje u bazi zahteva da je popunjeno tačno jedno: user_id ili group_id."),
    ],
)

zahtev(
    "3. Jedan glas po korisniku",
    "Svaki korisnik sme da glasa samo jednom u istoj anketi.",
    [
        "Tabela `participations` beleži ko je glasao, sa ograničenjem **UNIQUE(poll_id, user_id)**: baza ne dozvoljava dva reda za istog korisnika u istoj anketi.",
        "Glas se upisuje u **transakciji**: učešće + listić + odgovori + log. Ili se upiše sve, ili ništa.",
        "Ako stignu dva zahteva istovremeno, drugi INSERT krši UNIQUE, baza vraća grešku 23505 i server odgovara **409 \"Već ste glasali\"**.",
        "U interfejsu forma za glasanje nestaje posle glasanja, a pre slanja postoji dijalog za potvrdu (glas se ne menja).",
    ],
    [
        ["src/db/schema.ts (participations)", "UNIQUE ograničenje"],
        ["src/lib/votes.ts (castVote)", "provere i transakcija"],
        ["src/app/api/polls/[id]/votes/route.ts", "API ruta za glasanje"],
        ["src/lib/http.ts (isUniqueViolation)", "prepoznavanje greške 23505"],
    ],
    [
        "Kao tamara@glasaj.rs glasajte u aktivnoj anketi.",
        "Osvežite stranicu: umesto forme piše \"Već ste glasali\".",
        "(Opciono) Pošaljite isti zahtev iz Postman-a: odgovor je 409.",
    ],
    [
        ("Zar nije dovoljno u kodu proveriti da li je već glasao?",
         "Nije. Dva istovremena zahteva mogu oba proći tu proveru. Samo ograničenje u bazi je pouzdano; provera u kodu je tu za lepu poruku."),
        ("Šta je transakcija?",
         "Grupa naredbi koja uspeva cela ili nikako. Bez nje bi moglo da ostane zabeleženo da je glasao, a da glas ne postoji."),
        ("Može li korisnik da promeni glas?",
         "Ne, kao papirni listić u kutiji. Zato postoji potvrda pre slanja."),
    ],
    kod="""await db.transaction(async (tx) => {
  await tx.insert(participations).values({ pollId, userId: user.id });   // UNIQUE
  const [ballot] = await tx.insert(ballots).values({
    pollId, voterId: poll.isAnonymous ? null : user.id,
  }).returning();
  await tx.insert(answers).values(rows.map((r) => ({ ...r, ballotId: ballot.id })));
});
// greška 23505 (UNIQUE) → 409 "Već ste glasali u ovoj anketi." """,
    kod_naslov="src/lib/votes.ts (skraćeno)",
)

zahtev(
    "4. Anonimnost glasova",
    "Kod anonimnog glasanja niko ne sme da sazna kako je određeni korisnik glasao.",
    [
        "Podaci su podeljeni u **dve tabele bez veze**: `participations` (KO je glasao) i `ballots` + `answers` (ŠTA je glasano).",
        "Kod anonimne ankete listić nema `voter_id` (NULL) ni vreme `created_at` (NULL), da se ne bi uparili po vremenu.",
        "ID listića je nasumičan UUID, pa ni redosled ne otkriva ništa.",
        "Tekstualni odgovori se prikazuju nasumičnim redosledom.",
        "Revizioni log beleži samo da je neko glasao, nikad sadržaj.",
        "Organizator bira da li je anketa anonimna ili poimenična; glasač to vidi pre glasanja.",
    ],
    [
        ["src/db/schema.ts (participations, ballots)", "dve odvojene tabele"],
        ["src/lib/votes.ts", "voterId i createdAt su null za anonimne"],
        ["src/lib/results.ts", "tekst nasumično (ORDER BY random())"],
        ["src/components/voting/VoteForm.tsx", "obaveštenje o anonimnosti iznad forme"],
    ],
    [
        "Otvorite anonimnu anketu: iznad forme piše \"Anonimno glasanje\".",
        "Kao organizator otvorite karticu Učesnici: vidi se ko je glasao, ali ne i kako.",
        "Za poimeničnu anketu (kao marko@glasaj.rs, \"Najomiljeniji programski jezik 2026\") u istoj kartici vide se i odgovori po učesniku.",
    ],
    [
        ("Može li admin u bazi da vidi kako sam glasao?",
         "Ne. Između učešća i listića ne postoji nikakva veza: nema voter_id, nema vremena, id je nasumičan."),
        ("Zašto i vreme na listiću mora biti NULL?",
         "Jer bi se vreme listića i vreme učešća mogli upariti i tako otkriti ko je glasao."),
        ("Kako onda sprečavate dupli glas ako je glas anoniman?",
         "Preko tabele participations, koja zna ko je glasao (ali ne i šta)."),
    ],
)

zahtev(
    "5. Rezultati u realnom vremenu uz vizuelizaciju",
    "Rezultati treba da se prikazuju grafički i da se osvežavaju odmah, bez ponovnog učitavanja stranice.",
    [
        "Stranica ankete otvori **SSE vezu** (Server-Sent Events) ka `/api/polls/:id/stream`.",
        "Posle svakog glasa server izračuna nove rezultate i preko **event bus-a** ih pošalje svim otvorenim vezama te ankete.",
        "React prima podatke i ponovo iscrta grafikone (biblioteka **Recharts**): pita za jedan izbor, trake za više "
        "izbora, poredak sa Borda bodovima za rangiranje, stubići i prosek za ocenu, lista za tekst.",
        "Rezultati se računaju u bazi (GROUP BY), brzo i nezavisno od broja glasova.",
        "Organizator bira kad učesnici vide rezultate: **uživo**, **posle glasanja** ili **posle zatvaranja**; SSE to proverava za svaku poruku.",
        "Za ograničene ankete prikazuje se i izlaznost (glasovi / broj pozvanih).",
    ],
    [
        ["src/app/api/polls/[id]/stream/route.ts", "SSE ruta"],
        ["src/lib/realtime.ts", "event bus (EventEmitter)"],
        ["src/hooks/usePollStream.ts", "prijem poruka u pregledaču (EventSource)"],
        ["src/lib/results.ts", "računanje rezultata, Borda, CSV"],
        ["src/components/results/ResultsView.tsx", "grafikoni"],
    ],
    [
        "Otvorite istu aktivnu anketu u dva pregledača: u jednom kao organizator (kartica Rezultati), u drugom kao glasač.",
        "Glasač glasa → grafikon kod organizatora se pomeri odmah, bez osvežavanja. Oznaka \"Uživo\" je zelena.",
    ],
    [
        ("Šta je SSE i zašto ne WebSocket?",
         "SSE je jednosmerna veza server → pregledač preko običnog HTTP-a, sa automatskim ponovnim povezivanjem. Nama treba samo taj smer, pa je jednostavnije od WebSocket-a."),
        ("Zašto ne pitati server na svake 2 sekunde (polling)?",
         "Polling šalje zahteve i kad nema promena i kasni; SSE šalje odmah i samo kad ima promene."),
        ("Kako se računa rangiranje?",
         "Borda metodom: sa n opcija, prvo mesto dobija n bodova, poslednje 1. Pobeđuje opcija sa najviše bodova."),
    ],
)

zahtev(
    "6. Vremenski ograničena glasanja",
    "Glasanje ima početak i kraj; van tog perioda glasanje nije moguće.",
    [
        "Svaka anketa ima `starts_at` i `ends_at`; baza proverava da je kraj posle početka (CHECK).",
        "Status (zakazana, aktivna, zatvorena) server **uvek računa iz vremena** (`effectiveStatus`), pa ne zavisi od sata korisnika.",
        "Vreme se proverava još jednom unutar transakcije glasanja, pa se glas tačno na isteku odbija.",
        "**Planer** svakih 15 s otvara zakazane i zatvara istekle ankete u bazi i obaveštava otvorene stranice (\"Glasanje je počelo!\", \"Glasanje je završeno\").",
        "Organizator može i ručno da zatvori anketu pre roka.",
        "Na stranici ankete teče odbrojavanje do početka ili kraja.",
    ],
    [
        ["src/lib/polls.ts (effectiveStatus)", "status iz vremena"],
        ["src/lib/scheduler.ts", "planer (setInterval 15 s)"],
        ["src/instrumentation.ts", "pokretanje planera pri startu servera"],
        ["src/app/api/polls/[id]/close/route.ts", "ručno zatvaranje"],
        ["src/components/polls/PollBits.tsx (Countdown)", "odbrojavanje"],
    ],
    [
        "Otvorite zakazanu anketu (\"Termin za FON hakaton\"): glasanje nije moguće, vidi se odbrojavanje.",
        "Napravite anketu sa krajem za 2 minuta, objavite je, sačekajte: stranica sama javi da je glasanje završeno.",
        "Ili kao organizator kliknite Zatvori glasanje na aktivnoj anketi.",
    ],
    [
        ("Šta ako planer ne radi?",
         "Glasanje je i dalje ispravno, jer se status računa iz vremena pri svakom zahtevu. Samo bi obaveštenje u pregledaču kasnilo."),
        ("Zašto ne verujete satu na računaru korisnika?",
         "Korisnik može da ga promeni. Odbrojavanje na stranici je samo prikaz; odluku donosi server."),
    ],
    kod="""export function effectiveStatus(p, now = new Date()) {
  if (p.status === "DRAFT" || p.status === "ARCHIVED") return p.status;
  if (p.status === "CLOSED" || p.closedAt) return "CLOSED";
  if (now >= p.endsAt) return "CLOSED";
  if (now < p.startsAt) return "SCHEDULED";
  return "ACTIVE";
}""",
    kod_naslov="src/lib/polls.ts",
)

# =====================================================================
d.h1("Opšti zahtevi projekta")

zahtev(
    "7. Frontend, backend i baza podataka",
    "Aplikacija mora imati sva tri sloja.",
    [
        "**Frontend**: React stranice i komponente (`src/app/**/page.tsx`, `src/components`), stilizovane Tailwind-om.",
        "**Backend**: Next.js Route Handlers (`src/app/api/**/route.ts`) i servisi u `src/lib`.",
        "**Baza**: PostgreSQL; šema u `src/db/schema.ts`, pristup preko Drizzle ORM-a, migracije u `src/db/migrations`.",
        "Sve je u jednom Next.js projektu (full-stack), kao u skripti predmeta.",
    ],
    [
        ["src/app, src/components", "frontend"],
        ["src/app/api, src/lib", "backend"],
        ["src/db", "baza: šema, konekcija, migracije, seed"],
    ],
    [
        "Pokažite strukturu foldera u VS Code-u.",
        "Pokažite pgAdmin ili `npm run db:studio` sa tabelama i podacima.",
    ],
    [
        ("Gde je backend ako je sve Next.js?",
         "U Route Handler-ima (`route.ts`) pod `src/app/api` i u servisima u `src/lib`. Oni rade na serveru, ne u pregledaču."),
        ("Šta je ORM?",
         "Alat koji omogućava rad sa bazom kroz TypeScript umesto ručnog SQL-a, sa proverom tipova i zaštitom od SQL injection-a."),
    ],
)

zahtev(
    "8. Sopstveni REST API",
    "Frontend komunicira sa backendom preko sopstvenog REST API-ja.",
    [
        "39 kombinacija putanja i metoda pod `/api`: prijava, korisnici, ankete, pozivi, glasanje, rezultati, grupe, administracija.",
        "Resursi imaju URL (`/api/polls/:id`), operacije su HTTP metode (GET, POST, PUT, PATCH, DELETE), odgovori su JSON.",
        "Ispravni statusni kodovi: 200, 201, 400, 401, 403, 404, 409, 429, 500.",
        "Greške uvek imaju isti oblik: `{ error: { code, message, details } }`, preko zajedničkog omotača `route()`.",
        "Svaki ulaz se validira Zod šemom; pretraga, filteri i straničenje preko query parametara.",
        "API radi i iz Postman-a (token u zaglavlju `Authorization: Bearer`).",
    ],
    [
        ["src/app/api/**/route.ts", "sve rute"],
        ["src/lib/http.ts", "route(), greške, parseBody, parseQuery"],
        ["src/lib/api-client.ts", "kako frontend poziva API"],
    ],
    [
        "U pregledaču otvorite DevTools (F12) → Network, pa glasajte: vidi se POST /api/polls/.../votes i odgovor 201.",
        "Otvorite http://localhost:3000/api/polls direktno: vidi se JSON.",
    ],
    [
        ("Koja je razlika između 401 i 403?",
         "401 znači da niste prijavljeni; 403 da ste prijavljeni ali nemate pravo."),
        ("Razlika PUT i PATCH?",
         "PUT menja ceo resurs (izmena cele ankete), PATCH samo deo (npr. ime i prezime u profilu)."),
        ("Šta vraća 409?", "Konflikt: već ste glasali, email je zauzet, korisnik je već pozvan."),
    ],
)

zahtev(
    "9. Autentifikacija i autorizacija",
    "Korisnici se prijavljuju, a sistem proverava šta ko sme da radi.",
    [
        "**Registracija**: lozinka se hešira **bcrypt-om** (faktor 12); u bazi je samo heš.",
        "**Prijava**: provera lozinke, pa server izdaje **JWT** token u **httpOnly** kolačiću (JavaScript ne može da ga ukrade), SameSite=Lax (zaštita od CSRF), važi 7 dana.",
        "Pri svakom zahtevu server proverava potpis tokena i **čita korisnika iz baze**, pa blokada ili promena uloge važe odmah.",
        "**Autorizacija**: `requireUser(req, [\"ADMIN\"])` proverava ulogu, a `loadManagedPoll` da li je korisnik vlasnik.",
        "Zaštita od pogađanja: najviše 10 pokušaja prijave u minuti, ista poruka za pogrešan email i lozinku.",
        "Na frontendu `proxy.ts` i `RequireRole` samo preusmeravaju; prava zaštita je na serveru.",
    ],
    [
        ["src/app/api/auth/login, register, logout, me", "prijava i registracija"],
        ["src/lib/auth.ts", "JWT i opcije kolačića"],
        ["src/lib/session.ts", "getSessionUser, requireUser"],
        ["src/proxy.ts, src/components/RequireRole.tsx", "zaštita stranica"],
        ["src/components/providers/AuthProvider.tsx", "prijavljeni korisnik u React-u"],
    ],
    [
        "Registrujte novi nalog (nova uloga je uvek Glasač).",
        "Pokušajte prijavu kao luka@glasaj.rs: \"Vaš nalog je blokiran\".",
        "Kao glasač otvorite /admin: \"Nemate pristup ovoj stranici\".",
        "F12 → Application → Cookies: kolačić `auth` je označen kao HttpOnly.",
    ],
    [
        ("Zašto token u kolačiću, a ne u localStorage?",
         "localStorage može da pročita svaki JavaScript, pa bi ga XSS napad ukrao; httpOnly kolačić JavaScript ne vidi."),
        ("Da li je JWT šifrovan?", "Nije, samo potpisan. Može da se pročita, ali ne i da se izmeni bez tajnog ključa."),
        ("Zašto bcrypt?", "Spor je namerno i ima so, pa je pogađanje lozinki iz ukradene baze nepraktično."),
    ],
)

zahtev(
    "10. Najmanje 3 uloge",
    "Sistem mora imati bar tri korisničke uloge sa različitim pravima.",
    [
        "**Glasač (VOTER)**: glasa, vidi svoja glasanja, menja profil. Svako ko se registruje je glasač.",
        "**Organizator (ORGANIZER)**: pravi i objavljuje ankete, poziva korisnike i grupe, vidi učesnike, izvozi CSV.",
        "**Administrator (ADMIN)**: sve to + upravljanje korisnicima i svim anketama, statistika, revizioni log.",
        "Pored toga **gost** (neprijavljen) vidi javne ankete i javne rezultate.",
        "Ulogu dodeljuje samo admin; pri registraciji se ne može izabrati.",
    ],
    [
        ["src/db/schema.ts (userRoleEnum)", "uloge u bazi"],
        ["src/lib/session.ts (requireUser)", "provera uloge na serveru"],
        ["src/components/layout/Navbar.tsx", "meni prema ulozi"],
    ],
    [
        "Prijavite se redom kao tamara, ana i admin i pokažite kako se meni i mogućnosti menjaju.",
        "Kao admin promenite tamari ulogu u Organizator, pa ona posle osvežavanja vidi meni Moje ankete i Grupe.",
    ],
    [
        ("Može li korisnik sam sebi da da ulogu admina?",
         "Ne. Registracija ne prima ulogu, a samo admin je menja (i ne može da menja sebe)."),
        ("Gde se proverava uloga?", "Na serveru, u svakoj API ruti preko `requireUser(req, [uloge])`."),
    ],
)

zahtev(
    "11. Administratorski panel",
    "Administrator ima poseban deo aplikacije za upravljanje sistemom.",
    [
        "**Kontrolna tabla**: broj korisnika po ulogama, ankete po statusu, glasovi, grafikon aktivnosti za 14 dana, top 5 anketa.",
        "**Korisnici**: pretraga, promena uloge, blokiranje i deblokiranje, brisanje.",
        "**Ankete**: sve ankete u sistemu, filter po statusu, brisanje (i trajno).",
        "**Revizioni log**: ko je, kada i šta uradio (prijave, izmene, objave, glasanja bez sadržaja glasa).",
    ],
    [
        ["src/app/admin/**", "stranice panela"],
        ["src/app/api/admin/**", "API za administraciju"],
        ["src/lib/audit.ts", "upis u revizioni log"],
    ],
    [
        "Prijavite se kao admin@glasaj.rs → Administracija.",
        "Blokirajte korisnika, pa u logu pokažite zapis USER_BLOCKED.",
    ],
    [
        ("Šta se beleži u log, a šta ne?",
         "Prijave, izmene naloga, sve radnje nad anketama i grupama i činjenica da je neko glasao. Sadržaj glasa nikad."),
        ("Zašto admin ne može da blokira sebe?", "Da sistem slučajno ne ostane bez administratora."),
    ],
)

zahtev(
    "12. Najmanje 5 modela",
    "Baza mora imati bar pet modela (entiteta).",
    "Imamo **11 tabela**: users, groups, group_members, polls, questions, options, poll_invites, participations, "
    "ballots, answers i audit_logs. Povezane su stranim ključevima, sa ograničenjima (UNIQUE, CHECK) i indeksima.",
    [
        ["src/db/schema.ts", "sve tabele, veze i ograničenja"],
        ["src/db/migrations/0000_init.sql", "generisan SQL"],
    ],
    [
        "Pokažite ER dijagram iz dokumentacije ili tabele u pgAdmin-u.",
    ],
    [
        ("Koje su glavne veze?",
         "Korisnik ima ankete i grupe; anketa ima pitanja, pitanje ima opcije; listić ima odgovore; korisnici i grupe su vezani preko group_members (više-prema-više)."),
        ("Šta znači ON DELETE CASCADE?",
         "Kad se obriše red, brišu se i redovi koji zavise od njega (npr. brisanje ankete briše njena pitanja)."),
    ],
)

zahtev(
    "13. Moderan korisnički interfejs, bez CMS-a",
    "Interfejs treba da izgleda kao komercijalan proizvod, a aplikacija ne sme biti napravljena u CMS-u (WordPress i sl.).",
    [
        "Sav kod je pisan ručno: Next.js + React, bez CMS-a i bez gotovih šablona.",
        "Sopstveni skup komponenti (dugmad, forme, kartice, modali, tabovi, obaveštenja) na Tailwind CSS-u, sa bojama brenda.",
        "Prilagođeno telefonu (mobilni meni), stanja učitavanja (skeleton), prazna stanja, obaveštenja (toast), dijalozi za potvrdu.",
    ],
    [
        ["src/components/ui.tsx", "osnovne komponente"],
        ["src/app/globals.css", "boje i font"],
        ["src/components/layout/Navbar.tsx", "meni (i mobilni)"],
    ],
    [
        "Prođite kroz početnu stranu, listu anketa i rezultate.",
        "F12 → režim telefona: prikažite mobilni meni.",
    ],
    [
        ("Zašto niste koristili gotovu biblioteku komponenti?",
         "Zahtev je bio originalan UI; Tailwind daje punu kontrolu nad izgledom, a komponente su male i jednostavne."),
    ],
)

zahtev(
    "14. Git doprinos svih članova",
    "Svaki član tima mora imati vidljiv doprinos kroz Git komitove.",
    [
        "Komitovi su podeljeni na tri člana po oblastima:",
        "Aleksa Stojković: baza, prijava, administracija; Sergej Dokić: ankete, grupe, editor; Aleksa Ćirović: glasanje, rezultati, dizajn.",
        "GitHub Actions (CI) pri svakom push-u proverava lint, tipove, migracije i build.",
    ],
    [
        ["Git istorija", "`git log` i `git shortlog -sn HEAD`"],
        [".github/workflows/ci.yml", "automatska provera"],
    ],
    [
        "U VS Code-u Source Control → Graph, ili na GitHub-u stranica Commits i Insights → Contributors.",
    ],
    [
        ("Šta je radio ko?", "Svako opisuje svoju oblast iz tabele iznad."),
    ],
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete: skripta po zahtevima")
print("Sačuvano:", OUT)
