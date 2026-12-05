# Reservo auth — Workers + D1

Modul pentru email/parolă, Google și Apple, adaptat la schema D1 `sintetic` a lui Cristi. Codul, dependențele, testele și migrarea sunt în acest director. Nu modifică modulele `bookings`, `venues`, frontendul sau directorul comun `db`.

## Pornire locală

Ai nevoie de Node.js >= 22. Copiază `.dev.vars.example` din rădăcina proiectului în `.dev.vars` acolo și completează ID-urile OAuth, apoi:

```sh
# Din rădăcina proiectului:
npm ci
# O singură dată, pe o bază locală goală:
npm run db:local
npm run db:local:auth
npm run dev
```

API comun: `http://localhost:8787/api/auth`; alias compatibil: `/auth`. Email/parolă funcționează local fără cont Google/Apple configurat. Providerii fără ID-uri configurate întorc `503 PROVIDER_NOT_CONFIGURED`.

```sh
curl http://localhost:8787/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"andrei@example.com","password":"Parola-sigura-2026","name":"Andrei"}'

curl http://localhost:8787/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"andrei@example.com","password":"Parola-sigura-2026"}'

# Înlocuiește ACCESS_TOKEN cu accessToken din răspuns.
curl http://localhost:8787/auth/me -H 'Authorization: Bearer ACCESS_TOKEN'
curl -X POST http://localhost:8787/auth/logout -H 'Authorization: Bearer ACCESS_TOKEN'
```

## Contract pentru frontend și mobil

Requesturile cu date folosesc `Content-Type: application/json`. Toate răspunsurile au `Cache-Control: no-store`. Nu folosim cookie-uri de sesiune; frontendul trimite explicit `Authorization: Bearer <accessToken>`.

| Metodă | Rută | Body / autentificare | Succes |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{email, password, name}` | 201, sesiune |
| POST | `/auth/login` | `{email, password}` | 200, sesiune |
| POST | `/auth/oauth/challenge` | `{provider: "google" \| "apple"}` | 200, challenge |
| POST | `/auth/google` | `{challengeId, idToken, name?}` | 201 cont nou / 200 cont existent, sesiune |
| POST | `/auth/apple` | `{challengeId, idToken, name?}` | 201 / 200, sesiune |
| GET | `/auth/me` | Bearer token | 200, `{user}` |
| POST | `/auth/logout` | Bearer token | 204, revocă sesiunea curentă |
| POST | `/auth/logout-all` | Bearer token | 204, revocă toate sesiunile utilizatorului |

Sesiune:

```json
{
  "user": {
    "id": "uuid",
    "email": "andrei@example.com",
    "name": "Andrei",
    "emailVerified": false,
    "role": "player",
    "createdAt": "2026-12-05T12:00:00.000Z"
  },
  "accessToken": "token-opac-hex-64-caractere",
  "tokenType": "Bearer",
  "expiresIn": 604800,
  "expiresAt": "2026-12-12T12:00:00.000Z"
}
```

Parola: 12–128 caractere, fără eliminarea spațiilor. Nume: 1–80 caractere. Emailul este normalizat cu trim + lowercase. Clientul nu poate alege rolul; conturile noi sunt `player`. Câmpul `emailVerified` este `false` pentru email/parolă: acest modul nu trimite emailuri de confirmare sau resetare a parolei.

Erori:

```json
{"error":{"code":"INVALID_CREDENTIALS","message":"Email sau parolă incorectă."}}
```

| Status | Coduri principale |
| --- | --- |
| 400 | `INVALID_EMAIL`, `INVALID_PASSWORD`, `INVALID_NAME`, `INVALID_JSON`, `INVALID_PROVIDER`, `INVALID_OAUTH_REQUEST` |
| 401 | `INVALID_CREDENTIALS`, `UNAUTHORIZED`, `INVALID_ID_TOKEN`, `INVALID_CHALLENGE`, `INVALID_NONCE`, `VERIFIED_EMAIL_REQUIRED` |
| 403 | `ORIGIN_NOT_ALLOWED`, `PREFLIGHT_NOT_ALLOWED` |
| 409 | `EMAIL_IN_USE`, `ACCOUNT_LINK_REQUIRED`, `ACCOUNT_EXISTS` |
| 413 / 415 | `BODY_TOO_LARGE` / `JSON_REQUIRED` |
| 429 | `RATE_LIMITED` și `Retry-After: 900` |
| 503 | `PROVIDER_NOT_CONFIGURED`, `AUTH_BUSY` (reîncearcă după 2 secunde) |

După expirarea sesiunii, utilizatorul se autentifică din nou. Tokenurile sunt valabile 7 zile și sunt revocabile imediat. Frontendul demo păstrează tokenul în `sessionStorage` pentru fila curentă și verifică identitatea cu `/api/auth/me` la refresh; profilul nu este acceptat din date locale neverificate. Când stocarea browserului este dezactivată, clientul folosește memoria. Nu trimite tokenul în URL și nu îl scrie în loguri.

## Google și Apple

Acesta este un API de verificare a **ID tokenurilor obținute prin SDK-ul furnizorului**, pentru web/mobil. Nu are rute de redirect/callback sau schimb de authorization code. Frontendul trebuie să integreze Google Identity Services / Sign in with Apple. Nu trimite aici access tokenuri Google sau tokenuri decodate manual.

1. Cere `POST /auth/oauth/challenge` cu providerul dorit. Primești `{challengeId, nonce, appleNonce, expiresIn: 300}`.
2. Începe autentificarea SDK cu acel nonce și cere scope-urile `email` și `name`/`profile`.
3. Pentru Google și Apple web, trimite `nonce` în cererea SDK. Pentru Apple nativ, trimite `appleNonce` (SHA-256 hex al nonce-ului brut), conform convenției SDK-ului utilizat. Backendul acceptă nonce-ul brut și, numai pentru Apple, varianta hash.
4. Trimite ID tokenul primit de la SDK la `/auth/google` sau `/auth/apple`, împreună cu `challengeId`. Apple transmite numele separat la prima autorizare; trimite-l opțional în `name`. Nu folosi numele ca date HTML de încredere.
5. Folosește tokenul Reservo din răspuns pentru restul API-ului. Challenge-ul poate fi utilizat o singură dată; la orice reluare începe cu unul nou.

În Google Cloud configurează aplicațiile OAuth și originile autorizate, apoi pune Client ID-urile permise în `GOOGLE_CLIENT_IDS`, separate prin virgulă. În Apple Developer activează Sign in with Apple și configurează Bundle ID/Services ID, domeniile și return URL-urile necesare SDK-ului; pune audiențele în `APPLE_CLIENT_IDS`. Include doar ID-urile aplicațiilor Reservo. Nu sunt necesare client secrets pentru acest flux de verificare ID token.

Verificăm semnătura cu cheile publice JWKS ale furnizorului, algoritmul, issuer, audience, expirarea, vechimea tokenului și nonce-ul. Identitatea stabilă este `(provider, subject)`, inclusiv când Apple folosește un email privat. La prima autentificare este necesar un email verificat de furnizor.

Nu asociem automat conturi doar fiindcă au același email. Dacă emailul este deja înregistrat prin altă metodă, răspunsul este `409 ACCOUNT_LINK_REQUIRED`; utilizatorul folosește metoda inițială. Asocierea explicită a metodelor și recuperarea parolei pot fi adăugate ulterior.

## Integrare pentru Cipi / ceilalți colegi backend

Integrarea este deja implementată în `src/backend/src/index.mjs`, folosind `env.DB`. Prefixul public este `/api/auth`, cu rescriere internă către `/auth`. `/health` și `/api/venues` ale colegului rămân disponibile. Exemplul de mai jos arată mappingul pentru alte integrări:

```ts
import { handleAuth, requireAuth, cleanupExpiredAuth } from './modules/auth/src/index';

