# Data pro web

Web si tyto tabulky načítá sám, stačí upravit CSV a nahrát ho do repa.
Soubory lze otevřít v Excelu, Numbers nebo Google Tabulkách. Ukládej jako **CSV UTF-8**,
oddělovač může být středník nebo čárka.

## clenove.csv: časová osa členů

| sloupec | význam |
|---|---|
| `nastroj` | skupina na ose (Zpěv, Kytara, Akordeon, …). Nová hodnota vytvoří novou skupinu. |
| `jmeno` | jméno člena. Kdo hrál víc nástrojů nebo víc období, má víc řádků. |
| `detail` | upřesnění, např. „kontrabas“ |
| `od` | začátek: `15.3.2016`, `3/2016` nebo jen `2016` |
| `do` | konec ve stejném formátu. **Prázdné = hraje dosud.** |
| `typ` | `clen` (plný pruh) nebo `host` (šrafovaný) |

Pauzy mezi dvěma obdobími stejné osoby ve stejné skupině se vykreslí čárkovaně.

## koncerty.csv: nadcházející koncerty

| sloupec | význam |
|---|---|
| `datum` | `1.5.2027` |
| `cas` | volitelné, např. `19:30` |
| `misto` | název místa |
| `poznamka` | volitelné |
| `odkaz` | volitelné, musí začínat `https://` |

Zobrazují se jen koncerty od dneška dál, seřazené podle data.
Staré řádky není nutné mazat. Když nezbude žádný termín, web napíše „termíny právě chystáme“.
