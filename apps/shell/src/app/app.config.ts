import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import {
  SO_API_BASE_URL,
  SO_APP_ID,
  codigoResponseInterceptor,
  environment,
} from '@soluciones-oficina/data-access';
import { SO_MODULOS } from '@soluciones-oficina/core';
import { appRoutes } from './app.routes';
import { MODULOS_DISPONIBLES } from './config/modulos';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    provideHttpClient(withXhr(), withInterceptors([codigoResponseInterceptor])),
    { provide: SO_API_BASE_URL, useValue: environment.apiBaseUrl },
    { provide: SO_APP_ID, useValue: 'shell' },
    { provide: SO_MODULOS, useValue: MODULOS_DISPONIBLES },
  ],
};
