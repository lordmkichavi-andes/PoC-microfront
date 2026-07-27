import { Route } from '@angular/router';
import { SO_APP_ID } from '@soluciones-oficina/data-access';
import { HomeComponent } from './home/home.component';
import { grupoGuard } from './guards/grupo.guard';

export const appRoutes: Route[] = [
  { path: '', component: HomeComponent },
  {
    path: 'cuentas',
    canActivate: [grupoGuard('ASESOR_CUENTAS')],
    providers: [{ provide: SO_APP_ID, useValue: 'cuentas' }],
    loadChildren: () => import('mf-cuentas/Routes').then((m) => m.remoteRoutes),
  },
  {
    path: 'gestion',
    canActivate: [grupoGuard('GESTION')],
    providers: [{ provide: SO_APP_ID, useValue: 'gestion' }],
    loadChildren: () => import('mf-gestion/Routes').then((m) => m.remoteRoutes),
  },
];
