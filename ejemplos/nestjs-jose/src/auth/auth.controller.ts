import { BadRequestException, Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { Public } from './decorators';
import { JwtVerifierService } from './jwt-verifier.service';

// Cookies httpOnly: JavaScript del navegador no puede leerlas
const cookie = (maxAgeMs: number) => ({ httpOnly: true, sameSite: 'lax' as const, maxAge: maxAgeMs });

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private verifier: JwtVerifierService,
    private config: ConfigService,
  ) {}

  /** 1. Redirige al login de Keycloak */
  @Get('login')
  login(@Res() res: Response) {
    const { url, state, codeVerifier } = this.auth.buildLoginUrl();
    res.cookie('oauth_state', state, cookie(5 * 60 * 1000));
    res.cookie('oauth_verifier', codeVerifier, cookie(5 * 60 * 1000));
    res.redirect(url);
  }

  /** 2. Keycloak vuelve acá con ?code=...&state=... */
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    // Anti-CSRF: el state devuelto debe ser el que guardamos al iniciar el login
    if (!code || !state || state !== req.cookies.oauth_state) {
      throw new BadRequestException('State inválido');
    }

    const tokens = await this.auth.exchangeCode(code, req.cookies.oauth_verifier);

    // Verificamos el token con jose antes de guardarlo
    await this.verifier.verify(tokens.access_token);

    res.clearCookie('oauth_state');
    res.clearCookie('oauth_verifier');
    res.cookie('access_token', tokens.access_token, cookie(tokens.expires_in * 1000));
    res.cookie('id_token', tokens.id_token, cookie(tokens.expires_in * 1000));
    res.redirect('/me');
  }

  /** 3. Borra las cookies y cierra la sesión SSO en Keycloak */
  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    const url = this.auth.buildLogoutUrl(req.cookies.id_token, this.config.get('HOST')!);
    res.clearCookie('access_token');
    res.clearCookie('id_token');
    res.redirect(url);
  }
}
