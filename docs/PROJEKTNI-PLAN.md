# Glasaj — platforma za e-glasanje i ankete

Projektni plan MVP aplikacije (predmet Internet tehnologije, FON).
Radni naziv aplikacije: **Glasaj** (može se promeniti).

---

## 1. Cilj i namena aplikacije

Organizacije (studentski parlamenti, udruženja, katedre, firme) i dalje često glasaju dizanjem ruke, papirnim listićima ili preko Google formi. Takvi načini imaju iste nedostatke:

- ista osoba može da glasa više puta ili da glasa umesto drugoga;
- tajnost glasa nije garantovana jer organizator vidi ko je šta odgovorio;
- brojanje je sporo, a rezultati nisu vidljivi dok ih neko ručno ne sabere;
- glasanje nema jasan početak i kraj, pa se glasovi primaju i posle roka.

**Glasaj** je web aplikacija u kojoj organizator pravi glasanje ili anketu sa različitim tipovima pitanja, određuje ko sme da učestvuje i kada, a sistem garantuje:

1. **jedan glas po korisniku**, što se sprovodi na nivou baze, a ne samo u interfejsu;
2. **tajnost glasa**: kod anonimnih glasanja ni organizator ni administrator ne mogu povezati glas sa osobom;
3. **vremensko ograničenje**: glasanje se automatski otvara i zatvara u zadato vreme;
4. **rezultate u realnom vremenu**: grafikoni se osvežavaju bez ponovnog učitavanja stranice, čim neko glasa.

## 2. Ciljna grupa korisnika

- **Studentske organizacije i parlamenti**: izbor predstavnika, usvajanje odluka.
- **Nastavnici i katedre**: ankete o kvalitetu nastave, izbor termina.
- **Udruženja i klubovi**: glasanje članova na skupštinama.
- **Manji timovi i firme**: interne ankete zadovoljstva, odluke tima.
- **Šira javnost (gosti)**: pregled javnih anketa i objavljenih rezultata.

## 3. Korisničke uloge i privilegije

Sistem ima **četiri uloge**: tri obavezne i jednu dodatnu, koja ima smisla za temu.

| Uloga | Ko je to | Dozvoljene funkcije | Ograničenja | Pristup podacima |
|---|---|---|---|---|
| **Gost** (neprijavljen) | Posetilac sajta | Početna strana, lista javnih anketa, detalji javne ankete, javni rezultati (ako ih organizator dozvoli), registracija, prijava | Ne može da glasa ni da kreira ankete | Samo javne ankete i javni zbirni rezultati |
| **Glasač** (`VOTER`) | Registrovani korisnik | Sve što i gost, plus glasanje (jednom po anketi), pregled anketa na koje je pozvan, „Moja glasanja“, rezultati po pravilima ankete, izmena profila i lozinke | Ne kreira ankete i ne vidi tuđe pojedinačne glasove | Svoj profil; ankete kojima ima pristup; zbirni rezultati |
| **Organizator** (`ORGANIZER`) | Korisnik kome je admin dodelio ovu ulogu | Sve što i glasač, plus kreiranje, izmena (dok je nacrt), objava, zatvaranje, kloniranje i brisanje **svojih** anketa; pitanja i opcije; određivanje ko sme da glasa (pojedinci i grupe); pravljenje grupa; detaljni rezultati i izvoz u CSV | Ne može menjati tuđe ankete; ne može menjati anketu kad je počela; **kod anonimnih anketa ne vidi ko je kako glasao** | Svoje ankete, njihovi učesnici (ko je glasao, ne kako) i rezultati; svoje grupe |
| **Administrator** (`ADMIN`) | Upravlja sistemom | Administratorski panel: statistika, upravljanje korisnicima (uloge, blokiranje, brisanje), moderacija svih anketa (zatvaranje, brisanje), upravljanje grupama, pregled revizionog loga | **Ni admin ne vidi vezu glasač ↔ glas kod anonimnih anketa.** Ne može da glasa umesto drugog korisnika | Svi korisnici, sve ankete, zbirni rezultati, revizioni log |

## 4. Funkcionalni zahtevi

