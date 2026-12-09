import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface AuthUser {
  id: string; // sub
  email?: string;
  name?: string;
  roles: string[];
  level: number; // viene del claim validation_level (no de los roles)
}

@Injectable()
export class JwtVerifierService {
  // Descarga las claves públicas de Keycloak y las cachea. Se actualiza sola si cambia el "kid"
  private jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private config: ConfigService) {
    this.jwks = createRemoteJWKSet(
      new URL(`${this.config.get('KEYCLOAK_URL_BASE')}/certs`),
    );
  }

  /** Verifica firma, expiración e issuer. Devuelve el usuario o lanza 401 */
  async verify(token: string): Promise<AuthUser> {
    try {
      const { payload } = await jwtVerify(token, this.jwks, {
        issuer: this.config.get('KEYCLOAK_ISSUER'),
        algorithms: ['RS256'],
      });

      const realmAccess = payload.realm_access as { roles?: string[] } | undefined;

      return {
        id: payload.sub as string,
        email: payload.email as string | undefined,
        name: payload.name as string | undefined,
        roles: realmAccess?.roles ?? [],
        level: Number(payload.validation_level ?? -1),
      };
    } catch (error) {
      throw new UnauthorizedException(`Token inválido: ${(error as Error).message}`);
    }
  }
}
