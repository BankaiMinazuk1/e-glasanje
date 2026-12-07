"""Generiše uputstvo za korišćenje aplikacije (docs/Uputstvo za koriscenje.docx).

Pokretanje (iz korena projekta):
    python -X utf8 docs/alati/uputstvo.py "putanja/do/P2 Template Dokumentacija.docx"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from docxlib import Doc  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "P2 Template Dokumentacija.docx")
EKR = os.path.join(ROOT, "docs", "slike", "ekrani")
OUT = os.path.join(ROOT, "docs", "Uputstvo za koriscenje.docx")

d = Doc(TEMPLATE)


def title_page(xml):
    return xml.replace("Tema seminarskog rada", "Platforma za e-glasanje i ankete: uputstvo za korišćenje")


def slika(ime, opis):
    d.image(os.path.join(EKR, ime + ".png"), caption=opis, width_in=5.4, max_h_in=6.2)


def koraci(naslov, items, vidite=None):
    d.h4(naslov)
    d.numbered(items)
    if vidite:
        d.p(f"**Šta treba da vidite:** {vidite}")


# =====================================================================
d.h1("Pre početka")
d.p(
    "Ovo uputstvo vas vodi kroz celu aplikaciju, ulogu po ulogu. Svaki deo ima korake koje pratite redom i opis šta "
    "treba da vidite. Ako se nešto ne poklapa sa opisom, pogledajte poglavlje \"Česti problemi\" na kraju."
)
d.h2("Pokretanje")
d.numbered(
    [
        "Otvorite folder `e-glasanje` u VS Code-u i terminal (**Ctrl+`**).",
        "Vratite demo podatke na početno stanje: `npm run db:reset` (briše sve izmene i glasove koje ste napravili).",
        "Pokrenite aplikaciju: `npm run dev` i sačekajte poruku **Ready**.",
        "U pregledaču otvorite **http://localhost:3000**.",
    ]
)
d.p(
    "Savet: za isprobavanje sa više korisnika istovremeno koristite dva pregledača (npr. Chrome i Edge) ili jedan "
    "običan i jedan privatan prozor (**Ctrl+Shift+N**). Svaki prozor može biti prijavljen kao drugi korisnik."
)
d.h2("Demo nalozi")
d.p("Lozinka za sve naloge je **Lozinka123**.")
d.table(
    ["Email", "Ime", "Uloga", "Napomena"],
    [
        ["admin@glasaj.rs", "Admin Sistema", "Administrator", "vidi i menja sve"],
        ["ana@glasaj.rs", "Ana Petrović", "Organizator", "vlasnik anketa o nastavi, izborima i menzi; grupa Studentski parlament FON"],
        ["marko@glasaj.rs", "Marko Jovanović", "Organizator", "vlasnik anketa o hakatonu i programskim jezicima"],
        ["tamara@glasaj.rs", "Tamara Pavlović", "Glasač", "još nije glasala; članica parlamenta"],
        ["milica@glasaj.rs, stefan@glasaj.rs", "", "Glasač", "članovi parlamenta; glasali u anketi o nastavi"],
        ["jelena@glasaj.rs, nikola@glasaj.rs", "", "Glasač", "već glasali i u anketi o nastavi i na izborima"],
        ["luka@glasaj.rs", "Luka Marković", "Glasač", "blokiran nalog, prijava ne uspeva"],
    ],
    [28, 18, 16, 38],
    font_sz=18,
)
d.h2("Demo ankete")
d.table(
    ["Anketa", "Status", "Pristup", "Glas", "Rezultati vidljivi"],
    [
        ["Zadovoljstvo nastavom iz Internet tehnologija", "u toku", "javna", "anoniman", "uživo"],
        ["Izbor predsednika Studentskog parlamenta", "u toku", "samo pozvani (grupa parlament)", "anoniman", "tek posle zatvaranja"],
        ["Termin za FON hakaton 2027", "zakazana (počinje za 2 dana)", "javna", "anoniman", "posle glasanja"],
        ["Najomiljeniji programski jezik 2026", "završena", "javna", "poimeničan", "uživo"],
        ["Anketa o ponudi u studentskoj menzi", "nacrt (nije objavljena)", "javna", "anoniman", "uživo"],
    ],
    [34, 18, 20, 12, 16],
    font_sz=18,
)

# =====================================================================
d.h1("Gost (bez prijave)")
d.p("Gost je posetilac koji nije prijavljen. Može da razgleda javne ankete, ali ne može da glasa.")
koraci(
    "Početna strana",
    [
        "Otvorite http://localhost:3000 (ako ste prijavljeni, prvo se odjavite: klik na svoje ime gore desno → Odjava).",
        "Skrolujte niz stranu: prednosti platforme, aktivne javne ankete i objašnjenje \"Kako funkcioniše\".",
    ],
    "gore meni sa linkom \"Istraži ankete\" i dugmićima Prijava i Registracija.",
)
slika("01-pocetna", "Početna strana")
koraci(
    "Pregled i pretraga javnih anketa",
    [
        "Kliknite **Istraži ankete**.",
        "Kucajte u polje **Pretraga...** npr. \"jezik\": lista se filtrira kad prestanete da kucate.",
        "Probajte kartice **U toku / Zakazane / Završene / Sve**, filter **Tip** i **Sortiranje** (Najnovije, Uskoro se završavaju, Najviše glasova).",
        "Otvorite anketu \"Najomiljeniji programski jezik 2026\": kao gost vidite rezultate jer je anketa javna i završena.",
        "Otvorite \"Zadovoljstvo nastavom\": umesto forme piše da treba da se prijavite.",
    ],
    "anketa \"Izbor predsednika Studentskog parlamenta\" se ne vidi u listi, jer je samo za pozvane.",
)
slika("02-ankete", "Javne ankete")
koraci(
    "Registracija",
    [
        "Kliknite **Registracija** gore desno.",
        "Probajte lozinku `abc`: pojavljuje se greška (najmanje 8 znakova, bar jedno slovo i jedan broj).",
        "Unesite ime, prezime, novu email adresu (npr. test@primer.rs) i lozinku npr. `Test12345`, pa **Registracija**.",
    ],
    "odmah ste prijavljeni, gore desno je vaše ime. Novi nalog je uvek Glasač.",
)
slika("04-registracija", "Registracija")
koraci(
    "Prijava",
    [
        "Odjavite se, pa kliknite **Prijava**.",
        "Probajte pogrešnu lozinku: poruka \"Pogrešan email ili lozinka\" (ista i za nepostojeći email, namerno).",
        "Probajte luka@glasaj.rs / Lozinka123: \"Vaš nalog je blokiran\".",
        "Probajte da kao gost otvorite http://localhost:3000/moja-glasanja: automatski vas prebaci na prijavu, a posle prijave vrati na tu stranicu.",
    ],
)
slika("03-prijava", "Prijava")

# =====================================================================
d.h1("Glasač")
d.p("Prijavite se kao **tamara@glasaj.rs** (Lozinka123). Tamara još nigde nije glasala i članica je grupe parlament.")
koraci(
    "Moja glasanja",
    [
        "U meniju kliknite **Moja glasanja**.",
        "Gore su brojevi: Čeka vaš glas, Zakazano, Glasali ste.",
        "Kartice **Za glasanje / U toku / Zakazane / Završene** dele ankete po stanju.",
    ],
    "u listi je i ograničena anketa \"Izbor predsednika\", jer je Tamara pozvana preko grupe.",
)
slika("06-moja-glasanja", "Moja glasanja")
koraci(
    "Glasanje (svih pet tipova pitanja)",
    [
        "Otvorite **Zadovoljstvo nastavom iz Internet tehnologija**.",
        "Iznad forme piše **Anonimno glasanje**: sistem beleži samo da ste glasali, ne i kako.",
        "Desno je odbrojavanje do kraja, vreme početka i kraja, broj glasova i pravila.",
        "Popunite pitanja: **ocena** (klik na broj), **jedan izbor**, **više izbora** (probajte da izaberete više od dozvoljenog), "
        "**rangiranje** (strelice gore/dole) i **slobodan tekst**.",
        "Probajte **Predaj glas** bez odgovora na obavezno pitanje: pitanje se označi crveno.",
        "Kliknite **Predaj glas** → u dijalogu **Da, pošalji glas**.",
    ],
    "poruka \"Vaš glas je uspešno zabeležen. Hvala!\", otvara se kartica Rezultati, a kartica Glasanje postaje \"Moj glas\". "
    "Forma za glasanje više ne postoji: drugi glas nije moguć.",
)
slika("07-glasanje", "Glasanje")
koraci(
    "Rezultati uživo",
    [
        "Na kartici **Rezultati** pogledajte grafikone: stubići i prosek za ocenu, pita za jedan izbor, trake za više izbora, "
        "poredak sa Borda bodovima za rangiranje i lista tekstualnih odgovora.",
        "Gore desno je zelena oznaka **Uživo**: veza sa serverom je otvorena.",
        "Isprobavanje: u drugom pregledaču se prijavite kao **ana@glasaj.rs**, otvorite istu anketu na kartici Rezultati, pa u "
        "prvom (npr. kao novoregistrovani korisnik) glasajte. Grafikon kod Ane se pomeri odmah, bez osvežavanja.",
    ],
)
slika("10-rezultati-uzivo", "Rezultati uživo")
koraci(
    "Izbori (rezultati tek posle zatvaranja)",
    [
        "Otvorite **Izbor predsednika Studentskog parlamenta** i glasajte.",
        "Posle glasanja vidite potvrdu da ste glasali, ali **ne i rezultate**: organizator je izabrao da se vide tek po završetku.",
        "Kada Ana zatvori glasanje (deo za organizatora), rezultati se Tamari pojave sami, uz poruku \"Glasanje je upravo završeno.\"",
    ],
)
slika("12-izbori-rezultati-zakljucani", "Rezultati zaključani do zatvaranja")
koraci(
    "Zakazana i završena anketa",
    [
        "Otvorite **Termin za FON hakaton 2027**: glasanje još nije počelo, vidi se odbrojavanje do početka.",
        "Otvorite **Najomiljeniji programski jezik 2026**: glasanje je završeno, vide se konačni rezultati.",
    ],
)
slika("08-zakazana", "Zakazana anketa")
koraci(
    "Profil",
    [
        "Klik na svoje ime gore desno → **Profil**.",
        "Promenite prezime i kliknite **Sačuvaj**: novo ime se odmah vidi u meniju.",
        "Promena lozinke: unesite pogrešnu trenutnu lozinku i probajte **Promeni lozinku**: greška \"Trenutna lozinka nije tačna\".",
    ],
)
slika("09-profil", "Profil")
koraci(
    "Pokušaji koji ne treba da uspeju",
    [
        "Kao Tamara otvorite http://localhost:3000/admin: \"Nemate pristup ovoj stranici\".",
        "Otvorite http://localhost:3000/organizator: ista poruka (glasač nije organizator).",
        "Prijavite se kao **marko@glasaj.rs** i otvorite link ankete \"Izbor predsednika\" (kopirajte adresu iz Tamarinog "
        "prozora): \"Anketa nije pronađena\", jer Marko nije pozvan.",
    ],
)
slika("05-gost-ograniceno", "Ograničena anketa za korisnika koji nije pozvan")

# =====================================================================
d.h1("Organizator")
d.p("Prijavite se kao **ana@glasaj.rs** (Lozinka123).")
koraci(
    "Moje ankete",
    [
        "U meniju kliknite **Moje ankete**.",
        "Gore su brojevi: Ukupno anketa, U toku, Nacrti, Ukupno glasova.",
        "Kartice **Sve / Nacrti / Zakazane / U toku / Završene / Arhiva** i pretraga po naslovu.",
    ],
)
slika("13-organizator", "Moje ankete")
d.h2("Pravljenje nove ankete")
koraci(
    "Korak 1: Osnovno",
    [
        "Kliknite **Nova anketa**.",
        "Unesite **Naslov** (npr. \"Test anketa\"), opciono opis, i izaberite vrstu: anketa ili glasanje.",
        "Kliknite **Dalje**. (Probajte i sa praznim naslovom: greška, ne pušta dalje.)",
    ],
)
slika("14-editor-osnovno", "Editor: osnovno")
koraci(
    "Korak 2: Pitanja",
    [
        "Kliknite **Dodaj pitanje** i izaberite **Tip**: jedan izbor, više izbora, rangiranje, ocena ili tekst.",
        "Za pitanja sa izborom upišite opcije (**Dodaj opciju**). Probajte samo jednu opciju ili dve iste: greška.",
        "Za više izbora podesite **Najmanje izbora** i **Najviše izbora**; za ocenu **Od** i **Do** i oznake krajeva skale.",
        "Probajte **Šablon: Za / Protiv / Uzdržan**: odmah doda tri opcije.",
        "Ikonice na pitanju: **Pomeri gore / dole**, **Dupliraj**, **Obriši**.",
        "Kliknite **Dalje**.",
    ],
)
slika("15-editor-pitanja", "Editor: pitanja")
koraci(
    "Korak 3: Pravila i vreme",
    [
        "**Početak glasanja** i **Kraj glasanja**. Za brzo isprobavanje automatskog zatvaranja stavite kraj za 2–3 minuta od sada.",
        "**Ko sme da glasa**: javna (svi prijavljeni) ili ograničena (samo pozvani).",
        "**Kada su rezultati vidljivi**: uživo, tek kad korisnik glasa, ili tek po završetku.",
        "Prekidač **Anonimno (tajno) glasanje**.",
        "Probajte kraj pre početka: greška \"Kraj mora biti posle početka\".",
    ],
)
slika("16-editor-pravila", "Editor: pravila i vreme")
koraci(
    "Korak 4: Pregled i čuvanje",
    [
        "Proverite celu anketu i kliknite **Sačuvaj nacrt**.",
        "Otvara se stranica za upravljanje anketom; status je **Nacrt**. Nacrt vidi samo vlasnik i može da ga menja.",
        "Kliknite **Objavi** → potvrdite. Ako je početak već prošao, anketa je odmah **U toku**, inače **Zakazana**.",
    ],
    "poruka o objavi; od tog trenutka pitanja se više ne mogu menjati.",
)
slika("17-editor-pregled", "Editor: pregled")
d.h2("Upravljanje anketom")
koraci(
    "Pregled i akcije",
    [
        "U Moje ankete otvorite **Zadovoljstvo nastavom iz Internet tehnologija**.",
        "Gore su broj glasova, izlaznost (kod ograničenih) i vreme do kraja.",
        "Dugmad: **Zatvori glasanje**, **CSV** (preuzimanje rezultata za Excel), **Javna stranica** (kako je vide glasači), "
        "**Kopija** (novi nacrt sa istim pitanjima) i kanta (brisanje).",
        "Kliknite **CSV** i otvorite preuzeti fajl u Excel-u: srpska slova se ispravno vide.",
    ],
)
slika("18-upravljanje", "Upravljanje anketom")
koraci(
    "Pozivi (ko sme da glasa)",
    [
        "Otvorite **Izbor predsednika Studentskog parlamenta** → kartica **Pristup i pozivi**.",
        "Pozvana je grupa Studentski parlament FON. Broj korisnika sa pravom glasa je izračunat.",
        "**Pozovi korisnika**: kucajte \"marko\" u **Ime ili email...** i izaberite ga. Sada i Marko vidi anketu i može da glasa.",
        "**Pozovi grupu**: izaberite grupu iz liste i kliknite **Dodaj**.",
    ],
    "posle početka glasanja pozivi se mogu samo dodavati, ne i uklanjati.",
)
slika("19-pozivi", "Pristup i pozivi")
koraci(
    "Učesnici",
    [
        "Kartica **Učesnici**: spisak onih koji su glasali i kada.",
        "Kod anonimne ankete vidi se samo **ko** je glasao, ne i **kako**.",
        "Prijavite se kao **marko@glasaj.rs** i otvorite \"Najomiljeniji programski jezik 2026\" → Učesnici: anketa je "
        "poimenična, pa se vide i odgovori svakog učesnika.",
    ],
)
slika("20-ucesnici", "Učesnici")
koraci(
    "Zatvaranje glasanja",
    [
        "Kao Ana otvorite \"Izbor predsednika\" i kliknite **Zatvori glasanje** → **Zatvori**.",
        "Ako je Tamara u drugom prozoru na toj anketi, odmah dobije poruku \"Glasanje je upravo završeno.\" i vidi rezultate.",
        "Ako ste napravili anketu sa krajem za 2–3 minuta, samo sačekajte: aplikacija je sama zatvori (najkasnije 15 s posle isteka).",
    ],
)
d.h2("Grupe")
koraci(
    "Pravljenje grupe i dodavanje članova",
    [
        "U meniju kliknite **Grupe** → **Nova grupa**, unesite **Naziv** i kliknite **Napravi**.",
        "Otvorite grupu, u polje **Email novog člana** upišite npr. stefan@glasaj.rs i kliknite **Dodaj**.",
        "Probajte isti email ponovo: \"Korisnik je već član grupe\". Probajte nepostojeći email: greška.",
        "Člana uklanjate dugmetom **Ukloni**, a grupu menjate u delu **Podaci o grupi**.",
    ],
    "grupu sada možete izabrati u Pozovi grupu na bilo kojoj svojoj ograničenoj anketi.",
)
slika("21-grupe", "Grupe")
slika("22-grupa", "Detalji grupe")
koraci(
    "Kopiranje i brisanje",
    [
        "Na anketi kliknite **Kopija**: nastaje nacrt \"(kopija)\" sa istim pitanjima i pozivima, koji možete menjati.",
        "Obrišite tu kopiju (kanta → **Obriši**): nacrt bez glasova se briše trajno.",
        "Probajte da obrišete anketu koja ima glasove: ona se ne briše nego **arhivira** (vidi se u kartici Arhiva), da se sačuva istorija.",
    ],
)

# =====================================================================
d.h1("Administrator")
d.p("Prijavite se kao **admin@glasaj.rs** (Lozinka123) i u meniju kliknite **Administracija**.")
koraci(
    "Kontrolna tabla",
    [
        "Gore su brojevi: Korisnici, Ankete, Aktivne sada, Ukupno glasova.",
        "Grafikon **Aktivnost u poslednjih 14 dana** (glasovi i novi korisnici po danu).",
        "**Ankete po statusu** i **Najaktivnije ankete**.",
    ],
)
slika("23-admin", "Kontrolna tabla")
koraci(
    "Korisnici",
    [
        "Levo izaberite **Korisnici**. Pretraga i filter **Uloga**.",
        "Tamari promenite ulogu iz padajuće liste u **Organizator**. U Tamarinom prozoru osvežite stranicu: sada ima meni Moje ankete i Grupe.",
        "Kliknite **Blokiraj** kod nekog korisnika. Ako je taj korisnik prijavljen u drugom prozoru, na sledećem kliku je odjavljen.",
        "**Odblokiraj** vraća pristup. **Obriši** briše nalog (uz potvrdu).",
        "Kod svog naloga admin ne može da menja ulogu ni da se blokira.",
    ],
)
slika("24-admin-korisnici", "Korisnici")
koraci(
    "Ankete",
    [
        "Levo **Ankete**: sve ankete svih organizatora, pretraga i filter **Status**.",
        "Admin može da **Zatvori** bilo koju aktivnu anketu ili da je **Obriše** trajno, i kad ima glasove.",
    ],
)
slika("25-admin-ankete", "Ankete")
koraci(
    "Revizioni log",
    [
        "Levo **Revizioni log**: ko je, kada i šta uradio.",
        "U filteru **Radnja** izaberite npr. USER_BLOCKED ili VOTE_CAST.",
        "Kod VOTE_CAST piše samo da je korisnik glasao u anketi, nikad za šta.",
    ],
    "tu su i radnje koje ste upravo uradili (promena uloge, blokiranje, Tamarin glas).",
)
slika("26-admin-log", "Revizioni log")

# =====================================================================
d.h1("Provera pravila (kontrolna lista)")
d.p("Ovo su najvažnija pravila aplikacije. Označite svako kad ga isprobate.")
d.table(
    ["Pravilo", "Kako se proverava", "Očekivano"],
    [
        ["Jedan glas po korisniku", "glasajte, pa osvežite stranicu", "forme nema, piše da ste glasali"],
        ["Anonimnost", "kao organizator Učesnici na anonimnoj anketi", "vidi se ko, ne i kako"],
        ["Rezultati uživo", "dva prozora, glas u jednom", "grafikon u drugom se pomeri bez osvežavanja"],
        ["Vidljivost rezultata", "glasajte na Izborima", "rezultati zaključani do zatvaranja"],
        ["Rok", "anketa sa krajem za 2 min", "sama se zatvori, forma nestane"],
        ["Zakazana anketa", "otvorite Termin za hakaton", "glasanje nije moguće, odbrojavanje"],
        ["Ograničen pristup", "Marko otvara Izbore", "Anketa nije pronađena"],
        ["Uloge", "glasač otvara /admin", "Nemate pristup"],
        ["Blokiran nalog", "prijava kao luka", "Vaš nalog je blokiran"],
        ["Validacija", "editor sa jednom opcijom", "greška, ne pušta dalje"],
        ["Objavljena anketa se ne menja", "na objavljenoj anketi nema dugmeta za izmenu", "samo Kopija"],
        ["Revizioni log", "admin → Revizioni log", "zabeležene radnje, bez sadržaja glasa"],
    ],
    [26, 40, 34],
    font_sz=18,
)

# =====================================================================
d.h1("Scenario za odbranu (10 minuta)")
d.p(
    "Predlog redosleda demonstracije koji pokazuje sve zahteve. Pre odbrane: `npm run db:reset`, `npm run dev`, dva "
    "prozora pregledača. U levom prozoru Ana (organizator), u desnom Tamara (glasač)."
)
d.table(
    ["Min", "Ko", "Šta pokazujete", "Zahtev"],
    [
        ["1", "gost", "početna, javne ankete, pretraga", "UI, frontend"],
        ["2", "Ana", "Nova anketa: 2–3 tipa pitanja, ograničena, anonimna, kraj za 3 min; objava; poziv grupe parlament", "tipovi pitanja, kontrola pristupa, rok"],
        ["2", "Tamara", "Moja glasanja → nova anketa se vidi; glasanje sa potvrdom", "jedan glas, anonimnost"],
        ["1", "obe", "Ana na kartici Rezultati, Tamara glasa u \"Zadovoljstvo nastavom\": grafikon se pomeri", "rezultati uživo"],
        ["1", "Tamara", "osveži: ne može ponovo; Izbori: rezultati zaključani", "jedan glas, vidljivost"],
        ["1", "Ana", "Učesnici (ko, ne kako), CSV, Zatvori glasanje na Izborima → Tamari se pojave rezultati", "anonimnost, real-time"],
        ["2", "admin", "statistika, promena uloge, blokiranje, revizioni log", "admin panel, uloge"],
    ],
    [7, 12, 55, 26],
    font_sz=18,
)
d.p("Dok traje demonstracija, anketa sa rokom od 3 minuta se sama zatvori, što pokazuje i vremensko ograničenje.")

# =====================================================================
d.h1("Česti problemi")
d.table(
    ["Problem", "Rešenje"],
    [
        ["Stranica se ne otvara", "proverite da li u terminalu radi `npm run dev` i piše Ready"],
        ["`npm` nije prepoznat", "zatvorite i ponovo otvorite VS Code ili terminal"],
        ["Port 3000 je zauzet", "server već radi u drugom terminalu; samo otvorite stranicu"],
        ["Greška sa bazom", "u services.msc proverite da radi postgresql-x64-17"],
        ["Demo podaci izmenjeni ili ankete istekle", "`npm run db:reset`: sve se vraća, a vremena anketa računaju od sada"],
        ["Ne mogu da glasam", "na stranici ankete piše razlog: već ste glasali, niste pozvani, nije počelo ili je završeno"],
        ["Ne vidim ograničenu anketu", "prijavljeni korisnik nije pozvan (direktno ili preko grupe)"],
        ["Rezultati se ne osvežavaju", "proverite oznaku Uživo; osvežite stranicu (F5)"],
        ["Zaboravljena lozinka demo naloga", "svi imaju Lozinka123; ako ste je promenili, `npm run db:reset`"],
    ],
    [34, 66],
)

d.save(OUT, title_page_fn=title_page, core_title="Platforma za e-glasanje i ankete: uputstvo za korišćenje")
print("Sačuvano:", OUT)