### FZ1 Nalozi i autentifikacija
- **FZ1.1** Registracija (ime, prezime, email, lozinka) sa validacijom; nalog dobija ulogu `VOTER`.
- **FZ1.2** Prijava emailom i lozinkom; sistem izdaje JWT token.
- **FZ1.3** Odjava.
- **FZ1.4** Pregled i izmena profila; promena lozinke.
- **FZ1.5** Blokiran korisnik ne može da se prijavi.

### FZ2 Kreiranje i upravljanje anketama (organizator)
- **FZ2.1** Kreiranje ankete: naslov, opis, vrsta (**glasanje** ili **anketa**), početak i kraj, pravila (anonimnost, ko sme da glasa, kada se vide rezultati).
- **FZ2.2** Dodavanje, izmena, brisanje i promena redosleda pitanja i opcija.
- **FZ2.3** Statusi ankete: `DRAFT` (nacrt) → `SCHEDULED` (zakazana) → `ACTIVE` (aktivna) → `CLOSED` (zatvorena).
- **FZ2.4** Objava ankete: proverava se da je ispravna (svako pitanje ima opcije, kraj je posle početka).
- **FZ2.5** Ručno prevremeno zatvaranje ankete.
- **FZ2.6** Kloniranje ankete (nova anketa sa istim pitanjima, u nacrtu).
- **FZ2.7** Brisanje ankete. Ankete sa glasovima se ne brišu nego arhiviraju.
- **FZ2.8** Pretraga, filtriranje (status, vrsta) i stranicenje liste anketa.
- **FZ2.9** Kada anketa počne, pitanja se više ne mogu menjati.

### FZ3 Tipovi pitanja
- **FZ3.1** Jedan izbor (`SINGLE_CHOICE`), uz šablon „Za / Protiv / Uzdržan“ za formalna glasanja.
- **FZ3.2** Više izbora (`MULTIPLE_CHOICE`) sa minimalnim i maksimalnim brojem izbora.
- **FZ3.3** Rangiranje (`RANKING`): korisnik ređa opcije po prioritetu; rezultat se računa Borda bodovanjem.
- **FZ3.4** Ocena na skali (`RATING`), npr. 1–5 ili 1–10, sa oznakama krajeva skale.
- **FZ3.5** Slobodan tekst (`TEXT`), uz ograničenje dužine.
- **FZ3.6** Pitanje može biti obavezno ili neobavezno.

### FZ4 Kontrola pristupa i prava glasa
- **FZ4.1** **Javna** anketa: vide je svi; glasa svaki prijavljeni korisnik.
- **FZ4.2** **Ograničena** anketa: vide je i glasaju samo pozvani korisnici i članovi pozvanih grupa.
- **FZ4.3** Organizator pravi **grupe** korisnika (npr. „Studentski parlament 2026“) i poziva celu grupu.
- **FZ4.4** **Jedan glas po korisniku po anketi**, garantovano jedinstvenim ograničenjem u bazi i transakcijom.
- **FZ4.5** Glas je konačan i ne može se menjati (standard za tajno glasanje).
- **FZ4.6** Korisnik vidi da li je već glasao i ankete u kojima još nije.

### FZ5 Anonimnost
- **FZ5.1** Organizator bira da li je anketa **anonimna** ili **javna** (poimenična). Kada anketa počne, izbor se ne može promeniti.
- **FZ5.2** Kod anonimne ankete sistem čuva *da je* korisnik glasao, ali ne i *kako*; listić nema vezu sa korisnikom.
- **FZ5.3** Kod poimenične ankete organizator vidi pojedinačne odgovore uz ime glasača.
- **FZ5.4** Učesnik pre glasanja jasno vidi da li je anketa anonimna.

### FZ6 Vremensko ograničenje
- **FZ6.1** Anketa ima početak i kraj; sistem je automatski otvara i zatvara.
- **FZ6.2** Server odbija glasove pre početka i posle kraja, bez obzira na stanje u interfejsu.
- **FZ6.3** Učesnik vidi odbrojavanje do početka ili kraja.

