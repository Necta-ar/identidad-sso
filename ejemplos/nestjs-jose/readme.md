# Identidad SSO - Ejemplo NestJS + jose

Backend NestJS que cumple dos roles:

1. **Hace el login** contra Keycloak (Authorization Code + PKCE) y guarda el token en una cookie `httpOnly` (patrón *Backend for Frontend*).
2. **Protege una API**: valida cada token con [`jose`](https://github.com/panva/jose) contra las claves públicas (JWKS) de Keycloak.

Está pensado para leerse fácil: sin capas de clean architecture, solo carpetas por responsabilidad.

## Requisitos

- Keycloak con un cliente que tenga `Standard flow` habilitado y `Valid redirect URIs` = `http://localhost:3001/auth/callback` (y `Valid post logout redirect URIs` = `http://localhost:3001`).
- Node.js >= 22.12 (jose v6 es ESM y se carga desde CommonJS con `require(esm)`).

## Cómo correrlo

```bash
cp .env.example .env   # completar con los datos de tu Keycloak
npm install
npm run start:dev
```

Abrí `http://localhost:3001/auth/login`. Al terminar el login se redirige a `/me`.

## Variables de entorno

| Variable | Descripción |
| :--- | :--- |
| `PORT` | Puerto del backend (3001). |
| `HOST` | URL pública del backend, para armar el `redirect_uri`. |
| `KEYCLOAK_URL_BASE` | `https://<keycloak>/realms/<realm>/protocol/openid-connect` |
| `KEYCLOAK_ISSUER` | `https://<keycloak>/realms/<realm>` (jose lo compara con el claim `iss`). |
| `KEYCLOAK_CLIENT_ID` | Cliente configurado en Keycloak. |
| `KEYCLOAK_CLIENT_SECRET` | Opcional, solo si el cliente es *confidential*. |

## Estructura

```
src/
├── main.ts                       # arranque + cookie-parser
├── app.module.ts                 # registra los guards globales
├── auth/
│   ├── auth.controller.ts        # /auth/login, /auth/callback, /auth/logout
│   ├── auth.service.ts           # PKCE, URL de login, intercambio code→token, logout
│   ├── jwt-verifier.service.ts   # ★ validación del token con jose
│   ├── jwt-auth.guard.ts         # ¿trae token válido?
│   ├── roles.guard.ts            # ¿tiene el rol requerido?
│   └── decorators.ts             # @Public, @Roles, @CurrentUser
└── procedures/
    └── procedures.controller.ts  # rutas de ejemplo (estilo ms-procedure)
```

## Cómo funciona jose

`JwtVerifierService` usa solo dos funciones:

- `createRemoteJWKSet(url)`: descarga y cachea las claves públicas de `${KEYCLOAK_URL_BASE}/certs`. Si llega un token con un `kid` nuevo (rotación de claves), vuelve a descargarlas.
- `jwtVerify(token, jwks, { issuer, algorithms })`: verifica la firma RS256, la expiración (`exp`) y el emisor (`iss`). Si algo falla lanza una excepción, que se convierte en `401`.

```ts
const { payload } = await jwtVerify(token, this.jwks, {
  issuer: process.env.KEYCLOAK_ISSUER,
  algorithms: ['RS256'],
});
```

Del `payload` se arma el usuario (`request.user`): `sub`, `email`, `name`, roles (`realm_access.roles`) y nivel (`validation_level`).

## Endpoints

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| GET | `/auth/login` | Público | Redirige a Keycloak (genera `state` y PKCE). |
| GET | `/auth/callback` | Público | Recibe `code` y `state`, obtiene los tokens, los valida y setea las cookies. |
| GET | `/auth/logout` | Público | Borra cookies y cierra la sesión SSO en Keycloak. |
| GET | `/health` | Público | Estado del servicio. |
| GET | `/me` | Token válido | Usuario autenticado. |
| GET | `/procedures` | Rol `user` | Lista de trámites del usuario. |
| GET | `/admin/procedures` | Rol `admin` | Lista de todos los trámites. |
| GET | `/procedures/sensitive` | `validation_level >= 2` | Ejemplo de control por nivel de validación. |

Para consumirlo desde una API (sin cookies): `Authorization: Bearer <access_token>`.

## Diagrama de secuencia

### Login (Authorization Code + PKCE)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario (navegador)
    participant B as Backend NestJS
    participant K as Keycloak

    U->>B: GET /auth/login
    Note over B: Genera state y code_verifier,<br/>calcula code_challenge = SHA256(verifier)
    B-->>U: Set-Cookie oauth_state + oauth_verifier<br/>302 → Keycloak /auth?code_challenge=...
    U->>K: GET /auth (login del usuario)
    K-->>U: 302 → /auth/callback?code=...&state=...
    U->>B: GET /auth/callback?code&state
    Note over B: Compara state con la cookie (anti-CSRF)
    B->>K: POST /token (code + code_verifier)
    K-->>B: access_token, id_token
    B->>K: GET /certs (JWKS, solo si no está en caché)
    K-->>B: Claves públicas
    Note over B: jose: jwtVerify(access_token)
    B-->>U: Set-Cookie access_token (httpOnly)<br/>302 → /me
```

### Request protegido (validación con jose)

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente (cookie o Bearer)
    participant G as JwtAuthGuard
    participant V as JwtVerifierService (jose)
    participant R as RolesGuard
    participant H as Controller (ej. /procedures)

    C->>G: GET /procedures (access_token)
    alt Ruta @Public()
        G->>H: Continúa sin token
    else Ruta protegida
        G->>G: Extrae token (header Bearer o cookie)
        alt Sin token
            G-->>C: 401 Token no proporcionado
        end
        G->>V: verify(token)
        Note over V: createRemoteJWKSet (claves en caché)<br/>jwtVerify: firma RS256 + exp + iss
        alt Token inválido o vencido
            V-->>G: Error
            G-->>C: 401 Token inválido
        else Token válido
            V-->>G: AuthUser (sub, roles, level)
            G->>R: request.user
            alt Rol requerido ausente
                R-->>C: 403 Sin permisos
            else Rol correcto
                R->>H: canActivate = true
                H-->>C: 200 respuesta
            end
        end
    end
```

## Referencia

Basado en el módulo de autenticación de `ms-procedure` (`KeycloakJoseVerifierService`), simplificado.
