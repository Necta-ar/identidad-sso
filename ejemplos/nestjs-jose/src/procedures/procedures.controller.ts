import { Controller, ForbiddenException, Get } from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../auth/decorators';
import type { AuthUser } from '../auth/jwt-verifier.service';

// Controlador de ejemplo (equivale a un módulo de negocio como ms-procedure)
@Controller()
export class ProceduresController {
  /** Pública: no requiere token */
  @Public()
  @Get('health')
  health() {
    return { status: 'ok' };
  }

  /** Requiere token válido (cualquier usuario autenticado) */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  /** Requiere token válido + rol "user" */
  @Roles('user')
  @Get('procedures')
  list(@CurrentUser() user: AuthUser) {
    return [{ id: 1, title: 'Trámite de ejemplo', owner: user.id }];
  }

  /** Requiere token válido + rol "admin" */
  @Roles('admin')
  @Get('admin/procedures')
  listAll() {
    return [{ id: 1, title: 'Trámite de ejemplo', owner: 'todos' }];
  }

  /** Requiere token válido + nivel de validación >= 2 (claim validation_level) */
  @Get('procedures/sensitive')
  sensitive(@CurrentUser() user: AuthUser) {
    if (user.level < 2) {
      throw new ForbiddenException('Necesitás validation_level >= 2');
    }
    return { secret: 'dato sensible', level: user.level };
  }
}