### FZ7 Rezultati i vizuelizacija u realnom vremenu
- **FZ7.1** Zbirni rezultati po pitanju: stubičasti grafikon ili pita za izbor, histogram i prosek za ocene, Borda bodovi za rangiranje, lista odgovora za tekst.
- **FZ7.2** Rezultati se osvežavaju **u realnom vremenu** (Server-Sent Events) čim neko glasa, bez ponovnog učitavanja stranice.
- **FZ7.3** Prikazuje se izlaznost: broj glasova i, kod ograničene ankete, procenat od broja pozvanih.
- **FZ7.4** Organizator bira kada se vide rezultati: **uvek uživo**, **posle glasanja** ili **posle zatvaranja**.
- **FZ7.5** Izvoz rezultata u CSV (organizator i admin).

### FZ8 Administratorski panel
- **FZ8.1** Kontrolna tabla: broj korisnika, anketa po statusu i glasova; aktivnost po danima.
- **FZ8.2** Upravljanje korisnicima: pretraga, promena uloge, blokiranje i deblokiranje, brisanje.
- **FZ8.3** Moderacija anketa: pregled svih anketa, prinudno zatvaranje, brisanje.
- **FZ8.4** Pregled i uređivanje svih grupa.
- **FZ8.5** Revizioni log: ko je, kada i šta uradio (prijava, kreiranje i zatvaranje ankete, promena uloge…). Log **ne beleži sadržaj glasa**.

### FZ9 Javni deo
- **FZ9.1** Početna strana sa predstavljanjem platforme i istaknutim javnim anketama.
- **FZ9.2** Lista javnih anketa sa pretragom i filterima.
- **FZ9.3** Javna stranica rezultata zatvorene ankete (ako to pravila ankete dozvoljavaju).

## 5. Nefunkcionalni zahtevi

| Kategorija | Zahtev |
|---|---|
| **Performanse** | API odgovara za manje od 300 ms pri uobičajenom opterećenju. Ažurirani rezultati stižu do svih posmatrača za manje od 1 s od glasa. Rezultati se računaju agregatnim upitima u bazi (`GROUP BY`), a ne učitavanjem svih glasova u memoriju. Liste su stranicenje. Ciljno: 200 istovremenih korisnika na jednoj instanci. |
| **Bezbednost** | Lozinke heširane bcrypt-om (cost 12). JWT potpisan tajnim ključem, sa rokom važenja; čuva se u `httpOnly`, `SameSite=Lax` kolačiću (za Postman se podržava i `Authorization: Bearer`). Autorizacija po ulogama i po vlasništvu nad resursom na **svakom** endpointu. Zod validacija svih ulaza. Frontend i API su na istom domenu (Next.js), pa CORS nije potreban, a kolačić `SameSite=Lax` štiti od CSRF. Ograničenje broja zahteva (rate limit) na registraciji, prijavi i glasanju. Drizzle ORM koristi parametrizovane upite, što štiti od SQL injection. React escapuje izlaz (zaštita od XSS). Nikakvi tajni podaci u kodu, sve je u `.env`. |
| **Pouzdanost i dostupnost** | Glas se upisuje u **jednoj transakciji** (evidencija učešća i listić zajedno). Jedinstveno ograničenje `(pollId, userId)` sprečava dvostruki glas i kod istovremenih zahteva. Rok se proverava na serveru. Planer otvara i zatvara ankete i posle restarta servera. Centralizovana obrada grešaka sa jasnim porukama. |
| **Upotrebljivost** | Moderan, responzivan interfejs (Tailwind), jasni statusi i odbrojavanje, potvrde pre nepovratnih radnji, poruke o greškama uz polja forme, stanja učitavanja i praznih lista, pristupačnost (semantički HTML, kontrast, rad tastaturom). Jezik interfejsa: srpski (latinica). |
| **Održavanje i skalabilnost** | Modularna struktura: Route Handler-i (HTTP sloj) → `src/lib` (poslovna logika) → Drizzle (baza). TypeScript svuda, deljeni DTO tipovi u `src/shared`. drizzle-kit migracije za šemu. ESLint. Magistrala događaja za realno vreme može da se zameni Redis/PostgreSQL pub/sub-om za više instanci. |
| **Portabilnost** | Radi u svim modernim pregledačima (Chrome, Firefox, Edge, Safari) i na mobilnim uređajima (responzivno). Pokretanje na Windows, Linux i macOS (Node.js). Opciono Docker Compose za bazu i aplikaciju. |

