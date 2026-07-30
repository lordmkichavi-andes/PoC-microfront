import { Route } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { SO_APP_ID } from '@soluciones-oficina/data-access';
import { HomeComponent } from './home/home.component';
import { grupoGuard } from './guards/grupo.guard';
import { LegadoHostComponent } from './legado/legado-host.component';

export const appRoutes: Route[] = [
  { path: '', component: HomeComponent },
  {
    path: 'cuentas',
    canActivate: [grupoGuard('ASESOR_CUENTAS')],
    providers: [{ provide: SO_APP_ID, useValue: 'cuentas' }],
    loadChildren: () =>
      loadRemoteModule('mf-cuentas', './Routes')
        .then((m) => m.remoteRoutes)
        .catch((err) => {
          console.error('Unable to load remote routes for mf-cuentas', err);
          return [];
        }),
  },
  {
    path: 'gestion',
    canActivate: [grupoGuard('GESTION')],
    providers: [{ provide: SO_APP_ID, useValue: 'gestion' }],
    loadChildren: () =>
      loadRemoteModule('mf-gestion', './Routes')
        .then((m) => m.remoteRoutes)
        .catch((err) => {
          console.error('Unable to load remote routes for mf-gestion', err);
          return [];
        }),
  },
  {
    path: 'legado',
    canActivate: [grupoGuard('ASESOR_CUENTAS')],
    providers: [{ provide: SO_APP_ID, useValue: 'legado' }],
    component: LegadoHostComponent,
  },
];
