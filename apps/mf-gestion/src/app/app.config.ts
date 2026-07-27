import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import {
  SO_API_BASE_URL,
  SO_APP_ID,
  codigoResponseInterceptor,
  environment,
} from '@soluciones-oficina/data-access';
import { appRoutes } from './app.routes';

/** Providers usados cuando mf-gestion corre standalone (`nx serve mf-gestion`). */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideHttpClient(withXhr(), withInterceptors([codigoResponseInterceptor])),
    { provide: SO_API_BASE_URL, useValue: environment.apiBaseUrl },
    { provide: SO_APP_ID, useValue: 'gestion' },
  ],
};
