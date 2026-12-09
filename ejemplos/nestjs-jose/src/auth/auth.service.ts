import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';

@Injectable()
export class AuthService {
  constructor(private config: ConfigService) {}

  private get urlBase() {
    return this.config.get<string>('KEYCLOAK_URL_BASE');
  }

  get redirectUri() {
    return `${this.config.get('HOST')}/auth/callback`;
  }

  /** Genera state + code_verifier (PKCE) y arma la URL de login de Keycloak */
  buildLoginUrl() {
    const state = randomBytes(16).toString('hex');
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.get('KEYCLOAK_CLIENT_ID')!,
      redirect_uri: this.redirectUri,
      scope: 'openid',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return { url: `${this.urlBase}/auth?${params}`, state, codeVerifier };
  }

  /** Cambia el code por los tokens (access_token, id_token, refresh_token) */
  async exchangeCode(code: string, codeVerifier: string) {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: this.config.get('KEYCLOAK_CLIENT_ID')!,
      code,
      redirect_uri: this.redirectUri,
      code_verifier: codeVerifier,
    });
    const secret = this.config.get('KEYCLOAK_CLIENT_SECRET');
    if (secret) body.set('client_secret', secret);

    const response = await fetch(`${this.urlBase}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) throw new UnauthorizedException('Keycloak rechazó el código');
    return response.json() as Promise<{ access_token: string; id_token: string; expires_in: number }>;
  }

  /** URL de logout de Keycloak (cierra también la sesión SSO) */
  buildLogoutUrl(idToken: string | undefined, postLogoutRedirect: string) {
    const params = new URLSearchParams({
      client_id: this.config.get('KEYCLOAK_CLIENT_ID')!,
      post_logout_redirect_uri: postLogoutRedirect,
    });
    if (idToken) params.set('id_token_hint', idToken);
    return `${this.urlBase}/logout?${params}`;
  }
}
