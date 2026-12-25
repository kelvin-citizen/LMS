import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { CurrentUser, Permission, Role } from '../../types/auth';

/** Areas of the admin portal a role can be given (Settings › Roles & access). Admin has them all. */
export const PERMISSIONS = [
  'students', // students, guardians, classes, admissions
  'staff',
  'attendance',
  'results', // results, report cards
  'lesson_plan_approval',
  'fees',
  'messages', // messages, announcements
  'news', // website news, term events
  'settings',
] as const;

/** Roles that can open the admin portal at all. Teachers use the staff portal. */
export const ADMIN_PORTAL_ROLES: Role[] = ['admin', 'head_teacher', 'accountant'];

/** Route needs no sign-in (login, public website endpoints, health). */
export const Public = Reflector.createDecorator<true>({ transform: () => true });
/** Route needs this admin-portal permission. Implies an admin-portal role. */
export const RequirePermission = Reflector.createDecorator<Permission>();
/** Route needs any admin-portal role, e.g. the dashboard and search. */
export const AdminPortal = Reflector.createDecorator<true>({ transform: () => true });

/** The signed-in user: `@User() user: CurrentUser`. */
export const User = createParamDecorator((_: unknown, ctx: ExecutionContext): CurrentUser => {
  return ctx.switchToHttp().getRequest().user;
});