## 6. Ključne odluke dizajna

### 6.1 Kako se istovremeno postižu „jedan glas po korisniku“ i anonimnost
Ova dva zahteva se naizgled isključuju: sistem mora da zna *ko je glasao* da bi sprečio drugi glas, ali ne sme da zna *kako je glasao*. Rešenje je da se evidencija razdvoji u dve tabele koje se upisuju u **istoj transakciji**:

- `Participation(pollId, userId, votedAt)`, sa jedinstvenim ključem `(pollId, userId)`, beleži *da je* korisnik glasao;
- `Ballot(id, pollId, voterId?)` i `Answer(...)` čuvaju *šta je* glasano. Kod anonimne ankete `voterId = NULL`.

Dodatne mere protiv posrednog povezivanja glasa i glasača:
- ID listića je **nasumičan UUID**, a ne redni broj, pa se ne može uporediti sa redosledom učešća;
- anonimni listić **nema vremensku oznaku** (`createdAt` se ne upisuje), pa se ne može povezati sa `Participation.votedAt`;
- odgovori na tekstualna pitanja se kod anonimnih anketa prikazuju **izmešanim redosledom**;
- revizioni log beleži samo „korisnik X je glasao u anketi Y“, nikad sadržaj.

### 6.2 Rezultati u realnom vremenu
Koriste se **Server-Sent Events (SSE)**: jednosmerni tok događaja od servera ka pregledaču preko običnog HTTP-a, koji Next.js Route Handler podržava kroz `ReadableStream`. Klijent otvara `GET /api/polls/:id/stream` preko ugrađenog `EventSource` API-ja. Kada se glas upiše, server objavi događaj na internoj magistrali događaja (`EventEmitter`). Svaka otvorena veza za tu anketu ponovo računa zbirne rezultate i šalje događaj `results`. Pri otvaranju veze server proverava korisnika iz kolačića i pravila vidljivosti rezultata, tako da niko ne dobija rezultate koje ne sme da vidi. SSE je izabran umesto WebSocket-a jer su rezultati jednosmerni (server → klijent), radi bez dodatnog servera i biblioteke, a pregledač se sam ponovo povezuje ako veza pukne.

### 6.3 Vremensko ograničenje
- Polja `startsAt` i `endsAt` (UTC u bazi, lokalno vreme u interfejsu).
- Planer na serveru (`setInterval` svakih 15 s, pokreće se iz `instrumentation.ts`) prebacuje `SCHEDULED → ACTIVE` i `ACTIVE → CLOSED` i šalje SSE događaj `status`.
- Status se pored toga uvek izračunava iz vremena (`effectiveStatus`), pa je prikaz tačan i između dva prolaza planera.
- Nezavisno od planera, endpoint za glasanje uvek proverava `startsAt ≤ sada < endsAt`, pa je server jedini izvor istine o roku.

## 7. Struktura baze podataka (Drizzle ORM / PostgreSQL)

### 7.1 Entiteti

