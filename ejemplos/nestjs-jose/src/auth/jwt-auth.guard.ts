import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from './decorators';
import { JwtVerifierService } from './jwt-verifier.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private verifier: JwtVerifierService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Si la ruta es @Public(), pasa sin token
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 2. Busca el token: header Bearer (APIs) o cookie (navegador)
    const request = context.switchToHttp().getRequest();
    const bearer = request.headers.authorization?.replace('Bearer ', '');
    const token = bearer ?? request.cookies?.access_token;
    if (!token) throw new UnauthorizedException('Token no proporcionado');

    // 3. Valida con jose y deja el usuario disponible en request.user
    request.user = await this.verifier.verify(token);
    return true;
  }
}
