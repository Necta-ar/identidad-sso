import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES } from './decorators';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true; // la ruta no pide roles

    const user = context.switchToHttp().getRequest().user;
    if (user?.roles.some((role: string) => required.includes(role))) return true;

    throw new ForbiddenException('No tenés permisos para acceder a este recurso');
  }
}