| Model | Ključni atributi | Opis |
|---|---|---|
| **User** | id, email (jedinstven), passwordHash, firstName, lastName, role (`VOTER`/`ORGANIZER`/`ADMIN`), isBlocked, createdAt | Korisnik sistema |
| **Group** | id, name, description, ownerId → User | Grupa korisnika za pozivanje |
| **GroupMember** | groupId, userId (složeni PK) | Članstvo u grupi (N:N između User i Group) |
| **Poll** | id, title, description, type (`ELECTION`/`SURVEY`), status, accessMode (`PUBLIC`/`RESTRICTED`), isAnonymous, resultsVisibility (`LIVE`/`AFTER_VOTE`/`AFTER_CLOSE`), startsAt, endsAt, closedAt, ownerId → User, createdAt, updatedAt | Anketa ili glasanje |
| **Question** | id, pollId → Poll, type, text, description, isRequired, position, minChoices, maxChoices, scaleMin, scaleMax, scaleMinLabel, scaleMaxLabel, maxLength | Pitanje u anketi |
| **Option** | id, questionId → Question, text, position | Ponuđeni odgovor |
| **PollInvite** | id, pollId → Poll, userId → User?, groupId → Group? | Ko sme da glasa u ograničenoj anketi (pojedinac **ili** grupa) |
| **Participation** | id, pollId → Poll, userId → User, votedAt; **UNIQUE(pollId, userId)** | Evidencija *da je* korisnik glasao |
| **Ballot** | id (UUID), pollId → Poll, voterId → User? (NULL kod anonimnih), createdAt? | Glasački listić |
| **Answer** | id, ballotId → Ballot, questionId → Question, optionId → Option?, rank?, numericValue?, textValue? | Pojedinačan odgovor na pitanje |
| **AuditLog** | id, actorId → User?, action, entityType, entityId, metadata (JSON), createdAt | Revizioni log |

### 7.2 Veze
- User 1:N Poll (vlasnik), User 1:N Group (vlasnik), User N:N Group (preko GroupMember)
- Poll 1:N Question, Question 1:N Option
- Poll 1:N PollInvite; PollInvite N:1 User **ili** N:1 Group
- Poll 1:N Participation, User 1:N Participation
- Poll 1:N Ballot, Ballot 1:N Answer, Answer N:1 Question, Answer N:1 Option
- User 1:N AuditLog

### 7.3 Ograničenja integriteta
- `User.email` je jedinstven.
- `Participation (pollId, userId)` je jedinstveno: **jedan glas po korisniku**.
- `GroupMember (groupId, userId)` je složeni primarni ključ.
- `PollInvite`: tačno jedno od `userId` i `groupId` je popunjeno (provera u servisu i CHECK ograničenje u migraciji); `(pollId, userId)` i `(pollId, groupId)` su jedinstveni.
- Kaskadno brisanje: Poll → Question → Option, Poll → Ballot → Answer. Brisanje korisnika ne briše listiće; `voterId` postaje NULL.
- `endsAt > startsAt` (CHECK); `minChoices ≤ maxChoices`; `scaleMin < scaleMax`.
- Indeksi: `Poll(status, endsAt)` za planer, `Answer(questionId, optionId)` za agregaciju rezultata.

## 8. REST API

Osnovna putanja: `/api`. Odgovori su JSON; greške imaju oblik `{ "error": { "code", "message", "details?" } }`.
Oznake prava: **G** gost, **V** glasač, **O** organizator, **A** administrator, **vl.** vlasnik resursa.

### Autentifikacija
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| POST | `/auth/register` | G | Registracija |
| POST | `/auth/login` | G | Prijava, postavlja JWT kolačić |
| POST | `/auth/logout` | V+ | Odjava |
| GET | `/auth/me` | V+ | Trenutni korisnik |
| PATCH | `/users/me` | V+ | Izmena profila |
| PATCH | `/users/me/password` | V+ | Promena lozinke |

### Ankete
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| GET | `/polls` | G | Javne ankete (pretraga `q`, filteri `status`, `type`, stranicenje) |
| GET | `/polls/available` | V+ | Ankete u kojima korisnik sme da glasa, uz oznaku da li je glasao |
| GET | `/polls/mine` | O | Ankete koje je napravio organizator |
| GET | `/polls/:id` | G/V+ | Detalji ankete sa pitanjima (po pravima pristupa) |
| POST | `/polls` | O | Kreiranje ankete (nacrt, može sa pitanjima) |
| PUT | `/polls/:id` | O vl. | Izmena nacrta (podaci i pitanja) |
| DELETE | `/polls/:id` | O vl., A | Brisanje ili arhiviranje |
| POST | `/polls/:id/publish` | O vl. | Objava (`DRAFT` → `SCHEDULED`/`ACTIVE`) |
| POST | `/polls/:id/close` | O vl., A | Prevremeno zatvaranje |
| POST | `/polls/:id/duplicate` | O vl. | Kloniranje |

