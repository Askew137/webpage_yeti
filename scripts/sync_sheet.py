#!/usr/bin/env python3
"""Stáhne listy z Google Tabulky, zkontroluje je a uloží do data/*.csv.

Při chybě v datech skončí s chybou a nic nepřepíše, takže na webu zůstane poslední dobrá verze.
"""
import csv
import io
import re
import sys
import unicodedata
import urllib.request
from datetime import date
from pathlib import Path

SHEET_ID = "1B7wmYzqCiAJKOaH0mhNs2V6JckTXilKKYkjoXBqTuy0"
SHEETS = {
    # soubor: (gid listu, povinné sloupce)
    "clenove": (1497921185, ["nastroj", "jmeno", "detail", "od", "do", "typ"]),
    "koncerty": (0, ["datum", "cas", "nazev", "misto", "odkaz"]),
    "historie": (1388384838, ["datum", "popis"]),
}
DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def norm(s):
    s = unicodedata.normalize("NFD", s.strip().lower())
    return "".join(c for c in s if not unicodedata.combining(c))


def download(gid):
    url = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=csv&gid={gid}"
    with urllib.request.urlopen(url, timeout=30) as r:
        raw = r.read()
    text = raw.decode("utf-8-sig")
    if text.lstrip().lower().startswith("<!doctype html") or "<html" in text[:200].lower():
        raise RuntimeError("Google vrátil webovou stránku místo CSV. Zkontroluj sdílení tabulky (kdokoli s odkazem může zobrazit).")
    return text


def parse_month(s):
    """Vrací (rok, měsíc) nebo None. Podporuje 15.3.2016, 3/2016, 3.2016, 2016."""
    s = s.strip()
    m = re.fullmatch(r"(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})", s)
    if m:
        d, mo, y = int(m[1]), int(m[2]), int(m[3])
        try:
            date(y, mo, d)
        except ValueError:
            return None
        return (y, mo)
    m = re.fullmatch(r"(\d{1,2})\s*[./]\s*(\d{4})", s)
    if m and 1 <= int(m[1]) <= 12:
        return (int(m[2]), int(m[1]))
    m = re.fullmatch(r"(\d{4})", s)
    if m:
        return (int(m[1]), 1)
    return None


def check_header(name, rows, required):
    if not rows:
        return None, [f"{name}: list je prázdný (chybí hlavička)."]
    head = [norm(h) for h in rows[0]]
    missing = [c for c in required if c not in head]
    if missing:
        return None, [f"{name}: v hlavičce chybí sloupce: {', '.join(missing)}. Nalezeno: {', '.join(head)}"]
    return head, []


def validate_clenove(rows, head):
    errs = []
    idx = {h: i for i, h in enumerate(head)}
    for n, r in enumerate(rows[1:], start=2):
        if not any(c.strip() for c in r):
            continue
        g = lambda k: (r[idx[k]] if idx[k] < len(r) else "").strip()
        where = f"clenove, řádek {n}"
        for k in ("nastroj", "jmeno", "od"):
            if not g(k):
                errs.append(f"{where}: chybí '{k}'.")
        od, do = parse_month(g("od")), parse_month(g("do")) if g("do") else None
        if g("od") and od is None:
            errs.append(f"{where}: neplatné datum v 'od': '{g('od')}' (použij např. 15.3.2016, 3/2016 nebo 2016).")
        if g("do") and do is None:
            errs.append(f"{where}: neplatné datum v 'do': '{g('do')}'.")
        if od and do and od > do:
            errs.append(f"{where}: 'od' ({g('od')}) je později než 'do' ({g('do')}).")
        if norm(g("typ")) not in ("clen", "host"):
            errs.append(f"{where}: 'typ' musí být 'clen' nebo 'host', je '{g('typ')}'.")
    return errs


def validate_koncerty(rows, head):
    errs = []
    idx = {h: i for i, h in enumerate(head)}
    for n, r in enumerate(rows[1:], start=2):
        if not any(c.strip() for c in r):
            continue
        g = lambda k: (r[idx[k]] if idx[k] < len(r) else "").strip()
        where = f"koncerty, řádek {n}"
        m = re.fullmatch(r"(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})", g("datum"))
        try:
            if not m:
                raise ValueError
            date(int(m[3]), int(m[2]), int(m[1]))
        except ValueError:
            errs.append(f"{where}: neplatné 'datum' '{g('datum')}' (použij např. 1.5.2027).")
        if not (g("nazev") or g("misto")):
            errs.append(f"{where}: vyplň aspoň 'nazev' nebo 'misto'.")
        if g("odkaz") and not re.match(r"https?://", g("odkaz"), re.I):
            errs.append(f"{where}: 'odkaz' musí začínat https://, je '{g('odkaz')}'.")
    return errs


def validate_historie(rows, head):
    errs = []
    idx = {h: i for i, h in enumerate(head)}
    for n, r in enumerate(rows[1:], start=2):
        if not any(c.strip() for c in r):
            continue
        g = lambda k: (r[idx[k]] if idx[k] < len(r) else "").strip()
        if not g("datum"):
            # řádek bez data se na webu ignoruje, nejde o chybu
            print(f"::warning::historie, řádek {n}: chybí 'datum', řádek se na webu nezobrazí.")
        elif not g("popis"):
            errs.append(f"historie, řádek {n}: chybí 'popis'.")
    return errs


VALIDATORS = {"clenove": validate_clenove, "koncerty": validate_koncerty, "historie": validate_historie}


def main():
    outputs, errors = {}, []
    for name, (gid, required) in SHEETS.items():
        try:
            text = download(gid)
        except Exception as e:  # síť, sdílení…
            errors.append(f"{name}: stažení se nepovedlo: {e}")
            continue
        rows = list(csv.reader(io.StringIO(text)))
        head, errs = check_header(name, rows, required)
        if not errs:
            errs = VALIDATORS[name](rows, head)
        errors += errs
        outputs[name] = rows

    if errors:
        for e in errors:
            print(f"::error::{e}")
        print(f"\nCelkem chyb: {len(errors)}. Data v repu zůstávají beze změny.", file=sys.stderr)
        return 1

    DATA_DIR.mkdir(exist_ok=True)
    for name, rows in outputs.items():
        buf = io.StringIO()
        w = csv.writer(buf, lineterminator="\n")
        for r in rows:
            if any(c.strip() for c in r):
                w.writerow([c.strip() for c in r])
        (DATA_DIR / f"{name}.csv").write_text(buf.getvalue(), encoding="utf-8", newline="")
        print(f"OK: {name}.csv ({len(rows) - 1} řádků)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
