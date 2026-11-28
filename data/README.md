# Data pro web

Zdrojem dat je **Google Tabulka** s listy `clenove`, `koncerty` a `historie`:
https://docs.google.com/spreadsheets/d/1B7wmYzqCiAJKOaH0mhNs2V6JckTXilKKYkjoXBqTuy0/edit

Soubory `data/clenove.csv`, `data/koncerty.csv` a `data/historie.csv` se z ní stahují **automaticky každou hodinu**
(GitHub Action `Synchronizace dat z Google Tabulky`). Ručně se **needitují**, přepsaly by se.
Spustit stažení hned jde v záložce **Actions → Synchronizace dat → Run workflow**.
Před uložením se data zkontrolují. Při chybě (např. špatné datum) se nic nepřepíše, web zůstane
v poslední dobré verzi a v Actions je vidět, kde je chyba.

První řádek každého listu (hlavička) neměň.

## List `clenove`: časová osa členů

| sloupec | význam |
|---|---|
| `nastroj` | skupina na ose (Zpěv, Kytara, Akordeon, …). Nová hodnota vytvoří novou skupinu. |
| `jmeno` | jméno člena. Kdo hrál víc nástrojů nebo víc období, má víc řádků. |
| `detail` | upřesnění, např. „kontrabas“ |
| `od` | začátek: `15.3.2016`, `3/2016` nebo jen `2016` |
| `do` | konec ve stejném formátu. **Prázdné = hraje dosud.** |
| `typ` | `clen` (plný pruh) nebo `host` (šrafovaný) |

Pauzy mezi dvěma obdobími stejné osoby ve stejné skupině se vykreslí čárkovaně.

## List `koncerty`: nadcházející koncerty

| sloupec | význam |
|---|---|
| `datum` | `1.5.2027` |
| `cas` | volitelné, např. `19:30` |
| `nazev` | název akce (nebo vyplň jen `misto`) |
| `misto` | místo konání |
| `odkaz` | volitelné, musí začínat `https://`. Z místa se pak stane proklik. |

Koncerty od dneška dál se ukazují v „Nadcházejících termínech“ (od nejbližšího). Starší se automaticky
přesunou do sbalené šedé sekce „Odehrané koncerty“ (od nejnovějších, seskupené po letech, odkazy zůstávají).
Staré řádky proto **nemaž**, jsou archivem. Když nezbude žádný nadcházející termín, web napíše „termíny právě chystáme“.

## List `historie`: příběh kapely

| sloupec | význam |
|---|---|
| `datum` | libovolný text, ukáže se jako nadpis události, např. `15. 3. 2016`, `2016–2017` nebo `Jaro 2026` |
| `popis` | text události (prostý text, bez formátování) |

Události se na webu zobrazují v pořadí řádků shora dolů (nejstarší nahoře), barvy se střídají samy.
Pořadí tedy řiď řazením řádků v tabulce.

Řádek bez `datum` se na webu nezobrazí (skript ho přeskočí a jen upozorní). Řádek s datem a bez popisu je chyba.
