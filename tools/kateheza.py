"""Privatni unos ili odobrena objava jednog modula. Python 3.10+."""
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile

START = dt.date(2026, 12, 7)
BASE = Path(__file__).resolve().parents[1]
FIELDS = set("id pocetak datum naslov podnaslov uvod nauk zapamti biblija odlomci pitanja kljucevi biblijska_pitanja zivot zivot_odgovor molitva razgovor izvori slike pdf".split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def string(value):
    return isinstance(value, str) and bool(value.strip())


def validate(lesson):
    require(isinstance(lesson, dict) and FIELDS <= lesson.keys() <= FIELDS | {"ponavljanje"}, "Nedostaju obvezna polja ili postoje nedopuštena polja.")
    ident = lesson["id"]
    require(isinstance(ident, str) and re.fullmatch(r"0[1-9]|1[0-6]", ident), "ID mora biti 01–16.")
    require(lesson["pocetak"] == (START + dt.timedelta(weeks=int(ident)-1)).isoformat(), "Datum mora odgovarati tjednu programa.")
    for key in "datum naslov podnaslov uvod biblija zivot molitva razgovor pdf".split():
        require(string(lesson[key]), f"Nedostaje tekst za {key}.")
    for key in "nauk zapamti odlomci pitanja kljucevi izvori".split():
        values = lesson[key]
        require(isinstance(values, list) and values and all(map(string, values)), f"Provjeri popis {key}.")
    require(all(" – " in v and all(map(string, v.split(" – ", 1))) for v in lesson["zapamti"]), "Pojam i definiciju razdvoji s ‘ – ’.")
    require(all("://" not in v or v.startswith("https://") for v in lesson["izvori"]), "Poveznice izvora moraju počinjati s https://.")
    keys = lesson["kljucevi"]
    require(all(re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,39}", v) and not v.startswith("ponovi-") and v not in {"constructor","prototype","4","osvrt","biljeska"} for v in keys), "Nedopušten ključ pitanja (4 je rezerviran za stariji osvrt).")
    require(len(keys) == len(set(keys)) == len(lesson["pitanja"]), "Svako pitanje treba svoj trajni ključ.")
    require(type(lesson["biblijska_pitanja"]) is int and 1 <= lesson["biblijska_pitanja"] <= len(keys), "Nevaljan broj biblijskih pitanja.")
    require(type(lesson["zivot_odgovor"]) is bool, "zivot_odgovor mora biti true ili false.")
    require(isinstance(lesson.get("ponavljanje", []), list) and all(map(string, lesson.get("ponavljanje", []))), "Ponavljanje sadrži samo pitanja za polaznika.")
    require(isinstance(lesson["slike"], list) and lesson["slike"], "Priloži barem jednu sliku.")
    for image in lesson["slike"]:
        require(isinstance(image, dict) and image.keys() == {"datoteka","opis"} and all(map(string, image.values())), "Slika treba datoteku i tekstualni opis.")
    return ident


def absorb(path, name, kind, compiled):
    require(re.fullmatch(r"[a-z0-9][a-z0-9._-]{0,110}", name), "Nedopušten naziv priloga.")
    file = path / name
    require(not file.is_symlink() and file.is_file(), f"Nedostaje prilog {name}.")
    data = file.read_bytes()
    suffix = file.suffix
    signatures = {".png": b"\x89PNG\r\n\x1a\n", ".jpg": b"\xff\xd8\xff", ".webp": b"RIFF", ".pdf": b"%PDF-"}
    require(suffix in ({".pdf"} if kind == "pdf" else {".jpg",".webp",".png"}) and data.startswith(signatures[suffix]), f"Neispravan format: {name}")
    if suffix == ".webp":
        require(data[8:12] == b"WEBP", "Neispravan WebP.")
    if suffix == ".pdf":
        require(b"%%EOF" in data[-1024:], "PDF je nepotpun.")
    digest = hashlib.sha256(data).hexdigest()
    filename = digest + suffix
    if compiled:
        require(name == filename, f"Kontrolni sažetak priloga ne odgovara: {name}")
    return filename, data


def media(lesson, folder, compiled=False):
    items = {}
    filename, data = absorb(folder, lesson["pdf"], "pdf", compiled)
    lesson["pdf"] = filename
    items[filename] = data
    for image in lesson["slike"]:
        filename, data = absorb(folder, image["datoteka"], "slika", compiled)
        image["datoteka"] = filename
        items[filename] = data
    return items


def read_catalog(site):
    path = site / "content/catalog.json"
    if not path.exists():
        return None
    catalog = json.loads(path.read_text())
    require(catalog.keys() == {"izdanje","pregled","lekcije"} and type(catalog["pregled"]) is bool and isinstance(catalog["lekcije"],list), "Neispravan katalog.")
    dt.datetime.fromisoformat(catalog["izdanje"].replace("Z","+00:00"))
    for number, l in enumerate(catalog["lekcije"], 1):
        require(validate(l) == f"{number:02}", "Lekcije moraju biti uzastopne i jedinstvene.")
        media(l, site / "content/media", True)
    return catalog


def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    Path(f.name).replace(path)


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("radnja", choices=["provjeri","dodaj"])
    parser.add_argument("modul", type=Path, nargs="?")
    parser.add_argument("--site", type=Path, default=BASE)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--pregled", action="store_true")
    mode.add_argument("--odobreno", action="store_true")
    args = parser.parse_args()
    catalog = read_catalog(args.site)
    if args.modul is None:
        require(args.radnja == "provjeri" and catalog is not None, "Odaberi modul ili postojeći katalog.")
        print(f"Provjeren katalog i svi prilozi. Broj lekcija: {len(catalog['lekcije'])}.")
        return
    lesson = json.loads((args.modul / "lekcija.json").read_text())
    ident = validate(lesson)
    items = media(lesson,args.modul)
    if args.radnja == "provjeri":
        print(f"Modul {ident} i svi prilozi su valjani.")
        return
    require(args.pregled or args.odobreno, "Odaberi privatni pregled ili izričito odobrenje.")
    if catalog is None:
        catalog = {"pregled":args.pregled,"lekcije":[]}
    require(catalog["pregled"] == args.pregled, "Privatni pregled i produkcija moraju koristiti zasebne mape.")
    lessons = catalog["lekcije"]
    if lesson in lessons:
        print(f"Modul {ident} već je dodan u istom obliku.")
        return
    require(int(ident) == len(lessons)+1, "Dodaj sljedeći tjedan. Postojeće lekcije i odgovori imaju trajne ključeve.")
    for filename, data in items.items():
        put(args.site/"content/media"/filename, data)
    lessons.append(lesson)
    catalog["izdanje"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    put(args.site/"content/catalog.json",(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n").encode())
    print(f"Dodana kateheza {ident}.")


if __name__ == "__main__":
    try:
        run()
    except (ValueError,TypeError,KeyError,OSError) as exc:
        sys.exit(f"Provjera nije uspjela. {exc}")
