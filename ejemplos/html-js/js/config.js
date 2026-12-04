// config.js

export const HOST = 'http://localhost:3000';
export const URL_BASE_KEYCLOAK = 'https://<tu-servidor-keycloak>/realms/<tu-realm>/protocol/openid-connect';
export const CLIENT_ID = '<tu-client-id>';
export const REDIRECTION_URL = `${HOST}/index.html`;
export const LOGIN_URL = `${HOST}/login.html`;
export const CLIENT_SECRET = '<tu-client-secret>';
export const CERTS = `${URL_BASE_KEYCLOAK}/certs`;
