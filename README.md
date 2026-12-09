# Identidad SSO

Ejemplos de integración de autenticación Single Sign-On (SSO) con **Keycloak** (OpenID Connect).

## Ejemplos disponibles

| Ejemplo | Stack | Ubicación | Descripción |
| :--- | :--- | :--- | :--- |
| **HTML + JavaScript** | HTML, CSS, JavaScript vanilla, `http-server` | [`ejemplos/html-js`](./ejemplos/html-js) | Flujo completo de login, intercambio de código por token, consulta de `userinfo` y cierre de sesión con Keycloak. |
| **NestJS + jose** | NestJS 11, jose, TypeScript | [`ejemplos/nestjs-jose`](./ejemplos/nestjs-jose) | Backend que hace el login (Authorization Code + PKCE, token en cookie `httpOnly`) y protege una API validando los JWT con `jose` contra el JWKS de Keycloak, con guards de roles y nivel de validación. |
| **React + Vite** | React 18, Vite, MUI, React Router | [`ejemplos/react-vite`](./ejemplos/react-vite) | Implementación de ejemplo migrada a React y Vite con manejo de sesión mediante cookies. |

## Flujo de autenticación

Todos los ejemplos usan el flujo **Authorization Code** de OpenID Connect. Los ejemplos de frontend hacen el intercambio por su cuenta; en el ejemplo NestJS lo hace el backend, que además valida cada token recibido.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant A as Aplicación cliente
    participant K as Keycloak
    participant API as API protegida

    U->>A: Abre la aplicación / pide iniciar sesión
    A-->>U: Redirige a Keycloak /auth (client_id, redirect_uri, scope=openid)
    U->>K: Ingresa sus credenciales
    K-->>U: Redirige a redirect_uri?code=...
    U->>A: Entrega el code
    A->>K: POST /token (code, client_id, secret o code_verifier)
    K-->>A: access_token, id_token, refresh_token
    A->>API: Request con Authorization: Bearer access_token
    API->>K: GET /certs (JWKS, cacheado)
    K-->>API: Claves públicas
    Note over API: Verifica firma, exp e iss del JWT
    API-->>A: 200 con datos (o 401 / 403)
    U->>A: Cerrar sesión
    A-->>K: Redirige a /logout
```

## Configuración general

Antes de ejecutar cualquiera de los ejemplos, actualizá el archivo de configuración correspondiente (`ejemplos/html-js/js/config.js`, `ejemplos/react-vite/src/config.js` o `ejemplos/nestjs-jose/.env`, a partir de `.env.example`) con los valores de tu cliente Keycloak:

- `HOST`: URL donde corre la aplicación cliente (por defecto `http://localhost:3000`).
- `URL_BASE_KEYCLOAK`: URL base OpenID Connect de tu realm (`https://<tu-servidor-keycloak>/realms/<tu-realm>/protocol/openid-connect`).
- `CLIENT_ID`: identificador del cliente configurado en Keycloak.
- `CLIENT_SECRET`: secreto del cliente configurado en Keycloak.

Consultá el `readme.md` de cada carpeta para instrucciones detalladas de instalación, ejecución y endpoints utilizados.

## Licencia

Este repositorio se distribuye bajo la licencia [Apache 2.0](./LICENSE).
