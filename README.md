# Identidad SSO

Ejemplos de integración de autenticación Single Sign-On (SSO) con **Keycloak** (OpenID Connect).

## Ejemplos disponibles

| Ejemplo | Stack | Ubicación | Descripción |
| :--- | :--- | :--- | :--- |
| **HTML + JavaScript** | HTML, CSS, JavaScript vanilla, `http-server` | [`ejemplos/html-js`](./ejemplos/html-js) | Flujo completo de login, intercambio de código por token, consulta de `userinfo` y cierre de sesión con Keycloak. |
| **React + Vite** | React 18, Vite, MUI, React Router | [`ejemplos/react-vite`](./ejemplos/react-vite) | Implementación de ejemplo migrada a React y Vite con manejo de sesión mediante cookies. |

## Configuración general

Antes de ejecutar cualquiera de los ejemplos, actualizá el archivo de configuración correspondiente (`ejemplos/html-js/js/config.js` o `ejemplos/react-vite/src/config.js`) con los valores de tu cliente Keycloak:

- `HOST`: URL donde corre la aplicación cliente (por defecto `http://localhost:3000`).
- `URL_BASE_KEYCLOAK`: URL base OpenID Connect de tu realm (`https://<tu-servidor-keycloak>/realms/<tu-realm>/protocol/openid-connect`).
- `CLIENT_ID`: identificador del cliente configurado en Keycloak.
- `CLIENT_SECRET`: secreto del cliente configurado en Keycloak.

Consultá el `readme.md` de cada carpeta para instrucciones detalladas de instalación, ejecución y endpoints utilizados.

## Licencia

Este repositorio se distribuye bajo la licencia [Apache 2.0](./LICENSE).