### Pristup (pozivi)
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| GET | `/polls/:id/invites` | O vl. | Lista pozvanih korisnika i grupa |
| POST | `/polls/:id/invites` | O vl. | Pozivanje korisnika (email) ili grupe |
| DELETE | `/polls/:id/invites/:inviteId` | O vl. | Uklanjanje poziva |

### Glasanje i rezultati
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| POST | `/polls/:id/votes` | V+ | Predaja glasa (svi odgovori odjednom) |
| GET | `/polls/:id/my-participation` | V+ | Da li je korisnik glasao |
| GET | `/polls/:id/results` | po pravilima | Zbirni rezultati |
| GET | `/polls/:id/results/export` | O vl., A | Izvoz u CSV |
| GET | `/polls/:id/participants` | O vl. | Ko je glasao (ne kako); kod poimeničnih anketa i odgovori |

### Grupe
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| GET | `/groups` | O, A | Moje grupe (admin vidi sve) |
| POST | `/groups` | O, A | Nova grupa |
| GET | `/groups/:id` | O vl., A | Detalji sa članovima |
| PUT | `/groups/:id` | O vl., A | Izmena |
| DELETE | `/groups/:id` | O vl., A | Brisanje |
| POST | `/groups/:id/members` | O vl., A | Dodavanje člana (email) |
| DELETE | `/groups/:id/members/:userId` | O vl., A | Uklanjanje člana |
| GET | `/users/search?q=` | O, A | Pretraga korisnika za pozive i grupe |

### Administracija
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| GET | `/admin/stats` | A | Statistika za kontrolnu tablu |
| GET | `/admin/users` | A | Lista korisnika (pretraga, filter uloge, stranicenje) |
| PATCH | `/admin/users/:id` | A | Promena uloge, blokiranje i deblokiranje |
| DELETE | `/admin/users/:id` | A | Brisanje korisnika |
| GET | `/admin/polls` | A | Sve ankete |
| GET | `/admin/audit-logs` | A | Revizioni log (filteri, stranicenje) |

### Realno vreme (Server-Sent Events)
| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| GET | `/polls/:id/stream` | po pravilima | Tok događaja (`text/event-stream`) |

| Događaj | Opis |
|---|---|
| `status` | Trenutni status ankete; šalje se pri povezivanju i pri svakoj promeni (otvaranje, zatvaranje) |
| `results` | Novi zbirni rezultati (samo ako korisnik sme da ih vidi) |
| komentar `: ping` | Na 20 s, da posrednici ne bi prekinuli neaktivnu vezu |

## 9. Struktura aplikacije (Next.js full-stack)

Frontend i backend su u jednom Next.js projektu (App Router), kao u skripti predmeta. Backend su **Route Handler-i** u `src/app/api/**/route.ts`, koji čine REST API. Frontend su stranice u `src/app/**/page.tsx` i React komponente.

