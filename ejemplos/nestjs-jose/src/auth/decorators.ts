import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

/** Ruta sin autenticación */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Ruta que exige alguno de estos roles de realm */
export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles);

/** Inyecta el usuario validado (request.user) en el parámetro */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  return ctx.switchToHttp().getRequest().user;
});
