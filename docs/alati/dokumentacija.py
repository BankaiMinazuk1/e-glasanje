"""Generiše projektnu dokumentaciju (docs/Dokumentacija.docx) po fakultetskom šablonu.

Pokretanje (iz korena projekta):  python docs/alati/dokumentacija.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
EKR = os.path.join(ROOT, "docs", "slike", "ekrani")
DIJ = os.path.join(ROOT, "docs", "slike", "dijagrami")
OUT = os.path.join(ROOT, "docs", "Dokumentacija.docx")

d = Doc(TEMPLATE)


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete")


# =====================================================================
# 1. KORISNIČKI ZAHTEV
# =====================================================================
d.h1("Korisnički zahtev")
d.h2("Verbalni opis za izabranu temu")

d.h4("Uvod u problem i motivacija")
d.p(
    "Organizacije kao što su studentski parlamenti, udruženja, katedre i manje firme i dalje često glasaju dizanjem ruke, "
    "papirnim listićima ili preko opštih alata za upitnike. Takvi načini imaju zajedničke nedostatke:"
)
d.bullets(
    [
        "ista osoba može da glasa više puta ili umesto nekog drugog;",
        "tajnost glasa nije zagarantovana, jer organizator vidi ko je šta odgovorio;",
        "brojanje je sporo, a rezultati nisu poznati dok ih neko ručno ne sabere;",
        "glasanje nema jasno definisan početak i kraj, pa se glasovi primaju i posle roka.",
    ]
)
d.p(
    "**Glasaj** je veb aplikacija za elektronsko glasanje i ankete koja rešava ove probleme. Organizator pravi glasanje ili anketu "
    "sa različitim tipovima pitanja i određuje ko sme da učestvuje i u kom periodu. Sistem pri tome sam sprovodi pravila koja se "
    "u papirnom glasanju oslanjaju na poverenje."
)

d.h4("Ciljevi aplikacije")
d.numbered(
    [
        "**Jedan glas po korisniku**: pravilo se sprovodi u bazi podataka (jedinstveno ograničenje i transakcija), a ne samo u korisničkom interfejsu.",
        "**Tajnost glasa**: kod anonimnih glasanja ni organizator ni administrator ne mogu da povežu glas sa osobom.",
        "**Vremensko ograničenje**: glasanje se automatski otvara i zatvara u zadato vreme, a server odbija glas van tog perioda.",
        "**Rezultati u realnom vremenu**: grafikoni se osvežavaju čim neko glasa, bez ponovnog učitavanja stranice.",
        "**Kontrola pristupa**: organizator bira da li je anketa javna ili samo za pozvane pojedince i grupe.",
    ]
)

d.h4("Ciljna grupa korisnika")
d.bullets(
    [
        "**Studentske organizacije i parlamenti**: izbor predstavnika i usvajanje odluka.",
        "**Nastavnici i katedre**: ankete o kvalitetu nastave, izbor termina.",
        "**Udruženja i klubovi**: glasanje članova na skupštinama.",
        "**Manji timovi i firme**: interne ankete zadovoljstva i timske odluke.",
        "**Šira javnost (gosti)**: pregled javnih anketa i objavljenih rezultata.",
    ]
)

d.h4("Pregled funkcionalnosti")
d.bullets(
    [
        "registracija, prijava, izmena profila i lozinke;",
        "kreiranje anketa i glasanja kroz čarobnjak u četiri koraka, sa pet tipova pitanja: jedan izbor, više izbora, rangiranje, ocena na skali i slobodan tekst;",
        "javne ankete i ankete samo za pozvane korisnike i grupe korisnika;",
        "glasanje sa garancijom jednog glasa po korisniku i anonimnim listićima;",
        "rezultati uživo sa grafikonima, izlaznošću i izvozom u CSV;",
        "automatsko otvaranje i zatvaranje po zadatom vremenu, uz odbrojavanje;",
        "administratorski panel: statistika, upravljanje korisnicima i anketama, revizioni log.",
    ]
)

d.h2("Funkcionalni zahtevi")
d.p("Funkcionalni zahtevi su grupisani po celinama. Oznake (FZ1.1 …) se koriste u poglavlju 4.3, gde je prikazano gde je svaki zahtev realizovan.")
FZ = [
    ("FZ1 Nalozi i autentifikacija", [
        ("FZ1.1", "Registracija (ime, prezime, email, lozinka) sa validacijom; novi nalog dobija ulogu Glasač."),
        ("FZ1.2", "Prijava emailom i lozinkom; sistem izdaje JWT token u httpOnly kolačiću."),
        ("FZ1.3", "Odjava."),
        ("FZ1.4", "Pregled i izmena profila; promena lozinke uz potvrdu trenutne lozinke."),
        ("FZ1.5", "Blokiran korisnik ne može da se prijavi niti da koristi postojeću sesiju."),
    ]),
    ("FZ2 Kreiranje i upravljanje anketama", [
        ("FZ2.1", "Kreiranje ankete: naslov, opis, vrsta (glasanje ili anketa), početak i kraj, pravila (anonimnost, ko sme da glasa, kada se vide rezultati)."),
        ("FZ2.2", "Dodavanje, izmena, brisanje i promena redosleda pitanja i opcija."),
        ("FZ2.3", "Statusi ankete: nacrt → zakazana → u toku → završena, uz arhiviranje."),
        ("FZ2.4", "Objava ankete uz proveru ispravnosti (postoje pitanja, kraj je u budućnosti, ograničena anketa ima pozvane)."),
        ("FZ2.5", "Ručno prevremeno zatvaranje ankete."),
        ("FZ2.6", "Kopiranje ankete (nova anketa sa istim pitanjima, u nacrtu)."),
        ("FZ2.7", "Brisanje ankete; ankete koje već imaju glasove se arhiviraju umesto da se brišu."),
        ("FZ2.8", "Pretraga, filtriranje (status, vrsta), sortiranje i straničenje liste anketa na serveru."),
        ("FZ2.9", "Kada je anketa objavljena, pitanja se više ne mogu menjati."),
    ]),
    ("FZ3 Tipovi pitanja", [
        ("FZ3.1", "Jedan izbor, uz šablon „Za / Protiv / Uzdržan“ za formalna glasanja."),
        ("FZ3.2", "Više izbora, sa minimalnim i maksimalnim brojem izbora."),
        ("FZ3.3", "Rangiranje: korisnik ređa opcije po prioritetu, a rezultat se računa Borda bodovanjem."),
        ("FZ3.4", "Ocena na skali (npr. 1–5 ili 1–10), sa oznakama krajeva skale."),
        ("FZ3.5", "Slobodan tekst, uz ograničenje dužine."),
        ("FZ3.6", "Pitanje može biti obavezno ili neobavezno."),
    ]),
    ("FZ4 Kontrola pristupa i pravo glasa", [
        ("FZ4.1", "Javna anketa: vide je svi, glasa svaki prijavljeni korisnik."),
        ("FZ4.2", "Ograničena anketa: vide je i glasaju samo pozvani korisnici i članovi pozvanih grupa."),
        ("FZ4.3", "Organizator pravi grupe korisnika i poziva celu grupu odjednom."),
        ("FZ4.4", "Jedan glas po korisniku po anketi, zagarantovano jedinstvenim ograničenjem u bazi i transakcijom."),
        ("FZ4.5", "Glas je konačan i ne može se menjati."),
        ("FZ4.6", "Korisnik vidi u kojim anketama je glasao, a u kojima još nije."),
    ]),
    ("FZ5 Anonimnost", [
        ("FZ5.1", "Organizator bira da li je anketa anonimna ili poimenična; posle objave izbor se ne može promeniti."),
        ("FZ5.2", "Kod anonimne ankete sistem čuva da je korisnik glasao, ali ne i kako; listić nema vezu sa korisnikom."),
        ("FZ5.3", "Kod poimenične ankete organizator vidi spisak učesnika sa vremenom glasanja."),
        ("FZ5.4", "Učesnik pre glasanja jasno vidi da li je anketa anonimna."),
    ]),
    ("FZ6 Vremensko ograničenje", [
        ("FZ6.1", "Anketa ima početak i kraj; sistem je automatski otvara i zatvara."),
        ("FZ6.2", "Server odbija glasove pre početka i posle kraja, bez obzira na stanje u interfejsu."),
        ("FZ6.3", "Učesnik vidi odbrojavanje do početka ili do kraja glasanja."),
    ]),
    ("FZ7 Rezultati i vizuelizacija u realnom vremenu", [
        ("FZ7.1", "Zbirni rezultati po pitanju: grafikoni za izbor, raspodela i prosek za ocene, Borda bodovi za rangiranje, lista odgovora za tekst."),
        ("FZ7.2", "Rezultati se osvežavaju u realnom vremenu (Server-Sent Events) čim neko glasa."),
        ("FZ7.3", "Prikaz izlaznosti: broj glasova i, kod ograničene ankete, procenat od broja pozvanih."),
        ("FZ7.4", "Organizator bira kada se vide rezultati: uvek uživo, posle glasanja ili posle zatvaranja."),
        ("FZ7.5", "Izvoz rezultata u CSV (organizator i administrator)."),
    ]),
    ("FZ8 Administratorski panel", [
        ("FZ8.1", "Kontrolna tabla: broj korisnika, anketa po statusu i glasova; aktivnost po danima."),
        ("FZ8.2", "Upravljanje korisnicima: pretraga, promena uloge, blokiranje i deblokiranje, brisanje."),
        ("FZ8.3", "Moderacija anketa: pregled svih anketa, prinudno zatvaranje i brisanje."),
        ("FZ8.4", "Pregled i uređivanje svih grupa."),
        ("FZ8.5", "Revizioni log (ko je, kada i šta uradio); log nikada ne beleži sadržaj glasa."),
    ]),
    ("FZ9 Javni deo", [
        ("FZ9.1", "Početna strana sa predstavljanjem platforme i aktivnim javnim anketama."),
        ("FZ9.2", "Lista javnih anketa sa pretragom i filterima."),
        ("FZ9.3", "Javna stranica rezultata, ako pravila ankete to dozvoljavaju."),
    ]),
]
for group, reqs in FZ:
    d.h4(group)
    d.table(["Oznaka", "Zahtev"], [list(r) for r in reqs], [13, 87])

d.h2("Nefunkcionalni zahtevi")
d.table(
    ["Kategorija", "Zahtev i način ispunjenja"],
    [
        ["Performanse", "API odgovara za manje od 300 ms pri uobičajenom opterećenju. Novi rezultati stižu do svih posmatrača za manje od jedne sekunde od glasa. Rezultati se računaju agregatnim upitima u bazi (GROUP BY), a ne učitavanjem svih glasova u memoriju. Sve liste su straničene na serveru, a baza koristi indekse za česte upite (status i vreme ankete, odgovori po pitanju i opciji)."],
        ["Bezbednost", "Lozinke su heširane bcrypt algoritmom (cost 12). JWT (HS256) sa rokom važenja čuva se u httpOnly kolačiću sa SameSite=Lax, pa mu JavaScript ne može pristupiti (zaštita od XSS krađe) i ne šalje se uz zahteve sa drugih sajtova (zaštita od CSRF). Autorizacija po ulogama i po vlasništvu proverava se na svakom endpointu, a korisnik se pri svakom zahtevu čita iz baze, pa blokada i promena uloge važe odmah. Svi ulazi se validiraju Zod šemama. Rate limit na registraciji, prijavi, promeni lozinke i glasanju. ORM koristi parametrizovane upite (zaštita od SQL injection). Tajne su u .env datoteci koja nije u repozitorijumu."],
        ["Pouzdanost i dostupnost", "Glas se upisuje u jednoj transakciji (evidencija učešća, listić i odgovori zajedno). Jedinstveno ograničenje (anketa, korisnik) sprečava dvostruki glas i kod istovremenih zahteva. Rok se proverava na serveru i unutar transakcije. Status ankete se uvek računa iz vremena, pa je tačan i ako planer kasni ili je server bio ugašen. Centralizovana obrada grešaka vraća jasne poruke u istom JSON formatu."],
        ["Upotrebljivost", "Moderan i responzivan interfejs, jasni statusi i odbrojavanje, potvrda pre nepovratnih radnji (glasanje, brisanje, zatvaranje), poruke o greškama uz polja forme, stanja učitavanja i prazne liste, kontrastne boje i semantički HTML. Jezik interfejsa je srpski (latinica), a datumi su u lokalnom formatu (sr-Latn-RS)."],
        ["Održavanje i skalabilnost", "TypeScript na klijentu i serveru sa zajedničkim DTO tipovima. Jasna podela: Route Handler-i (HTTP sloj) → src/lib (poslovna logika) → Drizzle (baza). Šema baze se menja isključivo kroz migracije. ESLint i CI provera (GitHub Actions) na svakom push-u. Magistrala događaja za realno vreme može da se zameni Redis ili PostgreSQL pub/sub mehanizmom za rad na više instanci."],
        ["Portabilnost", "Radi u svim modernim pregledačima (Chrome, Firefox, Edge, Safari) i na mobilnim uređajima zahvaljujući responzivnom dizajnu. Server se pokreće na Windows, Linux i macOS sistemima (Node.js), a baza može da radi lokalno ili u Docker kontejneru."],
    ],
    [22, 78],
    caption="Nefunkcionalni zahtevi",
)

d.h2("Uloge nad sistemom i permisije")
d.p("Sistem ima četiri uloge: tri osnovne (glasač, organizator, administrator) i gosta, odnosno neprijavljenog posetioca. Svaka viša uloga nasleđuje prava niže.")
d.table(
    ["Uloga", "Dozvoljene funkcije", "Ograničenja", "Prava pristupa podacima"],
    [
        ["Gost\n(neprijavljen)", "Početna strana, lista javnih anketa, detalji javne ankete, javni rezultati (ako ih organizator dozvoli), registracija, prijava.", "Ne može da glasa ni da kreira ankete. Ankete samo za pozvane su mu nevidljive.", "Samo javne ankete i njihovi zbirni rezultati."],
        ["Glasač\n(VOTER)", "Sve što i gost, plus glasanje (jednom po anketi), stranica „Moja glasanja“, rezultati po pravilima ankete, izmena profila i lozinke.", "Ne kreira ankete. Ne vidi tuđe pojedinačne glasove. Glas ne može da promeni.", "Svoj profil, ankete kojima ima pristup, zbirni rezultati."],
        ["Organizator\n(ORGANIZER)", "Sve što i glasač, plus kreiranje, izmena nacrta, objava, zatvaranje, kopiranje i brisanje svojih anketa; pozivi pojedinaca i grupa; upravljanje grupama; pregled učesnika; izvoz rezultata u CSV.", "Ne menja tuđe ankete. Ne menja pitanja posle objave. Kod anonimnih anketa ne vidi ko je kako glasao.", "Svoje ankete, njihovi učesnici (ko je glasao, ne i kako) i rezultati; svoje grupe."],
        ["Administrator\n(ADMIN)", "Sve što i organizator, nad svim anketama i grupama; kontrolna tabla sa statistikom; promena uloga, blokiranje i brisanje korisnika; pregled revizionog loga.", "Ni administrator ne vidi vezu glasača i glasa kod anonimnih anketa. Ne može da menja ni briše sopstveni nalog iz panela.", "Svi korisnici, sve ankete i grupe, zbirni rezultati, revizioni log."],
    ],
    [16, 34, 26, 24],
    caption="Uloge, dozvoljene funkcije, ograničenja i prava pristupa",
    font_sz=19,
)

# =====================================================================
# 2. OPIS SISTEMA
# =====================================================================
d.h1("Opis sistema")
d.h2("Opis slučajeva korišćenja (Use Case opis)")
d.p("Na sledećim dijagramima prikazani su slučajevi korišćenja za svaki tip korisnika. Organizator nasleđuje sve slučajeve korišćenja glasača, a administrator sve slučajeve organizatora (generalizacija aktera).")
d.image(os.path.join(DIJ, "uc-gost.png"), "Dijagram slučajeva korišćenja: Gost", width_in=5.2)
d.image(os.path.join(DIJ, "uc-glasac.png"), "Dijagram slučajeva korišćenja: Glasač", width_in=6.3)
d.image(os.path.join(DIJ, "uc-organizator.png"), "Dijagram slučajeva korišćenja: Organizator", width_in=6.3)
d.image(os.path.join(DIJ, "uc-admin.png"), "Dijagram slučajeva korišćenja: Administrator", width_in=5.2)

d.p("U nastavku su detaljno opisani ključni slučajevi korišćenja.", keep_next=True)


def uc(code, name, actors, desc, pre, main, alt, post):
    d.h3(f"{code}: {name}")
    d.kv_table(
        [
            ["Ime slučaja", name],
            ["Akteri", actors],
            ["Kratak opis", desc],
            ["Preduslovi", pre],
            ["Glavni tok", "\n".join(f"{i}. {s}" for i, s in enumerate(main, 1))],
            ["Alternativni tokovi", "\n".join(alt)],
            ["Postuslovi", post],
        ]
    )


uc("SK1", "Registracija", "Gost",
   "Posetilac pravi nalog da bi mogao da glasa.",
   "Korisnik nije prijavljen.",
   ["Gost otvara stranicu „Registracija“.", "Unosi ime, prezime, email i lozinku.", "Forma proverava podatke (Zod šema) pre slanja.", "Sistem proverava da email nije zauzet, hešira lozinku i pravi nalog sa ulogom Glasač.", "Sistem postavlja kolačić sa JWT tokenom i prikazuje početnu stranu prijavljenom korisniku."],
   ["3a. Podaci nisu ispravni (npr. lozinka bez broja): prikazuje se poruka uz polje.", "4a. Email je zauzet: sistem vraća 409 i poruku „Nalog sa ovom email adresom već postoji“.", "4b. Previše pokušaja sa iste IP adrese: sistem vraća 429."],
   "Nalog je kreiran, korisnik je prijavljen, a u revizionom logu je zapis USER_REGISTERED.")

uc("SK2", "Prijava", "Gost (svi registrovani korisnici)",
   "Korisnik se prijavljuje emailom i lozinkom.",
   "Korisnik ima nalog i nije prijavljen.",
   ["Korisnik otvara stranicu „Prijava“ (ili biva preusmeren sa zaštićene stranice).", "Unosi email i lozinku.", "Sistem pronalazi korisnika i poredi lozinku sa bcrypt hešom.", "Sistem izdaje JWT token u httpOnly kolačiću.", "Korisnik se vraća na stranicu sa koje je došao (parametar next) ili na početnu."],
   ["3a. Pogrešan email ili lozinka: poruka „Pogrešan email ili lozinka“, bez otkrivanja koji podatak je pogrešan.", "3b. Nalog je blokiran: sistem vraća 403.", "3c. Više od 10 pokušaja u minuti: sistem vraća 429."],
   "Korisnik je prijavljen; zapis USER_LOGIN u revizionom logu.")

uc("SK3", "Glasanje", "Glasač",
   "Korisnik predaje odgovore na sva pitanja ankete. Sistem garantuje jedan glas po korisniku i, kod anonimne ankete, tajnost glasa.",
   "Korisnik je prijavljen; anketa je u toku; korisnik ima pravo glasa (javna anketa ili je pozvan); korisnik još nije glasao.",
   ["Korisnik otvara stranicu ankete i vidi pravila (anonimnost, rok, vidljivost rezultata).", "Popunjava odgovore za svaki tip pitanja.", "Klikom na „Predaj glas“ otvara se dijalog za potvrdu.", "Sistem proverava pravo glasa, rok i svaki odgovor prema tipu pitanja.", "U jednoj transakciji upisuje evidenciju učešća, listić (bez glasača kod anonimne ankete) i odgovore.", "Sistem šalje nove rezultate svim posmatračima i prikazuje potvrdu.", "Ako pravila dozvoljavaju, korisniku se prikazuju rezultati."],
   ["4a. Odgovor nije ispravan (npr. premalo izbora): greške se prikazuju uz konkretna pitanja i ništa se ne upisuje.", "4b. Rok je istekao: sistem vraća 403 „Glasanje je završeno“.", "5a. Korisnik je već glasao (npr. dva istovremena zahteva): jedinstveno ograničenje odbija drugi upis, transakcija se poništava i vraća se 409."],
   "Glas je zabeležen tačno jednom; korisnik je označen kao „glasao“; rezultati su ažurirani uživo.")

uc("SK4", "Praćenje rezultata uživo", "Gost, Glasač, Organizator",
   "Korisnik prati rezultate koji se osvežavaju bez ponovnog učitavanja stranice.",
   "Korisnik sme da vidi anketu, a pravila vidljivosti mu dozvoljavaju rezultate (uživo, posle glasanja ili posle zatvaranja).",
   ["Korisnik otvara karticu „Rezultati“.", "Pregledač otvara SSE vezu ka serveru.", "Server proverava prava i šalje trenutni status i rezultate.", "Svaki novi glas izaziva slanje novih rezultata svim otvorenim vezama.", "Grafikoni se ponovo iscrtavaju sa novim vrednostima."],
   ["3a. Korisnik nema pravo na rezultate: prikazuje se poruka kada će rezultati biti dostupni.", "4a. Veza se prekine: pregledač se automatski ponovo povezuje.", "4b. Anketa se zatvori: server šalje događaj „status“ i stranica prikazuje konačne rezultate."],
   "Korisnik vidi aktuelne zbirne rezultate.")

uc("SK5", "Kreiranje ankete", "Organizator",
   "Organizator kroz čarobnjak u četiri koraka pravi anketu ili glasanje.",
   "Korisnik je prijavljen kao organizator ili administrator.",
   ["Organizator bira „Nova anketa“.", "Korak 1: unosi naslov, opis i vrstu (anketa ili glasanje).", "Korak 2: dodaje pitanja, bira tip, unosi opcije, menja redosled; može da iskoristi šablon „Za / Protiv / Uzdržan“.", "Korak 3: bira početak i kraj, pristup (javna ili samo pozvani), anonimnost i vidljivost rezultata.", "Korak 4: pregleda anketu i čuva je.", "Sistem validira podatke i u transakciji upisuje anketu, pitanja i opcije sa statusom „nacrt“."],
   ["6a. Podaci nisu ispravni (npr. kraj pre početka, pitanje sa manje od dve opcije): prikazuju se poruke i anketa se ne čuva."],
   "Anketa postoji kao nacrt i može se menjati, objaviti ili obrisati.")

uc("SK6", "Objava ankete", "Organizator",
   "Organizator objavljuje nacrt, posle čega anketa postaje zakazana ili odmah počinje.",
   "Anketa je u statusu nacrt i pripada organizatoru (ili je korisnik administrator).",
   ["Organizator na stranici za upravljanje bira „Objavi“.", "Sistem proverava da anketa ima pitanja, da kraj nije u prošlosti i da ograničena anketa ima bar jednog pozvanog.", "Sistem postavlja status „u toku“ (ako je početak prošao) ili „zakazana“.", "Sistem beleži događaj u revizioni log i obaveštava posmatrače."],
   ["2a. Provera nije prošla: poruka objašnjava šta treba ispraviti."],
   "Anketa je objavljena i njena pitanja se više ne mogu menjati.")

uc("SK7", "Upravljanje pozivima", "Organizator",
   "Organizator određuje ko sme da glasa u ograničenoj anketi.",
   "Anketa je ograničena i pripada organizatoru.",
   ["Organizator otvara karticu „Pristup i pozivi“.", "Pretražuje korisnike po imenu ili emailu, ili bira grupu.", "Sistem dodaje poziv; članovi grupe dobijaju pravo glasa.", "Lista pozvanih i izlaznost se ažuriraju."],
   ["3a. Korisnik ili grupa su već pozvani: sistem vraća 409.", "3b. Glasanje je počelo: pozivi se mogu samo dodavati, ne i uklanjati."],
   "Pozvani korisnici vide anketu i mogu da glasaju.")

uc("SK8", "Automatsko otvaranje i zatvaranje", "Planer (sistem)",
   "Planer na serveru usklađuje status anketa sa vremenom.",
   "Server je pokrenut.",
   ["Planer se pokreće na svakih 15 sekundi.", "Zakazane ankete kojima je nastupio početak prebacuje u status „u toku“.", "Ankete kojima je istekao kraj prebacuje u status „završena“ i beleži stvarno vreme zatvaranja.", "Za svaku promenu šalje događaj otvorenim SSE vezama i upisuje zapis u revizioni log."],
   ["Server nije radio u trenutku isteka: status se i dalje tačno prikazuje jer se računa iz vremena, a planer ga upisuje pri sledećem prolazu."],
   "Status ankete u bazi odgovara vremenu; korisnici odmah vide promenu.")

uc("SK9", "Upravljanje korisnicima", "Administrator",
   "Administrator menja uloge, blokira, deblokira i briše korisnike.",
   "Korisnik je prijavljen kao administrator.",
   ["Administrator otvara „Korisnici“ u administratorskom panelu.", "Pretražuje korisnike i filtrira po ulozi.", "Menja ulogu iz padajuće liste ili bira „Blokiraj“ ili „Obriši“.", "Sistem čuva promenu i beleži je u revizioni log."],
   ["3a. Administrator pokušava da izmeni sopstveni nalog: sistem to odbija.", "3b. Brisanje traži potvrdu u dijalogu."],
   "Promena važi odmah, jer se korisnik pri svakom zahtevu čita iz baze; blokiran korisnik gubi pristup.")

uc("SK10", "Pregled revizionog loga", "Administrator",
   "Administrator pregleda ko je, kada i šta uradio u sistemu.",
   "Korisnik je prijavljen kao administrator.",
   ["Administrator otvara „Revizioni log“.", "Filtrira zapise po vrsti radnje i lista strane.", "Za svaki zapis vidi vreme, korisnika, radnju i entitet."],
   ["Nema zapisa za izabrani filter: prikazuje se prazna lista."],
   "Nema promene stanja. Log ne sadrži sadržaj glasova.")

d.h2("Arhitektura aplikacije")
d.p(
    "Aplikacija je full-stack Next.js aplikacija: frontend i backend su u istom projektu, a backend čine Route Handler-i koji izlažu "
    "sopstveni REST API. Podaci se čuvaju u PostgreSQL bazi kojoj se pristupa preko Drizzle ORM-a. Na slici je prikazan dijagram komponenti."
)
d.image(os.path.join(DIJ, "arhitektura.png"), "Dijagram komponenti (arhitektura sistema)")
d.h4("Glavne komponente")
d.bullets(
    [
        "**Klijent (pregledač)**: React stranice i komponente (App Router), stilizovane Tailwind CSS-om. Stanje prijave čuva `AuthProvider` (React Context). Svi pozivi API-ja idu kroz `api-client.ts`, a rezultate uživo prima hook `usePollStream` preko `EventSource` API-ja.",
        "**HTTP sloj servera**: Route Handler-i u `src/app/api/**/route.ts` (REST API sa JSON odgovorima), ruta `/api/polls/:id/stream` za Server-Sent Events i `proxy.ts`, koji neprijavljene korisnike preusmerava sa zaštićenih stranica na prijavu.",
        "**Poslovna logika (`src/lib`)**: autentifikacija i sesija, Zod šeme, pravila pristupa anketama, glasanje, računanje rezultata, magistrala događaja, planer, revizioni log i rate limit.",
        "**Pristup bazi**: Drizzle ORM sa `pg` pool-om konekcija; šema u `src/db/schema.ts`, migracije u `src/db/migrations`.",
        "**Baza podataka**: PostgreSQL sa 11 tabela, ograničenjima integriteta i indeksima.",
    ]
)
d.h4("Komunikacija i tok podataka")
d.bullets(
    [
        "**REST API (HTTP + JSON)**: klijent šalje zahteve, a JWT token putuje automatski u httpOnly kolačiću. Svaka ruta proverava korisnika (`requireUser`), validira ulaz (Zod), poziva poslovnu logiku i vraća JSON. Greške imaju jedinstven oblik `{ error: { code, message, details } }`.",
        "**Server-Sent Events**: za rezultate uživo klijent drži otvorenu HTTP vezu tipa `text/event-stream`. Kada se glas upiše, `castVote` objavi događaj na magistrali, a svaka veza koja prati tu anketu ponovo izračuna rezultate i pošalje ih (ako korisnik sme da ih vidi).",
        "**Planer**: pokreće se iz `instrumentation.ts` pri startu servera i na svakih 15 sekundi menja statuse anketa u bazi, pa preko iste magistrale obaveštava pregledače.",
        "**SQL**: Drizzle generiše parametrizovane upite; složenije operacije (glasanje, kreiranje ankete) izvršavaju se u transakcijama.",
    ]
)
d.h4("Integracija sa eksternim sistemima")
d.p(
    "Aplikacija ne zavisi od eksternih servisa: autentifikacija, realno vreme i planer rade unutar Next.js servera. REST API je otvoren i za "
    "druge klijente: osim kolačića, prihvata i zaglavlje `Authorization: Bearer <token>`, pa se može koristiti iz Postman-a ili mobilne aplikacije. "
    "Rezultati se mogu izvesti u CSV format za dalju obradu u Excel-u ili drugim alatima."
)

d.h2("Opis procesa slučajeva korišćenja (Dijagrami sekvenci)")
d.p("Za ključne funkcionalnosti prikazani su dijagrami sekvenci koji pokazuju razmenu poruka između korisnika, klijentskih komponenti, API ruta, poslovne logike i baze.")
d.h4("Prijava korisnika")
d.p("Lozinka se nikada ne čuva ni ne vraća; poredi se sa bcrypt hešom. Token se šalje u httpOnly kolačiću, pa mu klijentski JavaScript ne može pristupiti.")
d.image(os.path.join(DIJ, "seq-prijava.png"), "Dijagram sekvenci: prijava", width_in=5.6)
d.h4("Glasanje")
d.p("Najvažniji proces u sistemu. Sve provere se rade na serveru, a upis je u jednoj transakciji. Jedinstveno ograničenje UNIQUE(poll_id, user_id) je poslednja linija odbrane od dvostrukog glasa, čak i kad dva zahteva stignu u istom trenutku.")
d.image(os.path.join(DIJ, "seq-glasanje.png"), "Dijagram sekvenci: glasanje")
d.h4("Rezultati u realnom vremenu")
d.image(os.path.join(DIJ, "seq-rezultati.png"), "Dijagram sekvenci: rezultati uživo preko Server-Sent Events")
d.h4("Kreiranje i objava ankete")
d.image(os.path.join(DIJ, "seq-kreiranje.png"), "Dijagram sekvenci: kreiranje i objava ankete")
d.h4("Automatsko otvaranje i zatvaranje")
d.image(os.path.join(DIJ, "seq-planer.png"), "Dijagram sekvenci: planer")

d.h2("Model podataka – PMOV ili Dijagram klasa")
d.p("Model podataka je relacioni i definisan je u Drizzle šemi (`src/db/schema.ts`), iz koje se generišu SQL migracije. Model ima 11 entiteta. Prvi dijagram prikazuje sve entitete i veze (kardinalnosti u notaciji „vranine noge“), a sledeća dva prikazuju atribute po celinama: korisnici, grupe i ankete, odnosno pitanja i glasanje.")
d.image(os.path.join(DIJ, "er-pregled.png"), "Model podataka: entiteti i veze (pregled)")
d.image(os.path.join(DIJ, "er-korisnici.png"), "Model podataka: korisnici, grupe, ankete, pozivi i revizioni log", max_h_in=8.0)
d.image(os.path.join(DIJ, "er-glasanje.png"), "Model podataka: pitanja, opcije, učešće, listići i odgovori", max_h_in=8.0)
d.h4("Entiteti i atributi")
d.table(
    ["Entitet (tabela)", "Ključni atributi", "Opis"],
    [
        ["users", "id, first_name, last_name, email (jedinstven), pass_hash, role, is_blocked, created_at", "Korisnik sistema; uloga VOTER, ORGANIZER ili ADMIN."],
        ["groups", "id, name, description, owner_id → users", "Grupa korisnika koju organizator koristi za pozive."],
        ["group_members", "group_id → groups, user_id → users (složeni PK)", "Članstvo: veza N:N između korisnika i grupa."],
        ["polls", "id, title, description, type, status, access_mode, is_anonymous, results_visibility, starts_at, ends_at, published_at, closed_at, owner_id → users", "Anketa ili glasanje sa pravilima i vremenom trajanja."],
        ["questions", "id, poll_id → polls, type, text, is_required, position, min/max_choices, scale_min/max, scale labels, max_length", "Pitanje; dodatni atributi zavise od tipa pitanja."],
        ["options", "id, question_id → questions, text, position", "Ponuđeni odgovor kod pitanja sa izborom ili rangiranjem."],
        ["poll_invites", "id, poll_id → polls, user_id → users ili group_id → groups", "Ko sme da glasa u ograničenoj anketi: pojedinac ili grupa."],
        ["participations", "id, poll_id → polls, user_id → users, voted_at", "Evidencija da je korisnik glasao (ne i kako)."],
        ["ballots", "id (nasumičan UUID), poll_id → polls, voter_id → users (NULL kod anonimnih), created_at (NULL kod anonimnih)", "Glasački listić: šta je glasano."],
        ["answers", "id, ballot_id → ballots, question_id → questions, option_id → options, rank, numeric_value, text_value", "Odgovor na jedno pitanje; popunjeno polje zavisi od tipa pitanja."],
        ["audit_logs", "id, actor_id → users, action, entity_type, entity_id, metadata (JSON), created_at", "Revizioni log; nikad ne sadrži sadržaj glasa."],
    ],
    [18, 46, 36],
    caption="Entiteti modela podataka",
    font_sz=18,
)
d.h4("Veze između entiteta")
d.bullets(
    [
        "users 1:N polls (vlasnik ankete), users 1:N groups (vlasnik grupe), users N:N groups (preko group_members);",
        "polls 1:N questions, questions 1:N options;",
        "polls 1:N poll_invites; poll_invites N:1 users ili N:1 groups;",
        "polls 1:N participations, users 1:N participations;",
        "polls 1:N ballots, users 1:N ballots (samo kod poimeničnih anketa), ballots 1:N answers;",
        "questions 1:N answers, options 1:N answers;",
        "users 1:N audit_logs.",
    ]
)
d.h4("Ograničenja i pravila integriteta")
d.bullets(
    [
        "Primarni ključevi su UUID vrednosti generisane u bazi (`gen_random_uuid()`); group_members ima složeni primarni ključ (group_id, user_id).",
        "`users.email` je jedinstven.",
        "**UNIQUE(poll_id, user_id) na participations**: jedan glas po korisniku po anketi.",
        "poll_invites: CHECK da je popunjeno tačno jedno od user_id i group_id; jedinstveni parovi (poll_id, user_id) i (poll_id, group_id).",
        "polls: CHECK `ends_at > starts_at`; questions: CHECK `min_choices ≤ max_choices` i `scale_min < scale_max`.",
        "Strani ključevi sa kaskadnim brisanjem: anketa → pitanja → opcije, anketa → listići → odgovori, anketa → pozivi i učešća. Brisanje korisnika postavlja voter_id i actor_id na NULL (glasovi i log ostaju).",
        "Enumeracije u bazi (PostgreSQL ENUM) za ulogu, vrstu, status, pristup, vidljivost rezultata i tip pitanja.",
        "Indeksi: polls(status, ends_at), polls(owner_id), answers(question_id, option_id), ballots(poll_id), audit_logs(created_at).",
    ]
)

# =====================================================================
# 3. TEHNOLOGIJE
# =====================================================================
d.h1("Predlog tehnologija koje će biti korišćene")
d.p(
    "Izabran je isti stek kao u skripti predmeta: Next.js full-stack veb okvir sa Drizzle ORM-om i PostgreSQL bazom. Prednost je jedan "
    "projekat i jedan jezik (TypeScript) za klijent i server, zajednički tipovi i šeme za validaciju, i REST API koji se piše u istom projektu kao i interfejs."
)
d.h2("Frontend")
d.bullets(
    [
        "**React 19 i Next.js 16 (App Router)**: komponentni pristup, rutiranje po folderima (`src/app/ankete/[id]/page.tsx` → `/ankete/:id`), klijentske komponente sa hook-ovima (`useState`, `useEffect`, `useCallback`, `useParams`).",
        "**Tailwind CSS v4**: stilizacija utility klasama i sopstvena paleta boja definisana u `@theme`, responzivni raspored (sm/md/lg prekidne tačke).",
        "**Recharts**: grafikoni rezultata (pita, stubičasti, površinski).",
        "**Remix Icon** ikonice i **Geist** font.",
        "**React Context**: `AuthProvider` (prijavljeni korisnik) i `ToastProvider` (obaveštenja).",
    ]
)
d.h2("Backend")
d.bullets(
    [
        "**Next.js Route Handlers**: REST API u istom projektu (GET, POST, PUT, PATCH, DELETE u `route.ts` datotekama).",
        "**jsonwebtoken**: izdavanje i provera JWT tokena (HS256).",
        "**bcrypt**: heširanje lozinki.",
        "**Zod**: validacija svih ulaza; iste šeme se koriste i u formama na klijentu.",
        "**Server-Sent Events**: `ReadableStream` na serveru, `EventSource` u pregledaču; bez dodatnih biblioteka.",
        "**Node.js EventEmitter i setInterval**: magistrala događaja i planer.",
    ]
)
d.h2("Baza podataka")
d.bullets(
    [
        "**PostgreSQL 17**: relaciona baza sa transakcijama, ograničenjima (UNIQUE, CHECK, FOREIGN KEY) i ENUM tipovima, što je neophodno za pouzdano sprovođenje pravila glasanja.",
        "**Drizzle ORM**: tipizovana šema u TypeScript-u, parametrizovani upiti, relacioni upiti (`with`) i transakcije.",
        "**drizzle-kit**: generisanje i primena migracija (`npm run db:generate`, `npm run db:migrate`).",
    ]
)
d.h2("Integracije")
d.bullets(
    [
        "**API komunikacija**: sopstveni REST API (JSON) i Server-Sent Events za rezultate uživo; API prima JWT iz kolačića ili iz `Authorization: Bearer` zaglavlja, pa ga mogu koristiti i drugi klijenti (Postman, mobilna aplikacija).",
        "**IoT protokoli**: nisu potrebni za ovu temu.",
        "**Eksterni servisi**: aplikacija ne zavisi od eksternih servisa; rezultati se izvoze u CSV za dalju obradu.",
    ]
)
d.h2("DevOps")
d.bullets(
    [
        "**Docker**: `docker-compose.yml` podiže PostgreSQL 17 u kontejneru, pa nije potrebna lokalna instalacija baze.",
        "**GitHub Actions**: CI na svaki push i pull request pokreće lint, proveru tipova, migracije i seed nad PostgreSQL servisom, i produkcijski build.",
        "**Git i GitHub**: verzionisanje koda; doprinos svih članova tima evidentiran je kroz komitove.",
        "**Cloud deployment**: aplikacija se može postaviti na platformu koja podržava Node.js (npr. Azure App Service ili DigitalOcean) uz upravljanu PostgreSQL bazu. Pošto realno vreme koristi dugotrajne HTTP veze i planer u procesu, potreban je trajni Node.js server, a ne isključivo serverless okruženje.",
    ]
)

# =====================================================================
# 4. IMPLEMENTACIJA I UI
# =====================================================================
d.h1("Prikaz implementacije i korisničkog interfejsa")
d.h2("Prikaz delova koda sa objašnjenjima")

d.h4("Model / ORM definicije: evidencija učešća i listić")
d.p("Ključ rešenja za „jedan glas po korisniku“ i anonimnost je razdvajanje dve tabele. `participations` beleži da je korisnik glasao i ima jedinstveno ograničenje, a `ballots` sadrži šta je glasano, bez glasača i bez vremena kod anonimnih anketa.")
d.code('''export const participations = pgTable(
  "participations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pollId: uuid("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    votedAt: timestamp("voted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("participations_poll_user_uq").on(t.pollId, t.userId)],
);

export const ballots = pgTable("ballots", {
  id: uuid("id").primaryKey().defaultRandom(),          // nasumičan UUID, ne redni broj
  pollId: uuid("poll_id").notNull().references(() => polls.id, { onDelete: "cascade" }),
  // voter_id i created_at su NULL kod anonimnih anketa
  voterId: uuid("voter_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }),
});''', "src/db/schema.ts")

d.h4("Middleware: autentifikacija i autorizacija")
d.p("Funkcija `requireUser` se poziva na početku svake zaštićene API rute. Token se čita iz kolačića ili Bearer zaglavlja, a korisnik se uvek čita iz baze, tako da blokada i promena uloge važe odmah.")
d.code('''export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const token = readToken(req);            // kolačić "auth" ili Authorization: Bearer
  if (!token) return null;
  try {
    const claims = verifyAuthToken(token); // provera potpisa i roka (HS256)
    const [u] = await db.select({ /* ... */ }).from(users).where(eq(users.id, claims.sub));
    if (!u || u.isBlocked) return null;
    return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role };
  } catch {
    return null;                           // istekao ili neispravan token
  }
}

export async function requireUser(req: Request, roles?: UserRole[]) {
  const user = await getSessionUser(req);
  if (!user) throw unauthorized();                             // 401
  if (roles && !roles.includes(user.role)) throw forbidden();  // 403
  return user;
}''', "src/lib/session.ts")
d.p("Pored toga, `proxy.ts` (u Next.js 16 ranije zvan middleware) optimistično preusmerava neprijavljene korisnike sa stranica `/moja-glasanja`, `/profil`, `/organizator` i `/admin` na prijavu, pre nego što se stranica učita.")

d.h4("API kontroler: centralna obrada grešaka")
d.p("Sve rute su omotane funkcijom `route()`, koja pretvara izuzetke u JSON odgovor istog oblika. Zahvaljujući tome, rute samo bacaju greške (`throw notFound()`), a Zod greške automatski postaju odgovor 400 sa porukama po poljima.")
d.code('''export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof HttpError) {
        return errorResponse(err.status, err.code, err.message, err.details);
      }
      if (err instanceof ZodError) {
        return errorResponse(400, "VALIDATION_ERROR", "Podaci nisu ispravni.", zodDetails(err));
      }
      console.error("[API] Neočekivana greška:", err);
      return errorResponse(500, "INTERNAL_ERROR", "Došlo je do greške na serveru.");
    }
  };
}''', "src/lib/http.ts")

d.h4("Servis: upis glasa u transakciji")
d.p("Posle provere prava i svih odgovora, glas se upisuje u jednoj transakciji. Ako drugi zahtev istog korisnika stigne istovremeno, baza odbija drugi upis u `participations` (greška 23505), transakcija se poništava i korisnik dobija odgovor 409.")
d.code('''await db.transaction(async (tx) => {
  // ponovna provera roka unutar transakcije (glas koji stigne tačno na isteku se odbija)
  if (effectiveStatus(poll, new Date()) !== "ACTIVE") throw forbidden("Glasanje je završeno.");

  await tx.insert(participations).values({ pollId: poll.id, userId: user.id, votedAt: now });

  const [ballot] = await tx.insert(ballots).values({
    pollId: poll.id,
    voterId: poll.isAnonymous ? null : user.id,
    createdAt: poll.isAnonymous ? null : now,
  }).returning({ id: ballots.id });

  if (rows.length) {
    await tx.insert(answers).values(rows.map((r) => ({ ...r, ballotId: ballot.id })));
  }
  await audit({ actorId: user.id, action: "VOTE_CAST", entityType: "poll", entityId: poll.id }, tx);
});
// posle uspešnog upisa: novi rezultati svim posmatračima
publishPollEvent({ type: "results", pollId: poll.id, status: results.status, results });''', "src/lib/votes.ts (castVote)")

d.h4("Servis: status ankete se računa iz vremena")
d.p("Status u bazi ažurira planer, ali se za sve odluke koristi `effectiveStatus`, koji status računa iz vremena. Zato server nikad ne primi glas posle roka, čak ni ako planer kasni.")
d.code('''export function effectiveStatus(
  p: Pick<Poll, "status" | "startsAt" | "endsAt" | "closedAt">,
  now = new Date(),
): PollStatus {
  if (p.status === "DRAFT" || p.status === "ARCHIVED") return p.status;
  if (p.status === "CLOSED" || p.closedAt) return "CLOSED";
  if (now >= p.endsAt) return "CLOSED";
  if (now < p.startsAt) return "SCHEDULED";
  return "ACTIVE";
}''', "src/lib/polls.ts")

d.h4("API ruta: rezultati u realnom vremenu (SSE)")
d.p("Ruta vraća `ReadableStream` sa tipom `text/event-stream`. Odmah šalje trenutno stanje, zatim se pretplaćuje na događaje ankete i za svaki novi glas proverava da li ova veza sme da dobije rezultate.")
d.code('''const stream = new ReadableStream<Uint8Array>({
  async start(controller) {
    const send = (event: string, data: unknown) =>
      controller.enqueue(encoder.encode(`event: ${event}\\ndata: ${JSON.stringify(data)}\\n\\n`));

    // 1) početno stanje
    send("status", { status: access.status });
    if (access.canSeeResults) send("results", await computeResults(poll.id));

    // 2) novi događaji; za rezultate se proveravaju pravila vidljivosti
    const unsubscribe = subscribeToPoll(poll.id, async (e) => {
      if (e.type === "status") send("status", { status: e.status });
      else if (await allowed(e.status)) send("results", e.results);
    });
    const heartbeat = setInterval(() => controller.enqueue(encoder.encode(": ping\\n\\n")), 20_000);
    req.signal.addEventListener("abort", () => {
      clearInterval(heartbeat);
      unsubscribe();
      controller.close();
    });
  },
});
return new Response(stream, {
  headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache" },
});''', "src/app/api/polls/[id]/stream/route.ts (skraćeno)")

d.h4("Frontend: hook za rezultate uživo")
d.code('''export function usePollStream(
  pollId: string, enabled = true, version = 0, onStatus?: (s: PollStatus) => void,
) {
  const [results, setResults] = useState<PollResultsDto | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const es = new EventSource(`/api/polls/${pollId}/stream`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);          // EventSource se sam ponovo povezuje
    es.addEventListener("results", (e) => setResults(JSON.parse((e as MessageEvent).data)));
    es.addEventListener("status", (e) =>
      onStatusRef.current?.(JSON.parse((e as MessageEvent).data).status));
    return () => es.close();                         // zatvaranje veze pri napuštanju stranice
  }, [pollId, enabled, version]);

  return { results, connected };
}''', "src/hooks/usePollStream.ts")
d.p("Komponenta `ResultsView` dobija `results` i iscrtava odgovarajući grafikon za svaki tip pitanja (Recharts). Kada stigne novi događaj, menja se state i React automatski ponovo iscrtava grafikone.")

d.h4("Servis: rangiranje Borda metodom")
d.code('''if (q.type === "RANKING") {
  const n = q.options.length;
  const ranking = q.options.map((o) => {
    const optRows = rows.filter((r) => r.optionId === o.id && r.rank != null);
    // Borda: 1. mesto = n bodova, 2. mesto = n-1, ..., poslednje = 1
    const points = optRows.reduce((s, r) => s + (n - r.rank + 1) * Number(r.n), 0);
    return { optionId: o.id, text: o.text, points, averageRank: /* ... */ };
  }).sort((a, b) => b.points - a.points);
}''', "src/lib/results.ts")

d.h2("Prikaz korisničkog interfejsa (Frontend UI)")
d.p("Slike ekrana su napravljene nad demo podacima iz seed skripte. Interfejs je responzivan; prikazan je desktop raspored.")

SCREENS = [
    ("01-pocetna", "Početna strana", "Predstavlja platformu: naslovna sekcija sa pozivom na registraciju, primer rezultata uživo, prednosti platforme (jedan glas, tajnost, realno vreme, rokovi), aktivne javne ankete i objašnjenje kako sistem radi. Dostupna je svima."),
    ("02-ankete", "Javne ankete", "Lista javnih anketa u obliku kartica sa statusom, vrstom, rokom, brojem glasova i oznakom anonimnosti. Pretraga, filteri po statusu i vrsti, sortiranje i straničenje rade na serveru, a pretraga čeka da korisnik prestane da kuca (debounce)."),
    ("03-prijava", "Prijava", "Forma za prijavu sa validacijom i porukama o greškama. Posle prijave korisnik se vraća na stranicu sa koje je preusmeren."),
    ("04-registracija", "Registracija", "Forma za novi nalog (ime, prezime, email, lozinka) sa proverom pravila lozinke na klijentu i serveru."),
    ("05-gost-ograniceno", "Ograničena anketa za neovlašćenog korisnika", "Ankete samo za pozvane su nevidljive ostalima: server vraća 404, pa se ne otkriva ni da anketa postoji."),
    ("06-moja-glasanja", "Moja glasanja", "Pregled za glasača: broj anketa koje čekaju njegov glas, zakazanih i onih u kojima je glasao, podeljenih po karticama (Za glasanje, U toku, Zakazane, Završene)."),
    ("07-glasanje", "Glasanje", "Stranica ankete sa pravilima (anonimnost, rok, vidljivost rezultata), odbrojavanjem do kraja i formom za svih pet tipova pitanja: ocena na skali, jedan izbor, više izbora sa ograničenjem, rangiranje strelicama i slobodan tekst. Pre slanja se traži potvrda."),
    ("08-zakazana", "Zakazana anketa", "Pre početka glasanje nije moguće; prikazuje se odbrojavanje do početka. Kada planer otvori anketu, stranica se sama osvežava."),
    ("10-rezultati-uzivo", "Rezultati uživo", "Zbirni rezultati sa oznakom „Uživo“: raspodela i prosek za ocenu, pita i trake za izbor, Borda bodovi za rangiranje i lista tekstualnih odgovora. Grafikoni se osvežavaju čim neko glasa."),
    ("11-rezultati-zatvorena", "Rezultati završene ankete", "Konačni rezultati poimenične ankete sa označenim pobednikom."),
    ("12-izbori-rezultati-zakljucani", "Glasanje sa rezultatima posle zatvaranja", "Kod izbora gde se rezultati vide tek po zatvaranju, glasač posle glasanja vidi potvrdu da je glasao, ali ne i rezultate."),
    ("09-profil", "Profil", "Izmena imena i prezimena i promena lozinke uz potvrdu trenutne lozinke."),
    ("13-organizator", "Moje ankete (organizator)", "Kontrolna tabla organizatora: broj anketa, aktivnih, nacrta i ukupno glasova; tabela anketa sa filterima po statusu i pretragom."),
    ("14-editor-osnovno", "Editor ankete: osnovno", "Prvi korak čarobnjaka: naslov, opis i vrsta (anketa ili formalno glasanje)."),
    ("15-editor-pitanja", "Editor ankete: pitanja", "Drugi korak: dodavanje pitanja, izbor tipa, opcije, obaveznost, promena redosleda i šablon „Za / Protiv / Uzdržan“. Polja specifična za tip (min/max izbora, skala, dužina teksta) prikazuju se po potrebi."),
    ("16-editor-pravila", "Editor ankete: pravila i vreme", "Treći korak: početak i kraj, pristup (javna ili samo pozvani), vidljivost rezultata i anonimnost."),
    ("17-editor-pregled", "Editor ankete: pregled", "Četvrti korak: pregled cele ankete pre čuvanja, uz upozorenje da se posle objave pitanja ne mogu menjati."),
    ("18-upravljanje", "Upravljanje anketom", "Organizator vidi broj glasova, izlaznost i vreme do kraja, rezultate uživo i akcije: objava, zatvaranje, izvoz u CSV, kopiranje, javna stranica i brisanje."),
    ("19-pozivi", "Pristup i pozivi", "Pozivanje pojedinačnih korisnika (pretraga po imenu ili emailu) i celih grupa u ograničenu anketu, uz listu pozvanih."),
    ("20-ucesnici", "Učesnici", "Spisak korisnika koji su glasali. Kod anonimnih anketa prikazuje se samo ko je glasao, nikako kako."),
    ("21-grupe", "Grupe korisnika", "Organizator pravi grupe (npr. članovi parlamenta) koje kasnije poziva u ankete odjednom."),
    ("22-grupa", "Detalji grupe", "Dodavanje i uklanjanje članova po emailu i izmena podataka o grupi."),
    ("23-admin", "Administratorski panel: kontrolna tabla", "Statistika korisnika, anketa i glasova, grafikon aktivnosti za poslednjih 14 dana, raspodela anketa po statusu i najaktivnije ankete."),
    ("24-admin-korisnici", "Administratorski panel: korisnici", "Pretraga i filter po ulozi, promena uloge iz padajuće liste, blokiranje, deblokiranje i brisanje naloga, uz broj anketa i glasova po korisniku."),
    ("25-admin-ankete", "Administratorski panel: ankete", "Sve ankete u sistemu sa pretragom i filterom po statusu; administrator može da zatvori ili obriše bilo koju anketu."),
    ("26-admin-log", "Administratorski panel: revizioni log", "Hronološki prikaz radnji (prijave, kreiranje i objava anketa, glasanja, promene uloga) sa filterom po vrsti radnje. Sadržaj glasa se nikad ne beleži."),
]
for fname, name, desc in SCREENS:
    d.h4(name)
    d.p(desc, keep_next=True)
    d.image(os.path.join(EKR, fname + ".png"), name, width_in=5.6, max_h_in=7.6)

d.h2("Povezanost zahteva i implementacije")
d.p("U tabeli je za svaki funkcionalni zahtev prikazano gde je realizovan: modul poslovne logike, API ruta i ekran korisničkog interfejsa. Moduli su u `src/lib`, a ekrani u `src/app`.")
d.table(
    ["Zahtev", "Modul", "API ruta", "UI ekran"],
    [
        ["FZ1.1 Registracija", "validation.ts, auth.ts", "POST /api/auth/register", "Registracija (/registracija)"],
        ["FZ1.2 Prijava", "auth.ts, session.ts", "POST /api/auth/login", "Prijava (/prijava)"],
        ["FZ1.3 Odjava", "auth.ts", "POST /api/auth/logout", "Navbar, meni korisnika"],
        ["FZ1.4 Profil i lozinka", "validation.ts, users.ts", "GET /api/auth/me, PATCH /api/users/me, PATCH /api/users/me/password", "Profil (/profil)"],
        ["FZ1.5 Blokiran korisnik", "session.ts (getSessionUser)", "sve zaštićene rute", "Admin: korisnici"],
        ["FZ2.1, FZ2.2 Kreiranje ankete i pitanja", "polls.ts (insertQuestions), validation.ts", "POST /api/polls, PUT /api/polls/:id", "Editor ankete (/organizator/ankete/nova, …/izmena)"],
        ["FZ2.3 Statusi", "polls.ts (effectiveStatus), scheduler.ts", "sve rute anketa", "StatusBadge na svim listama"],
        ["FZ2.4 Objava", "polls.ts", "POST /api/polls/:id/publish", "Upravljanje anketom"],
        ["FZ2.5 Zatvaranje", "polls.ts, realtime.ts", "POST /api/polls/:id/close", "Upravljanje anketom, Admin: ankete"],
        ["FZ2.6 Kopiranje", "polls.ts", "POST /api/polls/:id/duplicate", "Upravljanje anketom"],
        ["FZ2.7 Brisanje i arhiviranje", "polls.ts", "DELETE /api/polls/:id", "Upravljanje anketom, Admin: ankete"],
        ["FZ2.8 Pretraga i straničenje", "polls.ts (statusFilter), validation.ts", "GET /api/polls, /api/polls/mine, /api/admin/polls", "Javne ankete, Moje ankete, Admin: ankete"],
        ["FZ2.9 Zaključavanje pitanja", "polls.ts (loadManagedPoll)", "PUT /api/polls/:id (samo nacrt)", "Editor ankete"],
        ["FZ3.1–FZ3.6 Tipovi pitanja", "validation.ts, votes.ts, results.ts", "POST /api/polls, POST /api/polls/:id/votes", "Editor ankete, VoteForm, ResultsView"],
        ["FZ4.1, FZ4.2 Javne i ograničene ankete", "polls.ts (getPollAccess, isInvited)", "GET /api/polls/:id, /api/polls/available", "Stranica ankete, Moja glasanja"],
        ["FZ4.3 Grupe", "groups.ts", "/api/groups, /api/groups/:id/members", "Grupe, Detalji grupe"],
        ["FZ4.4, FZ4.5 Jedan i konačan glas", "votes.ts, schema.ts (UNIQUE)", "POST /api/polls/:id/votes", "Glasanje"],
        ["FZ4.6 Da li sam glasao", "polls.ts (hasParticipated)", "GET /api/polls/:id/my-participation, /api/polls/available", "Moja glasanja, Stranica ankete"],
        ["FZ5.1–FZ5.4 Anonimnost", "votes.ts, schema.ts, results.ts", "POST /api/polls/:id/votes, GET /api/polls/:id/participants", "Glasanje (oznaka „Anonimno“), Učesnici"],
        ["FZ6.1 Automatsko otvaranje i zatvaranje", "scheduler.ts, instrumentation.ts", "(pozadinski proces)", "Stranica ankete (događaj status)"],
        ["FZ6.2 Provera roka", "votes.ts, polls.ts (effectiveStatus)", "POST /api/polls/:id/votes", "Glasanje"],
        ["FZ6.3 Odbrojavanje", "PollBits.tsx (Countdown)", "GET /api/polls/:id", "Stranica ankete, Upravljanje anketom"],
        ["FZ7.1, FZ7.3 Rezultati i izlaznost", "results.ts (computeResults, countEligible)", "GET /api/polls/:id/results", "Rezultati (ResultsView)"],
        ["FZ7.2 Realno vreme", "realtime.ts, usePollStream.ts", "GET /api/polls/:id/stream (SSE)", "Rezultati uživo"],
        ["FZ7.4 Vidljivost rezultata", "polls.ts (getPollAccess), stream route", "GET /api/polls/:id/results, …/stream", "Rezultati, ResultsLocked"],
        ["FZ7.5 CSV izvoz", "results.ts (resultsToCsv)", "GET /api/polls/:id/results/export", "Upravljanje anketom"],
        ["FZ8.1 Kontrolna tabla", "admin/stats route", "GET /api/admin/stats", "Admin: kontrolna tabla"],
        ["FZ8.2 Korisnici", "users.ts, audit.ts", "GET /api/admin/users, PATCH/DELETE /api/admin/users/:id", "Admin: korisnici"],
        ["FZ8.3 Moderacija anketa", "polls.ts", "GET /api/admin/polls, POST …/close, DELETE /api/polls/:id", "Admin: ankete"],
        ["FZ8.4 Sve grupe", "groups.ts (admin vidi sve)", "GET /api/groups", "Grupe"],
        ["FZ8.5 Revizioni log", "audit.ts", "GET /api/admin/audit-logs", "Admin: revizioni log"],
        ["FZ9.1–FZ9.3 Javni deo", "polls.ts", "GET /api/polls, GET /api/polls/:id", "Početna, Javne ankete, Stranica ankete"],
    ],
    [24, 24, 30, 22],
    caption="Povezanost funkcionalnih zahteva i implementacije",
    font_sz=17,
)
d.table(
    ["Nefunkcionalni zahtev", "Gde je implementiran"],
    [
        ["Performanse", "Agregacija rezultata GROUP BY upitima (results.ts); indeksi u schema.ts; straničenje na serveru (paginationSchema); debounce pretrage (useDebounce.ts); jedan pool konekcija (db/index.ts)."],
        ["Bezbednost", "bcrypt i JWT (auth.ts); httpOnly, SameSite=Lax kolačić (cookieOpts); requireUser i provera vlasništva (session.ts, loadManagedPoll, loadManagedGroup); Zod (validation.ts); rate-limit.ts; proxy.ts; parametrizovani upiti (Drizzle); zaštita od merenja vremena pri prijavi (lažni bcrypt heš)."],
        ["Pouzdanost", "Transakcije (votes.ts, kreiranje ankete); UNIQUE i CHECK ograničenja (schema.ts, migracije); effectiveStatus; centralna obrada grešaka (http.ts route); planer otporan na restart."],
        ["Upotrebljivost", "Dizajn sistem (components/ui.tsx); dijalozi za potvrdu (ConfirmDialog); greške uz polja (Field); toast obaveštenja; stanja učitavanja i praznih lista; lokalizacija (format.ts, lang=\"sr\")."],
        ["Održavanje i skalabilnost", "Zajednički DTO tipovi (shared/types.ts); podela route → lib → db; migracije (drizzle-kit); ESLint i TypeScript; CI (.github/workflows/ci.yml); zamenljiva magistrala događaja (realtime.ts)."],
        ["Portabilnost", "Responzivni Tailwind raspored (mobilni meni u Navbar.tsx); standardni Web API-ji (fetch, EventSource); docker-compose.yml za bazu; Node.js na svim sistemima."],
    ],
    [24, 76],
    caption="Povezanost nefunkcionalnih zahteva i implementacije",
    font_sz=18,
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete")
print("Sačuvano:", OUT)
