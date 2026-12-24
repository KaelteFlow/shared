# KälteFlow – Shared

Hinweise für Agents, die im Paket `@kaelteflow/shared` arbeiten.

## Kein ausführbarer Programm-Code (wichtig)

`@kaelteflow/shared` wird für Modul-Entwickler veröffentlicht. Hier steht **ausschließlich**, was die Schnittstelle beschreibt – **keine Funktion des Programms**.

Erlaubt:
- Typen, Interfaces, Enums.
- Konstanten: Union-Typ + Array der Werte, Labels, Grenzwerte (z. B. `NAMEPLATE_TEMPLATE_MAX_ZONES`).
- Request-/Response-Typen.
- Dummies: Anschlüsse, die der Core füllt (z. B. `setRefrigerantProvider`), ohne eigene Funktion.

Nicht erlaubt:
- Logik, die etwas für das Programm berechnet, prüft, erkennt, entscheidet oder lädt (z. B. Validierung, Berechnungen, Erkennung von Texten, Termin- oder Besetzungslogik, Zuordnungen).
- Hilfsfunktionen „weil Backend und Frontend sie beide brauchen“.

Die Funktion gehört **ausschließlich in den Core** (`core/backend`, `core/frontend`) **oder in ein Modul**. Brauchen Backend und Frontend dieselbe Logik: jeweils im Core umsetzen (wie die Kältemitteldaten, siehe `core/CLAUDE.md`) oder nur im Backend prüfen und das Frontend die Meldung anzeigen lassen. Das Paket bietet dafür höchstens den Anschluss (Interface + Token/Registry), der Core registriert die Umsetzung beim Start.

**Altbestand:** Einige Dateien enthalten noch Logik aus der Zeit vor dieser Regel (z. B. `validateDynamicValues`/`computeDynamicValues` in `DynamicFields.ts`, `TicketScheduling.ts`, `TicketStaffing.ts`, `TicketAttention.ts`, Qualifikations-Logik, `manufacturerKey`). Diese **nicht erweitern**; wer sie ändert, verschiebt die Logik in den Core (wie die Typenschild-Erkennung, jetzt `core/frontend/src/app/utils/nameplate/`).

## Code-Konventionen

Diese Regeln gelten für jeden neuen und jeden geänderten Code.

### Interfaces

- Interfaces beginnen **immer** mit einem großen `I`, danach folgt der Name in PascalCase.
  - Richtig: `ICustomer`, `IUserContact`, `ICustomerService`
  - Falsch: `Customer`, `CustomerInterface`, `customerService`

### Keine DTOs

- In diesem Projekt werden **keine** DTOs definiert. DTOs gibt es nur im Backend (`backend-sdk`, `core/backend`, Backends der Module).
