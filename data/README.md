# Data pro web

Zdrojem dat je **Google Tabulka** s listy `clenove` a `koncerty`:
https://docs.google.com/spreadsheets/d/1B7wmYzqCiAJKOaH0mhNs2V6JckTXilKKYkjoXBqTuy0/edit

Soubory `data/clenove.csv` a `data/koncerty.csv` se z ní stahují **automaticky každou hodinu**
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

Zobrazují se jen koncerty od dneška dál, seřazené podle data.
Staré řádky není nutné mazat. Když nezbude žádný termín, web napíše „termíny právě chystáme“.
