import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from '@soluciones-oficina/core';

export function grupoGuard(grupoRequerido: string): CanActivateFn {
  return () => {
    const session = inject(SessionStore);
    const router = inject(Router);
    return session.tieneGrupo(grupoRequerido) ? true : router.parseUrl('/');
  };
}
