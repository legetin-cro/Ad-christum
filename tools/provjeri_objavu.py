"""Provjera sadržaja koji smije ući u javno izdanje."""
import argparse
from pathlib import Path
from kateheza import read_catalog, require

def check(site):
    catalog=read_catalog(site)
    require(catalog is not None and not catalog["pregled"], "Javna objava zahtijeva produkcijski katalog.")
    assets={l["pdf"] for l in catalog["lekcije"]}
    assets.update(im["datoteka"] for l in catalog["lekcije"] for im in l["slike"])
    listed={p.name for p in (site/"content/media").glob("*")}
    require(listed==assets, "Postoje nedostajući ili neuvršteni javni prilozi.")
    print(f"Provjereno javno izdanje s {len(catalog['lekcije'])} kateheza.")

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site",type=Path,nargs="?",default=Path(__file__).resolve().parents[1])
    try:
        check(parser.parse_args().site)
    except (ValueError,TypeError,KeyError,OSError) as exc:
        raise SystemExit(f"Objava je zaustavljena. {exc}")