```
e-glasanje/
├── src/
│   ├── app/
│   │   ├── api/                    # REST API (Route Handler-i)
│   │   │   ├── auth/               # register, login, logout, me
│   │   │   ├── users/              # me, me/password, search
│   │   │   ├── polls/              # CRUD, publish, close, duplicate, invites, votes, results, stream
│   │   │   ├── groups/             # CRUD grupa i članova
│   │   │   └── admin/              # stats, users, polls, audit-logs
│   │   ├── page.tsx                # početna
│   │   ├── ankete/                 # javna lista i stranica ankete (glasanje + rezultati)
│   │   ├── prijava/, registracija/, profil/, moja-glasanja/
│   │   ├── organizator/            # moje ankete, editor, upravljanje, grupe
│   │   ├── admin/                  # kontrolna tabla, korisnici, ankete, revizioni log
│   │   └── layout.tsx              # AuthProvider, ToastProvider, Navbar, Footer
│   ├── components/                 # ui.tsx (dizajn sistem), layout, polls, voting, results, editor, providers
│   ├── hooks/                      # usePollStream (SSE), useDebounce
│   ├── db/
│   │   ├── schema.ts               # Drizzle šema: tabele, enumi, ograničenja, relacije
│   │   ├── index.ts                # konekcija (pg Pool + drizzle)
│   │   ├── migrations/             # SQL migracije (drizzle-kit)
│   │   └── seed.ts                 # demo podaci sa fiksnim UUID-jevima
│   ├── lib/                        # serverska logika
│   │   ├── auth.ts                 # JWT potpis i provera, opcije kolačića
│   │   ├── session.ts              # trenutni korisnik, requireUser(uloge)
│   │   ├── http.ts                 # HttpError, route() omotač, centralna obrada grešaka
│   │   ├── validation.ts           # Zod šeme
│   │   ├── polls.ts                # status, prava pristupa, DTO
│   │   ├── votes.ts                # glasanje (transakcija, anonimnost)
│   │   ├── results.ts              # agregacija rezultata, CSV
│   │   ├── realtime.ts             # magistrala događaja za SSE
│   │   ├── scheduler.ts            # automatsko otvaranje i zatvaranje
│   │   ├── audit.ts, rate-limit.ts, groups.ts, users.ts
│   │   └── api-client.ts, format.ts  # klijentski fetch omotač i formatiranje
│   ├── shared/types.ts             # DTO tipovi zajednički za klijent i server
│   ├── proxy.ts                    # preusmeravanje neprijavljenih sa zaštićenih stranica
│   └── instrumentation.ts          # pokretanje planera pri startu servera
├── drizzle.config.ts, next.config.ts, .env.example, package.json
```

