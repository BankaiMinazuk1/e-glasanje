"""Generiše skriptu "Podela po članovima" (docs/Skripta - podela po clanovima.docx).

Za svakog člana tima: šta je radio (komitovi), koje fajlove mora da zna, šta da čita u ostalim skriptama,
kako da pokaže svoj deo i pitanja sa odgovorima.

Pokretanje (iz korena projekta):
    python -X utf8 docs/alati/podela_clanova.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
OUT = os.path.join(ROOT, "docs", "Skripta - podela po clanovima.docx")

d = Doc(TEMPLATE)
DZU = "Dokument za učenje"


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete: podela posla i učenje po članovima")


def clan(ime, indeks, oblast, uvod, komitovi, fajlovi, citaj, demo, pitanja):
    d.h1(f"{ime} ({indeks}): {oblast}")
    d.p(uvod)

    d.h2("Komitovi (šta si radio, redom)")
    d.numbered([f"**{naslov}**: {opis}" for naslov, opis in komitovi])

    d.h2("Fajlovi koje moraš da znaš")
    d.p("Prvo nauči fajlove označene sa ★: oni nose glavna pravila tvog dela. Za ostale je dovoljno da znaš čemu služe.")
    d.table(["Fajl", "Šta radi", "Šta da znaš da objasniš"], fajlovi, [30, 32, 38], font_sz=17)

    d.h2("Šta da čitaš u ostalim skriptama")
    d.bullets(citaj)

    d.h2("Kako da pokažeš svoj deo u aplikaciji")
    d.numbered(demo)

    d.h2("Pitanja za tvoj deo")
    for i, (p, o) in enumerate(pitanja, 1):
        d.p(f"**P{i}. {p}**", keep_next=True)
        d.p(o)


# =====================================================================
d.h1("Kako koristiti ovu skriptu")
d.p(
    "Na odbrani asistent obično pita svakog člana za deo koji je on radio, a ponekad i opšta pitanja o celoj aplikaciji. "
    "Zato je skripta podeljena na: **deo koji svi moraju da znaju**, pa po jedno poglavlje za svakog člana."
)
d.table(
    ["Član", "Broj indeksa", "Oblast", "Komitova"],
    [
        ["Aleksa Stojković", "2023/0273", "baza, migracije, prijava i uloge, administracija", "15"],
        ["Sergej Dokić", "2023/0173", "ankete, pozivi i grupe, editor, organizator", "9"],
        ["Aleksa Ćirović", "2023/0469", "glasanje, rezultati uživo, planer, dizajn i javne stranice", "9"],
    ],
    [26, 16, 44, 14],
)
d.p("Preporučen redosled učenja za svakog člana:")
d.numbered(
    [
        "Pročitaj deo \"Šta svi moraju da znaju\" i isprobaj aplikaciju po **Uputstvu za korišćenje**.",
        "Pročitaj svoje poglavlje ovde: komitove i tabelu fajlova.",
        "Otvori svaki fajl sa ★ u VS Code-u i čitaj ga uz odgovarajuće poglavlje iz **Dokumenta za učenje**.",
        "Vežbaj pokazivanje svog dela u aplikaciji (deo \"Kako da pokažeš\").",
        "Odgovori naglas na pitanja sa kraja svog poglavlja, pa proveri odgovor.",
        "Na kraju prođite zajedno kroz **Skriptu - zahtevi predmeta** i podelite ko odgovara na koju liniju (tabela na kraju).",
    ]
)

# =====================================================================
d.h1("Šta svi moraju da znaju")
d.p("Ova pitanja mogu da dođu bilo kom članu, bez obzira ko je šta radio.")
d.bullets(
    [
        "**Šta je aplikacija:** platforma za pravljenje anketa i izbora, gde svaki korisnik glasa jednom, glas može biti "
        "tajan, rezultati se vide uživo, a glasanje traje od početka do kraja koji zada organizator.",
        "**Uloge:** gost, glasač (VOTER), organizator (ORGANIZER), administrator (ADMIN).",
        "**Tehnologije:** Next.js (React frontend + REST API u istom projektu), TypeScript, Tailwind CSS, PostgreSQL, "
        "Drizzle ORM, Zod, bcrypt, JWT, Server-Sent Events.",
        "**Arhitektura:** pregledač → REST API (`src/app/api`, Route Handler-i) → servisi (`src/lib`) → Drizzle → PostgreSQL. "
        "Rezultati uživo idu od servera ka pregledaču preko SSE.",
        "**Pokretanje:** `cd` u folder projekta, `npm.cmd run dev`, otvoriti http://localhost:3000; sveži demo podaci: "
        "`npm.cmd run db:reset`. Svi demo nalozi imaju lozinku Lozinka123.",
        "**Struktura foldera:** `src/app` stranice i API, `src/components` komponente, `src/lib` logika, `src/db` baza, "
        "`src/hooks` sopstveni hook-ovi, `src/shared` tipovi zajednički za klijent i server.",
        "**Git:** svako je radio svoj deo i ima svoje komitove; `git log --oneline` pokazuje istoriju.",
    ]
)
d.p("Iz **Dokumenta za učenje** svi treba da pročitaju poglavlja: Pregled sistema, Rečnik pojmova (bar pojmove koje ne "
    "znate), Tok jednog API zahteva, Ključni tokovi korak po korak i Bezbednost.")

# =====================================================================
clan(
    "Aleksa Stojković", "2023/0273", "baza, prijava i administracija",
    "Tvoj deo je temelj aplikacije: postavka projekta, baza podataka i migracije, sve oko naloga (registracija, prijava, "
    "odjava, uloge) i administratorski panel. Ako asistent pita za modele, migracije, autentifikaciju ili zaštitu ruta, to je tvoje.",
    [
        ("Inicijalizacija Next.js projekta i konfiguracija", "package.json, TypeScript, ESLint, .env.example."),
        ("Projektni plan aplikacije", "docs/PROJEKTNI-PLAN.md."),
        ("Drizzle šema baze, konekcija i prva migracija", "11 tabela, 6 enum tipova, docker-compose za bazu."),
        ("Deljeni DTO tipovi", "oblik podataka koje API vraća, isti na klijentu i serveru."),
        ("Serverska infrastruktura", "obrada grešaka (http.ts), rate limit, revizioni log."),
        ("Zod šeme za validaciju ulaza", "sva pravila za ispravan unos (validation.ts)."),
        ("Autentifikacija", "JWT u httpOnly kolačiću, bcrypt, sesija, uloge, zaštita stranica (proxy.ts)."),
        ("API za profil i pretragu korisnika", "izmena profila, promena lozinke, pretraga."),
        ("Admin API", "statistika, korisnici, sve ankete, revizioni log."),
        ("Demo podaci (seed)", "nalozi, grupe i ankete za isprobavanje."),
        ("Prijava, registracija, profil i zaštita stranica po ulogama", "stranice i AuthProvider."),
        ("Admin panel", "kontrolna tabla, korisnici, ankete, revizioni log."),
        ("Skripta po zahtevima projekta", "dokument."),
        ("Migracije", "nova kolona last_login_at, proširene kolone, dodatna ograničenja i indeks."),
    ],
    [
        ["★ src/db/schema.ts", "definicija svih tabela, veza i ograničenja", "11 tabela i veze; UNIQUE(poll_id, user_id) u participations; zašto su učešće i listić odvojeni; kaskadno brisanje"],
        ["★ src/db/migrations/", "4 SQL migracije", "tip svake migracije (kreiranje, dodavanje kolone, izmena kolone, ograničenja); kako nastaje: generate pa migrate"],
        ["★ src/lib/auth.ts", "pravljenje i provera JWT tokena, podešavanja kolačića", "šta je u tokenu (id, uloga), HS256, httpOnly, SameSite=Lax, 7 dana"],
        ["★ src/lib/session.ts", "ko je prijavljen: requireUser", "401 bez prijave, 403 bez uloge; korisnik se svaki put čita iz baze (blokiranje važi odmah)"],
        ["★ src/app/api/auth/*", "register, login, logout, me", "bcrypt cost 12; ista poruka za pogrešan email i lozinku; dummy heš protiv merenja vremena; rate limit 10/min"],
        ["★ src/lib/http.ts", "omotač route() i HttpError", "sve greške postaju JSON { error: { code, message } } sa pravim statusom"],
        ["src/lib/validation.ts", "Zod šeme", "iste šeme koristi i forma na klijentu i API na serveru"],
        ["src/proxy.ts", "zaštita stranica pre učitavanja", "bez kolačića preusmerava na /prijava?next=..."],
        ["src/lib/rate-limit.ts", "ograničenje broja zahteva", "brojač po IP adresi u memoriji, 429 kad se pređe granica"],
        ["src/lib/audit.ts", "upis u revizioni log", "ko je, šta i kada uradio (prijava, objava, promena uloge...)"],
        ["src/app/api/admin/*", "admin API", "sve rute samo za ADMIN; admin ne može sebi da oduzme ulogu ni da obriše sebe"],
        ["src/app/admin/*", "admin panel (stranice)", "promena uloge, blokiranje, brisanje, statistika, log"],
        ["src/db/seed.ts", "demo podaci", "fiksni UUID-jevi, ko je glasao u kojoj anketi"],
        ["src/components/AuthForm.tsx, RequireRole.tsx, providers/AuthProvider.tsx", "forme prijave, zaštita po ulozi, prijavljeni korisnik", "useAuth hook i useContext"],
    ],
    [
        f"{DZU}: Baza podataka (celo poglavlje), Backend: infrastruktura (celo), Zaštita stranica na klijentu, Registracija i prijava, Bezbednost, Git, CI i Docker.",
        "Skripta - zahtevi predmeta: delovi 2.1 (Git) i 2.3 (Backend): modeli, migracije, REST, JSON greške, tipovi korisnika, autentifikacija, kontrola pristupa.",
        "Skripta - zahtevi: zahtevi o autentifikaciji, ulogama, admin panelu i bazi.",
        "Uputstvo za korišćenje: deo Administrator.",
    ],
    [
        "Registruj novi nalog i pokaži da dobija ulogu Glasač.",
        "Pokušaj prijavu pogrešnom lozinkom: poruka ne kaže da li je pogrešan email ili lozinka.",
        "Prijavi se kao admin@glasaj.rs: Administracija → Korisnici. Pokaži kolonu sa vremenom poslednje prijave (migracija 0001).",
        "Promeni nekome ulogu i blokiraj ga (npr. luka je već blokiran: pokaži da ne može da se prijavi).",
        "Otvori Revizioni log i pokaži zapise o prijavi i promeni uloge.",
        "U VS Code-u otvori src/db/migrations i objasni četiri migracije.",
        "Kao glasač otvori http://localhost:3000/api/admin/stats: JSON greška 403.",
    ],
    [
        ("Koliko modela ima aplikacija i kako su povezani?",
         "11 tabela. Korisnik ima ankete (1:N), anketa ima pitanja (1:N), pitanje ima opcije (1:N), korisnici i grupe su "
         "povezani preko group_members (M:N), pozivi vezuju anketu sa korisnikom ili grupom, a listić ima odgovore (1:N)."),
        ("Koje tipove migracija imate?",
         "Četiri: 0000 kreiranje tabela i spoljnih ključeva, 0001 dodavanje kolone last_login_at, 0002 izmena postojećih "
         "kolona (veća dužina teksta) i 0003 dodatna CHECK ograničenja i indeks."),
        ("Kako nastaje migracija?",
         "Izmenim schema.ts, pokrenem `npx drizzle-kit generate --name ime`, drizzle-kit uporedi šemu sa prethodnim snimkom "
         "i napravi SQL fajl. Zatim `npm run db:migrate` primeni sve migracije koje još nisu primenjene."),
        ("Kako se čuva lozinka?",
         "Nikad kao tekst: čuva se bcrypt heš (cost 12). Pri prijavi bcrypt.compare upoređuje unetu lozinku sa hešom."),
        ("Kako server zna ko je prijavljen?",
         "Posle prijave server izda JWT token (id i uloga, potpisan tajnim ključem) i stavi ga u httpOnly kolačić \"auth\". "
         "Pregledač ga šalje uz svaki zahtev, a requireUser proveri potpis i pročita korisnika iz baze."),
        ("Zašto httpOnly kolačić, a ne localStorage?",
         "JavaScript ne može da pročita httpOnly kolačić, pa ga ne može ukrasti ni ubačena skripta (XSS)."),
        ("Šta je razlika između 401 i 403?",
         "401: nisi prijavljen. 403: prijavljen si, ali nemaš pravo (npr. glasač otvara admin rutu)."),
        ("Šta se desi kad admin blokira korisnika koji je već prijavljen?",
         "requireUser pri svakom zahtevu čita korisnika iz baze, pa sledeći zahtev blokiranog korisnika odmah dobija grešku, "
         "iako mu token još važi."),
        ("Šta radi rate limit?",
         "Broji zahteve po IP adresi; za prijavu i registraciju najviše 10 u minuti. Posle toga API vraća 429, što otežava "
         "pogađanje lozinki."),
        ("Šta je revizioni log?",
         "Tabela audit_logs: zapisuje ko je, šta i kada uradio (prijava, objava ankete, promena uloge...). Admin ga vidi u panelu."),
    ],
)

# =====================================================================
clan(
    "Sergej Dokić", "2023/0173", "ankete, pozivi i grupe",
    "Tvoj deo je sve što radi organizator: pravljenje i izmena anketa, pravila ankete i njen status, objava, "
    "zatvaranje, kopiranje, javne i ograničene ankete, pozivi i grupe, editor u 4 koraka i stranice organizatora. "
    "Ako asistent pita za tipove pitanja, statuse ankete ili ko sme da glasa, to je tvoje.",
    [
        ("Poslovna logika anketa", "status ankete, prava pristupa, pretvaranje u DTO (polls.ts)."),
        ("REST API za ankete", "CRUD, objava, zatvaranje, kopiranje, moje i dostupne ankete."),
        ("Grupe korisnika i pozivi na ograničene ankete", "API za grupe, članove i pozive (groups.ts)."),
        ("Editor ankete u 4 koraka", "PollEditor sa svih 5 tipova pitanja."),
        ("Organizator: kontrolna tabla, upravljanje anketom, pozivi i učesnici", "stranice organizatora."),
        ("Organizator: upravljanje grupama i članovima", "stranice za grupe."),
        ("README, CI (GitHub Actions)", "uputstvo za pokretanje i automatska provera koda."),
        ("Dokument za učenje", "dokument."),
        ("Skripta po zvaničnim zahtevima predmeta", "dokument."),
    ],
    [
        ["★ src/lib/polls.ts", "pravila ankete", "effectiveStatus (status po vremenu); getPollAccess (može li da vidi i glasa); isInvited (direktan poziv ili član grupe); loadManagedPoll (samo vlasnik ili admin)"],
        ["★ src/app/api/polls/route.ts", "GET lista, POST nova anketa", "filteri, pretraga, straničenje; samo ORGANIZER i ADMIN prave anketu; anketa i pitanja se upisuju u jednoj transakciji"],
        ["★ src/app/api/polls/[id]/route.ts", "GET, PUT, DELETE jedne ankete", "izmena samo dok je nacrt; tuđa anketa vraća 404"],
        ["★ src/app/api/polls/[id]/publish/route.ts", "objava ankete", "provere: mora biti nacrt, kraj u budućnosti, bar jedno pitanje, ograničena mora imati pozvane"],
        ["★ src/components/editor/PollEditor.tsx", "editor u 4 koraka", "Osnovno, Pitanja, Pravila i vreme, Pregled; 5 tipova pitanja; ista Zod šema kao na serveru"],
        ["src/app/api/polls/[id]/close/route.ts", "ručno zatvaranje", "anketa prelazi u CLOSED pre roka"],
        ["src/app/api/polls/[id]/duplicate/route.ts", "kopija ankete", "pravi novi nacrt sa istim pitanjima"],
        ["src/app/api/polls/[id]/invites/*", "pozivi", "poziv korisniku ili grupi, brisanje poziva"],
        ["src/lib/groups.ts, src/app/api/groups/*", "grupe i članovi", "loadManagedGroup; dodavanje i uklanjanje članova"],
        ["src/app/organizator/*", "stranice organizatora", "moje ankete, nova, izmena, upravljanje (kartice Rezultati, Pristup i pozivi, Učesnici), grupe"],
        ["README.md, .github/workflows/ci.yml", "uputstvo i CI", "CI na svaki push pokreće lint, proveru tipova, migracije, seed i build"],
    ],
    [
        f"{DZU}: src/lib/validation.ts, src/lib/polls.ts, src/lib/groups.ts, REST API: sve rute, PollEditor, Kreiranje i objava ankete, Primer: novi tip pitanja, CI.",
        "Skripta - zahtevi predmeta: deo 2.3 (API rute, REST konvencije, tipovi ruta GET/POST/PUT/PATCH/DELETE) i deo o rutama na frontendu.",
        "Skripta - zahtevi: tipovi pitanja i editor, kontrola ko sme da glasa, vremensko ograničenje (zakazivanje).",
        "Uputstvo za korišćenje: deo Organizator.",
    ],
    [
        "Prijavi se kao ana@glasaj.rs: Moje ankete → Nova anketa.",
        "Prođi kroz 4 koraka editora i dodaj različite tipove pitanja (jedan izbor, više izbora, rangiranje, skala, tekst).",
        "Sačuvaj nacrt, pa pokaži da se nacrt može menjati (Izmeni), a objavljena anketa ne može.",
        "Napravi ograničenu anketu: pokaži da objava ne prolazi bez pozvanih, pa pozovi grupu Studentski parlament FON.",
        "Prijavi se kao korisnik koji nije pozvan i pokaži da tu anketu ne vidi (404).",
        "Pokaži Kopija i Zatvori glasanje na stranici ankete.",
        "Meni Grupe: napravi grupu i dodaj članove.",
    ],
    [
        ("Koji tipovi pitanja postoje?",
         "Pet: jedan izbor, više izbora (sa najviše N odgovora), rangiranje, skala (od-do) i tekstualni odgovor."),
        ("Koje statuse ima anketa i kako se menjaju?",
         "Nacrt (DRAFT), zakazana (SCHEDULED), u toku (ACTIVE), završena (CLOSED) i arhivirana (ARCHIVED). Organizator "
         "objavljuje nacrt; posle toga status zavisi od vremena: pre početka je zakazana, između početka i kraja u toku, "
         "posle kraja završena. Arhivirana je \"obrisana\" anketa koja već ima glasove: ne briše se, da ostane istorija."),
        ("Šta radi effectiveStatus?",
         "Računa pravi status iz vremena početka i kraja, tako da anketa nikad nije \"u toku\" posle roka, čak i ako planer "
         "još nije ažurirao bazu."),
        ("Kako se proverava ko sme da glasa u ograničenoj anketi?",
         "getPollAccess poziva isInvited: korisnik sme ako je pozvan direktno ili je član pozvane grupe. Ko nije pozvan, "
         "dobija 404, da ne bi ni znao da anketa postoji."),
        ("Zašto se objavljena anketa ne može menjati?",
         "Da se pitanja ne bi menjala posle prvih glasova; to bi pokvarilo rezultate. Može se zatvoriti ili kopirati u novi nacrt."),
        ("Šta se proverava pri objavi?",
         "Da je anketa nacrt, da je kraj u budućnosti, da ima bar jedno pitanje i da ograničena anketa ima bar jednog pozvanog."),
        ("Koje HTTP metode koristite za ankete?",
         "GET /api/polls (lista), POST /api/polls (nova), GET/PUT/DELETE /api/polls/:id, POST /api/polls/:id/publish, "
         "/close i /duplicate."),
        ("Ko sme da menja ili briše anketu?",
         "Samo njen vlasnik ili admin; to proverava loadManagedPoll. Za tuđu anketu vraća 404."),
        ("Kako editor zna da je unos ispravan?",
         "Koristi istu Zod šemu kao server (validation.ts), pa greške prikaže odmah ispod polja, a server ih proveri još jednom."),
        ("Šta radi CI?",
         "GitHub Actions na svaki push pokrene lint, proveru tipova, migracije i seed nad praznom bazom i produkcijski build."),
    ],
)

# =====================================================================
clan(
    "Aleksa Ćirović", "2023/0469", "glasanje, rezultati i izgled",
    "Tvoj deo je ono što glasač vidi i radi: predaja glasa (jedan glas po korisniku, anonimnost), računanje rezultata, "
    "rezultati uživo, planer koji otvara i zatvara glasanje, dizajn sistem (UI komponente) i javne stranice. "
    "Ako asistent pita za jedan glas po korisniku, anonimnost, rezultate uživo ili React komponente i hook-ove, to je tvoje.",
    [
        ("Glasanje", "transakcija, jedan glas po korisniku, anonimni listići (votes.ts)."),
        ("Rezultati", "agregacija po tipu pitanja, Borda za rangiranje, izlaznost, CSV izvoz (results.ts)."),
        ("Rezultati u realnom vremenu (SSE) i planer", "realtime.ts, stream ruta, scheduler.ts."),
        ("Dizajn sistem, layout, navigacija i klijentski API omotač", "ui.tsx, Navbar, api-client.ts."),
        ("Početna strana i javna lista anketa", "pretraga, filteri, PollCard."),
        ("Stranica ankete", "forma za glasanje i rezultati uživo sa grafikonima."),
        ("Moja glasanja", "pregled anketa za glasača."),
        ("Projektna dokumentacija po šablonu", "Dokumentacija.docx sa dijagramima."),
        ("Uputstvo za korišćenje", "dokument."),
    ],
    [
        ["★ src/lib/votes.ts", "predaja glasa (castVote)", "provere pre upisa; transakcija; za anonimnu anketu voter_id i created_at su NULL; greška 23505 postaje 409"],
        ["★ src/lib/results.ts", "rezultati", "GROUP BY u bazi; Borda za rangiranje; izlaznost (countEligible); CSV"],
        ["★ src/lib/realtime.ts i api/polls/[id]/stream/route.ts", "rezultati uživo", "event bus; SSE veza; ping na 20 s"],
        ["★ src/hooks/usePollStream.ts", "prijem rezultata na klijentu", "EventSource; zatvaranje veze u useEffect cleanup"],
        ["★ src/components/ui.tsx", "reusable komponente", "Button, Card, Input, Modal/ConfirmDialog, Badge, Tabs, Pagination, EmptyState"],
        ["src/lib/scheduler.ts, src/instrumentation.ts", "planer", "svakih 15 s otvara zakazane i zatvara istekle ankete; pokreće se pri startu servera"],
        ["src/components/voting/VoteForm.tsx", "forma za glasanje", "5 tipova pitanja; dijalog \"Da, pošalji glas\""],
        ["src/components/results/ResultsView.tsx", "prikaz rezultata", "Recharts grafikoni; kad se vide rezultati (uživo, posle glasa, posle zatvaranja)"],
        ["src/app/ankete/[id]/page.tsx", "stranica ankete", "kartice Glasanje / Moj glas i rezultati"],
        ["src/app/page.tsx, src/app/ankete/page.tsx", "početna i javne ankete", "pretraga sa useDebounce (300 ms), filteri, straničenje"],
        ["src/components/polls/PollBits.tsx", "PollCard, StatusBadge, Countdown", "odbrojavanje: useEffect + setInterval"],
        ["src/lib/api-client.ts, src/components/layout/Navbar.tsx", "poziv API-ja, meni", "jedan omotač za fetch i greške; meni prema ulozi"],
    ],
    [
        f"{DZU}: src/lib/votes.ts, src/lib/results.ts, Rezultati u realnom vremenu, scheduler, Frontend (celo poglavlje), Glasanje i rezultati uživo, Pokušaj drugog glasanja, Istek roka.",
        "Skripta - zahtevi predmeta: deo 2.2 (Frontend): React, stranice, reusable komponente, Tailwind, funkcionalnosti, hook-ovi.",
        "Skripta - zahtevi: jedan glas po korisniku, anonimnost, rezultati u realnom vremenu, vremensko ograničenje.",
        "Uputstvo za korišćenje: delovi Gost i Glasač.",
    ],
    [
        "Prijavi se kao tamara@glasaj.rs i glasaj u anketi \"Zadovoljstvo nastavom iz Internet tehnologija\".",
        "Otvori istu anketu u drugom prozoru (npr. kao gost): rezultati se menjaju uživo posle glasa, bez osvežavanja.",
        "Pokušaj ponovo da glasaš: kartica \"Moj glas\", ponovno glasanje nije moguće.",
        "Objasni da je anketa anonimna: na listiću nema ko je glasao ni kada.",
        "Pokaži anketu \"Termin za FON hakaton 2027\": odbrojavanje do početka.",
        "Pokaži pretragu i filtere na stranici Istraži ankete.",
        "U VS Code-u otvori ui.tsx i pokaži Button i Card, pa gde se koriste.",
    ],
    [
        ("Kako ste obezbedili da korisnik glasa samo jednom?",
         "Tabela participations ima UNIQUE(poll_id, user_id). Glas se upisuje u transakciji; ako dva zahteva stignu "
         "istovremeno, baza odbije drugi (greška 23505), a mi vratimo 409 \"Već ste glasali\"."),
        ("Kako je glas anoniman ako znamo ko je glasao?",
         "Učešće (ko je glasao) i listić (šta je glasao) su odvojene tabele. Kod anonimne ankete listić nema voter_id ni "
         "vreme, pa ne može da se poveže sa učešćem."),
        ("Zašto se na anonimnom listiću ne čuva ni vreme?",
         "Jer bi se po vremenu mogao upariti sa vremenom učešća i otkriti ko je kako glasao."),
        ("Kako rade rezultati uživo?",
         "Posle svakog glasa server izračuna rezultate i objavi događaj na event bus. Ruta /stream drži otvorenu SSE vezu "
         "sa svakim pregledačem i šalje mu nove rezultate. Klijent ih prima kroz usePollStream i ponovo iscrta grafikone."),
        ("Zašto SSE, a ne WebSocket?",
         "Treba nam samo smer server → pregledač; SSE radi preko običnog HTTP-a i sam se ponovo povezuje."),
        ("Kako se računa rangiranje?",
         "Borda bodovanje: kad ima n opcija, prvo mesto donosi n bodova, drugo n-1, poslednje 1; zbir bodova svih glasača određuje redosled."),
        ("Ko zatvara anketu kad istekne rok?",
         "Planer (scheduler.ts) na svakih 15 sekundi otvara zakazane i zatvara istekle ankete. Pored toga effectiveStatus i "
         "transakcija glasanja odbijaju glas posle roka, i ako planer još nije stigao."),
        ("Koje reusable komponente imate?",
         "Button, Card, Input/Field, Modal i ConfirmDialog, Badge, Tabs, Pagination, EmptyState u ui.tsx, i PollCard sa "
         "StatusBadge u PollBits.tsx. Na primer Card se koristi u 17 fajlova."),
        ("Koje React hook-ove koristite?",
         "useState, useEffect, useContext, useRef, useMemo, useCallback, useRouter i useParams, i sopstvene: useAuth, "
         "useToast, usePollStream, useDebounce."),
        ("Šta radi useDebounce?",
         "Kašnjenje pretrage: zahtev se šalje tek 300 ms posle poslednjeg slova, da se API ne poziva na svaki taster."),
    ],
)

# =====================================================================
d.h1("Ko odgovara na koju liniju zahteva predmeta")
d.p("Kad asistent prolazi kroz zahteve, neka odgovara član čija je to oblast:")
d.table(
    ["Zahtev", "Odgovara"],
    [
        ["1.1 Korisnički zahtevi (opis, ciljna grupa, funkcionalni i nefunkcionalni zahtevi, uloge)", "svi; uloge Aleksa Stojković"],
        ["1.2 Slučajevi korišćenja, arhitektura, dijagrami sekvenci", "Aleksa Ćirović (dokumentacija); svako svoj slučaj korišćenja"],
        ["1.2 Model podataka", "Aleksa Stojković"],
        ["1.3 Izbor tehnologija", "svi"],
        ["2.1 Git, komitovi, GitHub", "svi (svako svoje komitove); CI Sergej Dokić"],
        ["2.2 React, stranice, reusable komponente, Tailwind", "Aleksa Ćirović"],
        ["2.2 Funkcionalnosti u TSX-u i hook-ovi", "Aleksa Ćirović (rezultati uživo, glasanje), Sergej Dokić (editor)"],
        ["2.2 Rute na frontendu", "Aleksa Ćirović; zaštićene rute Aleksa Stojković"],
        ["2.3 Modeli i migracije", "Aleksa Stojković"],
        ["2.3 REST API, JSON, tipovi ruta", "Sergej Dokić (ankete); JSON greške Aleksa Stojković"],
        ["2.3 Tipovi korisnika, autentifikacija, kontrola pristupa", "Aleksa Stojković"],
        ["Tema: tipovi pitanja, ko sme da glasa", "Sergej Dokić"],
        ["Tema: jedan glas, anonimnost, rezultati uživo, vremensko ograničenje", "Aleksa Ćirović"],
    ],
    [60, 40],
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete: podela po članovima")
print("Sačuvano:", OUT)