// Dacă Workerul principal folosește env.DB, construiește bindingul pentru modul:
const authEnv = { ...env, AUTH_DB: env.DB }; // DB trebuie să fie legat la sintetic.

if (new URL(request.url).pathname.startsWith('/auth/')) {
  return handleAuth(request, authEnv);
}

// În handlers pentru rezervări/plăți etc.:
const user = await requireAuth(request, authEnv);
// Folosește user.id și verifică rolul/proprietarul resursei pe server.
// requireAuth aruncă AuthError cu status/code; tratează-l în handlerul global.

// În scheduled handlerul Workerului principal:
await cleanupExpiredAuth(authEnv);
```

Rulează `npm ci` din rădăcina proiectului; workspace-ul npm instalează dependențele modulului și Wrangler, folosind lockfile-ul comun. Exporturile TypeScript sunt folosite direct de bundlerul Wrangler. Copiază configurația de origini și audiențe în Workerul principal. Hashingul scrypt necesită buget CPU de Workers Paid; configurarea standalone alocă 30 secunde/request. Configurația nu creează un abonament.

Frontendul poate folosi direct `/api/auth`; Workerul comun face deja rescrierea către `/auth`. Configurează `ALLOWED_ORIGINS` cu originile exacte web, fără slash la final. Cererile native fără `Origin` sunt acceptate; cele web cu o origine necunoscută sunt respinse. CORS nu înlocuiește autentificarea.

## Integrare DB pentru Cristi

Verificat în Cloudflare la 2026-12-05: baza `sintetic` are tabelul `users`, cu `full_name` și rolurile `player`, `admin`, `superadmin`. Rezervările, membrii organizațiilor și listele de așteptare folosesc deja `users.id`. Codul auth folosește direct aceste identități. API-ul continuă să returneze câmpul `user.name`, mapat din `users.full_name`, pentru compatibilitate cu frontendul.

Parolele și starea verificării emailului sunt în `auth_credentials`, separat de profilul comun. Înregistrarea creează atomic un rând în `users` și unul în `auth_credentials`. Înregistrarea Google/Apple adaugă și identitatea în aceeași tranzacție D1. Nu se recreează sau modifică tabelul `users` și nu se creează un al doilea tabel de utilizatori.

`migrations/0001_auth.sql` este **propunerea locală pentru Cristi**, responsabilul schemei și migrărilor. Nu a fost aplicată pe cloud. Înlocuiește versiunea inițială nepublicată a modulului; nu o reaplica peste o bază locală care a folosit vechiul `auth_users`. Folosește o bază locală nouă pentru această versiune. Baza cloud inspectată nu avea tabelele auth.

| Tabel propus | Rol |
| --- | --- |
| `auth_credentials` | `user_id` → `users.id`, hash parolă și email verificat |
| `auth_identities` | `(provider, subject)` → `users.id` |
| `auth_sessions` | Hash token, expirare și `user_id` → `users.id` |
| `auth_oauth_challenges` | Nonce hash, provider și expirare |
| `auth_rate_limits` | Contoare atomice pentru limitarea încercărilor |

Cristi integrează SQL-ul în sistemul comun de migrări sub un nume unic și îl aplică o singură dată. Comanda automată `db:remote` a fost eliminată din acest modul pentru a păstra migrările în responsabilitatea lui. Până când există tabelele auth în cloud, autentificarea remote nu este gata de utilizare.

Conturile deja existente în `users`, fără credentials, nu primesc automat parolă sau identitate Google/Apple pe baza emailului. Orice provisionare pentru acestea necesită un flux de verificare separat; `register` întoarce conflict, iar `login` nu acceptă parole pentru conturi fără hash. Rolurile se citesc din `users` la fiecare verificare de sesiune. Conturile noi primesc mereu `player`.

Compararea emailurilor existente se face fără diferență între litere mari/mici; conturile noi sunt scrise cu lowercase. Schema comună are momentan `UNIQUE(email)` cu collation implicită. Cristi trebuie să păstreze normalizarea și pentru celelalte module care creează/modifică emailuri și să decidă un index unic fără diferență de caz după verificarea eventualelor duplicate. Modulul auth nu schimbă indexurile lui.

### Binding și Worker

Configurația comună din `/wrangler.jsonc` și configurația standalone a modulului indică aceeași bază:

- `database_name`: `sintetic`
- `database_id`: `8de0d16e-b840-4059-a946-24c2dea26270`
- binding în Workerul comun: `DB`, mapat intern la `AUTH_DB` pentru modul

Fișierele colegului sunt aduse din `origin/main`, commit `1224c8f1cf6b08131fc014451577315fce5d2cc2`: `wrangler.jsonc`, `src/backend/src/index.mjs` și `src/backend/db/schema.sql`. Configurația sa are deja bindingul `DB`; integrarea locală folosește acest binding și păstrează numele `polihack-reservo`. Nu am publicat Workerul și nu am schimbat setările din dashboard. Configurația standalone `reservo-auth` rămâne doar ca opțiune pentru dezvoltarea modulului separat.

Testele și pornirea bazei locale folosesc direct `src/backend/db/schema.sql` din Git. Snapshotul duplicat din `test/fixtures` a fost eliminat. Nu sunt incluse date din cloud. Din rădăcină rulează `npm run db:local` și `npm run db:local:auth` o singură dată, pe o bază locală goală. Pentru modulul standalone, comenzile locale echivalente sunt `db:local:base` și `db:local`, rulate în directorul modulului. Cele două configurații păstrează starea locală în propriul director `.wrangler`.

Workerul standalone curăță zilnic sesiunile, challenge-urile și rate limiturile expirate la 03:00 UTC. Workerul comun apelează deja `cleanupExpiredAuth` din handlerul scheduled și are cron zilnic configurat. Timestamps în DB: Unix secunde; în răspunsuri: ISO 8601 UTC.

## Lucru fără suprapuneri în Git

Fișierele colegului din `main` sunt baza integrării. Branch-ul remote `backend` era încă la structura inițială la verificare. Modificările auth se integrează pe un branch separat; nu publica peste branch-ul colegului și nu aplica migrări remote din acest modul. Cristi gestionează în continuare schema comună și migrarea cloud.

## Verificare

```sh
npm run typecheck
npm test
npm audit
```

Testele rulează Workerul în Miniflare/workerd cu o bază D1 locală pe structura lui Cristi și ID tokenuri RSA semnate pentru teste. Verifică și legătura directă dintre utilizatorii auth și cheia externă din `bookings`, păstrarea structurii `users`, conturile existente și rollbackul tranzacțiilor. Sunt simulate doar endpointurile JWKS ale Google/Apple; nu se accesează conturi reale și nu se modifică D1 din cloud. Autentificarea cu conturi reale necesită configurarea aplicațiilor OAuth și o verificare finală prin frontend/SDK.

Referințe: [Cloudflare D1](https://developers.cloudflare.com/d1/worker-api/), [Google backend token verification](https://developers.google.com/identity/sign-in/web/backend-auth), [Sign in with Apple](https://developer.apple.com/documentation/signinwithapple/verifying-a-user), [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
