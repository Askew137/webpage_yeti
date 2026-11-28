# Yeti: web kapely

Webová stránka folkrockové kapely Yeti z Ústí nad Labem. Běží na adrese https://yeti-folkrock.cz
(GitHub Pages, větev `main`, kořen repozitáře).

## Co stránka obsahuje

- **O nás**: krátké představení kapely a nové album.
- **Koncerty**: nadcházející termíny a sbalená sekce „Odehrané koncerty“ s počtem.
- **Členové**: aktuální sestava.
- **Historie kapely**: příběh kapely po letech a časová osa členů podle nástrojů.
- **Patička**: kontaktní e-mail a copyright.

Vzhled vychází z barev loga (`svg/logo_main.svg`). Záhlaví tvoří logo a kopce přes celou šířku
s navigací. Písma (Rye v upravené podobě s českými háčky, Alegreya) jsou uložená přímo v repozitáři, stránka nenačítá nic z cizích serverů.

## Jak se data dostávají na web

Koncerty, časová osa členů i příběh kapely se nepíšou do HTML, ale čtou se z tabulky:

1. Kapela upravuje **Google Tabulku** (listy `clenove`, `koncerty` a `historie`).
2. GitHub Action `Synchronizace dat z Google Tabulky` ji každou hodinu stáhne, zkontroluje
   (formáty dat, hodnoty, odkazy) a uloží do `data/*.csv`. Při chybě se nic nepřepíše.
3. Stránka (`assets/data.js`) CSV načte v prohlížeči a vykreslí časovou osu, seznam koncertů a historii.
   Koncerty z minulosti se samy přesunou do sekce „Odehrané koncerty“.

Podrobný popis sloupců a pravidel je v [`data/README.md`](data/README.md). Soubory `data/*.csv`
se ručně neupravují, přepsala by je synchronizace.

## Struktura repozitáře

| cesta | obsah |
|---|---|
| `index.html` | celá stránka |
| `assets/style.css` | vzhled |
| `assets/data.js` | načtení CSV, časová osa, seznamy koncertů |
| `assets/fonts*`, `assets/*.svg`, `assets/*.jpg` | písma, záhlaví, obal alba |
| `data/` | CSV generovaná ze Google Tabulky |
| `scripts/sync_sheet.py` | stažení a kontrola dat z tabulky |
| `.github/workflows/sync-data.yml` | hodinová synchronizace |
| `svg/logo_main.svg` | původní logo |
| `CNAME` | vlastní doména pro GitHub Pages |

## Lokální náhled

CSV se přes `file://` nenačte, stránku je potřeba spustit přes server:

```
python3 -m http.server 8000
```

a otevřít http://localhost:8000.

## Kontakt

info@yeti-folkrock.cz