Podela odgovornosti: **route.ts** (HTTP: čitanje zahteva, provera prava, odgovor) → **lib/** (poslovna logika i upiti) → **db/** (šema i konekcija). Zod šeme se koriste i u formama na klijentu i na serveru.

## 10. Frontend

Stranice su klijentske komponente (`"use client"`) koje podatke dobijaju preko sopstvenog REST API-ja (`lib/api-client.ts`, omotač oko `fetch`). Stanje prijave drži `AuthProvider` (React Context), obaveštenja `ToastProvider`. Zaštićene stranice koriste `RequireRole` komponentu, a `proxy.ts` neprijavljene odmah preusmerava na prijavu. Grafikoni su urađeni bibliotekom Recharts, ikonice su Remix Icon, stil je Tailwind CSS v4.

### Glavni ekrani
| Ekran | Uloga | Sadržaj |
|---|---|---|
| Početna | svi | Hero sekcija, prednosti platforme, aktivne javne ankete |
| Istraži ankete | svi | Kartice anketa, pretraga, filteri, stranicenje |
| Detalji ankete | svi | Opis, status, odbrojavanje, pravila (anonimnost), dugme „Glasaj“ |
| Prijava / Registracija | gost | Forme sa validacijom |
| Moja glasanja | V+ | Ankete u kojima mogu da glasam, uz oznake „glasao/nisam glasao“ |
| Glasanje | V+ | Pitanje po pitanje ili sva na jednoj strani, provera obaveznih pitanja, potvrda pre slanja |
| Rezultati uživo | po pravilima | Grafikoni koji se osvežavaju uživo, izlaznost, indikator „uživo“ |
| Moje ankete | O | Tabela anketa, statusi, brze akcije |
| Editor ankete | O | Koraci: osnovno → pitanja → pristup i pravila → pregled i objava |
| Upravljanje anketom | O | Pozivi, učesnici, rezultati, izvoz CSV, zatvaranje |
| Grupe | O | CRUD grupa i članova |
| Admin: kontrolna tabla | A | Statistika i grafikoni aktivnosti |
| Admin: korisnici, ankete, grupe, log | A | Tabele sa pretragom i akcijama |

## 11. Bezbednosni mehanizmi (pregled)

1. **Autentifikacija:** JWT (HS256, rok 1 dan) u `httpOnly` kolačiću; Bearer zaglavlje za API klijente.
2. **Heširanje lozinki:** bcrypt, cost 12; pravila lozinke: najmanje 8 znakova, slovo i broj.
3. **Autorizacija:** `requireUser(req, uloge)` na svakom zaštićenom endpointu i provera vlasništva (`loadManagedPoll`, `loadManagedGroup`): organizator menja samo svoje. Korisnik se pri svakom zahtevu čita iz baze, pa promena uloge ili blokada važe odmah.
4. **Validacija:** Zod šeme za svaki zahtev, i na serveru i u formama klijenta.
5. **Integritet glasa:** transakcija, `UNIQUE(pollId, userId)`, provera roka i prava glasa na serveru.
6. **Anonimnost:** razdvojene tabele, UUID listića, bez vremenske oznake, revizioni log bez sadržaja glasa.
7. **Zaštita HTTP sloja:** API je na istom domenu (bez CORS-a), kolačić `SameSite=Lax`, rate limit po IP-u na registraciji, prijavi i glasanju.
8. **SQL injection:** Drizzle ORM koristi parametrizovane upite.
9. **XSS:** React escapuje izlaz; nema `dangerouslySetInnerHTML`.
10. **Tajne:** `.env` (nije u Git-u), `.env.example` u repozitorijumu.

## 12. Tehnologije

| Sloj | Tehnologija | Napomena |
|---|---|---|
| Veb okvir | Next.js 16 (App Router), React 19, TypeScript | Full-stack: stranice i REST API u jednom projektu, kao u skripti |
| Frontend | Tailwind CSS v4, Recharts, Remix Icon, Geist font | Dizajn, grafikoni, ikonice |
| Backend | Next.js Route Handlers, jsonwebtoken (JWT), bcrypt, Zod | REST API, autentifikacija, validacija |
| Realno vreme | Server-Sent Events (`ReadableStream` + `EventSource`) | Rezultati uživo bez dodatnog servera |
| Baza | PostgreSQL 17, Drizzle ORM, drizzle-kit migracije, `pg` | Kao u skripti predmeta |
| Alati | Git i GitHub, ESLint, tsx (seed), Postman | |

## 13. Usklađenost sa skriptom predmeta (NextJS skripta)

Iz skripte preuzimamo konvencije koje se rade na vežbama, da bi kod bio prepoznatljiv na odbrani:

- **UUID** kao primarni ključ svih tabela i `createdAt` na svakoj tabeli.
- **JWT u `httpOnly` kolačiću** (`auth`, `SameSite=Lax`, `secure` u produkciji), HS256, tajna i rok iz `.env` (`JWT_SECRET`, `JWT_EXPIRES`); rute `register`, `login`, `me`, `logout`.
- **bcrypt** za lozinke.
- **AuthProvider** (React Context) za stanje prijave na frontendu; Navbar prikazuje ime ili dugmad za prijavu i registraciju.
- **DTO tipovi** (`...Dto`) u zajedničkom folderu `shared/`, koje koriste i frontend i backend.
- **PostgreSQL u Docker kontejneru**, `.env` sa `DATABASE_URL`, skripte `db:migrate` i `db:seed`.
- **Inkrementalni seeder sa fiksnim UUID-jevima**, u transakciji.
- **Testiranje API-ja u Postmanu.**
- Kao nadogradnju iznad skripte radimo stavke koje skripta navodi u „Idejama za dalje“: Zod validaciju i dosledno rukovanje greškama, server-side pretragu, stranicenje i sortiranje, vlasništvo nad resursima (izmena i brisanje samo svojih), rate limiting, Docker Compose i CI.

Tim je izabrao isti stek kao skripta: Next.js full-stack veb okvir i Drizzle ORM sa PostgreSQL bazom.

## 14. Plan rada

1. Inicijalizacija Next.js projekta i repozitorijuma.
2. Drizzle šema, prva migracija, seed podaci.
3. Backend: auth → ankete → pitanja → pozivi i grupe → glasanje → rezultati → admin.
4. SSE tok rezultata i planer.
5. Frontend: layout i dizajn sistem → auth → javni deo → glasanje → rezultati uživo → editor ankete → admin panel.
6. Testiranje celog toka (Postman/curl + ručno u pregledaču).
7. Dokumentacija po šablonu (slike ekrana, dijagrami, tabela povezanosti zahteva).
