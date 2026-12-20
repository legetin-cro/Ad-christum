# Tjedno održavanje

Sadržaj je u katalogu `content/catalog.json`, a njegove slike i PDF-ovi imaju nepromjenjive nazive prema sažetku SHA-256. Izvorni modul čuva se u privatnoj uredničkoj mapi. Stalna adresa i ključ odgovora ostaju isti.

Nakon izričitog odobrenja konkretnog modula tehnički izvršitelj u svježoj radnoj kopiji provodi sljedeće naredbe. Zamijeni putanju stvarnim privatnim modulom.

```sh
python3 tools/kateheza.py provjeri /put/do/privatnog/modula
python3 tools/kateheza.py dodaj /put/do/privatnog/modula --odobreno
python3 -B tools/provjeri_objavu.py .
git diff --stat
git status --short
```

Provjeri tekst, priloge i lokalni prikaz. U promjenu za tjednu objavu uključi samo katalog i odobrene priloge iz `content/media/`. Ažuriraj granu main pregledanom promjenom. Nakon objave GitHub Pagesa dohvati javni katalog i PDF te ponovno otvori aplikaciju na istom URL-u. Provjeri ID, naslov, dostupnost prema datumu i raniji probni odgovor. Pri dolasku novog sadržaja aplikacija sprema sve priloge prije zamjene lokalnog kataloga. Ako je mreža nedostupna, zadnja cjelovita kopija ostaje dostupna.

Za razvoj koristi `--pregled` isključivo u privatnoj kopiji. Produkcijski validator odbija pregledni katalog. Prve tri odobrene lekcije dostupne su odmah kao božićni dar. Od četvrte nadalje kandidat vidi odobrene lekcije od datuma početka po vremenu Europe/Zagreb. Čak i prije tog datuma sav materijal spremljen u javni repozitorij može se preuzeti.

Stare lekcije i pitanja imaju trajne identifikatore. Tjedno dodavanje samo proširuje katalog. Ispravak već objavljene lekcije zasebna je urednička izmjena. Zadrži ključeve i njihovo značenje, ažuriraj datum izdanja, ponovno provjeri priloge i potvrdi kompatibilnost ranijih odgovora. Ako se mijenja aplikacijski kod, povećaj verziju predmemorije u sw.js. Za dodavanje kateheze ne treba mijenjati ni JavaScript ni service worker.

Polaznikovi odgovori i bilješke postoje u lokalnoj pohrani njegova preglednika. Pojmovnik, molitvenik i samoprovjera nastaju iz teksta za polaznika. Interni priručnik i privatni ključevi uvijek ostaju izvan javne radne kopije.

GitHub Actions pokreće provjeru javnog kataloga na push i pull request. Postavka Pagesa za objavu iz grane sama po sebi ne čeka ovaj rezultat. Pokreni provjeru prije učitavanja na main.
