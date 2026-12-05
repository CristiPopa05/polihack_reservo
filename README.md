# Reservo

Platformă pentru rezervarea terenurilor de fotbal sintetic din Cluj-Napoca. Aplicațiile web și mobilă folosesc același API.

## Împărțirea lucrului

```text
.
├── .github/workflows/        # Spațiu pentru GitHub Actions
└── src/
    ├── backend/
    │   ├── src/modules/      # API și reguli ale aplicației
    │   ├── db/               # Schema bazei de date și migrări
    │   └── contracts/        # Formatele cererilor și răspunsurilor API
    ├── dashboard/
    │   └── src/features/    # Frontend web
    └── mobile/
        └── src/features/    # Frontend pentru telefon
```

## Modulele MVP

| Modul | Ce intră aici |
| --- | --- |
| `auth` | Conturi, autentificare și roluri |
| `venues` | Catalogul terenurilor, harta, tarifele și configurarea programului |
| `bookings` | Verificarea disponibilității, rezervarea și anularea unui interval |
| `payments` | Plată integrală, cote individuale și confirmări |
| `matches` | Meciuri deschise și ocuparea locurilor libere |
| `waitlist` | Înscrierea în coadă și preluarea unui interval eliberat |
| `competitions` | Feed, publicarea turneelor și înscrieri |
| `admin` | Ecranele de administrare pentru terenuri și organizatori. Operațiunile folosesc modulele API corespunzătoare. |
| `notifications` | Livrarea notificărilor când se eliberează un interval. Modulul se află în API. |

Directoarele au fișiere `.gitkeep` ca să fie vizibile în Git până când echipa adaugă cod. Stack-ul fiecărei aplicații rămâne la alegerea echipei.

## Schema D1

[schema.sql](src/backend/db/schema.sql) conține definițiile tabelelor și indexurilor din baza `sintetic`. Pentru o bază locală nouă, rulează din rădăcina repo-ului comanda de mai jos.

```sh
npx wrangler d1 execute sintetic --local --file=src/backend/db/schema.sql
```
