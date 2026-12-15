# KälteFlow – Shared

Hinweise für Agents, die im Paket `@kaelteflow/shared` arbeiten.

## Code-Konventionen

Diese Regeln gelten für jeden neuen und jeden geänderten Code.

### Interfaces

- Interfaces beginnen **immer** mit einem großen `I`, danach folgt der Name in PascalCase.
  - Richtig: `ICustomer`, `IUserContact`, `ICustomerService`
  - Falsch: `Customer`, `CustomerInterface`, `customerService`

### Keine DTOs

- In diesem Projekt werden **keine** DTOs definiert. DTOs gibt es nur im Backend (`backend-sdk`, `core/backend`, Backends der Module).
