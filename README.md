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

## Backend integrat: D1 și autentificare

Workerul comun din `src/backend/src/index.mjs` folosește bindingul `DB` al lui Cristi către baza `sintetic`. Păstrează `GET /health` și `GET /api/venues` și expune autentificarea la `/api/auth/*`. Prefixul `/auth/*` rămâne disponibil pentru compatibilitate.

Din rădăcina proiectului, cu Node.js >= 22:

```sh
npm ci
# Următoarele două comenzi: o singură dată pe o bază LOCALĂ goală.
npm run db:local
npm run db:local:auth
npm run dev
```

API local: `http://localhost:8787`. Poți copia `.dev.vars.example` în `.dev.vars` și completa Client ID-urile Google/Apple și originile frontendului. Email/parolă funcționează local fără configurarea furnizorilor OAuth. `/health` verifică serverul; `/api/venues` verifică și accesul la baza D1.

```sh
npm run typecheck
npm test
npm run build
```

`build` este un dry-run și nu publică Workerul. Testele pornesc Workerul comun în Miniflare cu schema din `src/backend/db/schema.sql` și SQL-ul auth propus. Dependențele se instalează prin workspace-ul npm și lockfile-ul din rădăcină.

Schema comună rămâne gestionată de Cristi. Fișierul `src/backend/src/modules/auth/migrations/0001_auth.sql` este propunerea pentru tabelele auth; nu modifică `users`. Cristi îl integrează în migrările echipei înainte de folosirea auth în cloud. Nu reaplica schema completă peste baza remote existentă. Această integrare nu aplică migrări remote și nu publică pe Cloudflare.

Contractul API și detaliile pentru Google/Apple sunt în [documentația auth](src/backend/src/modules/auth/README.md).
