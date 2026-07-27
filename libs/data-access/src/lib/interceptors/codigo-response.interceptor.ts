import { HttpEvent, HttpHandlerFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ChannelBus } from '@soluciones-oficina/core';
import { Observable, tap } from 'rxjs';
import { SO_APP_ID, SoApiResponse } from '../api/api.service';

/**
 * Patrón de servicios del banco: codigo === "0" es éxito.
 * Cualquier codigo !== "0" dispara la modal única de error vía ChannelBus,
 * publicando en el canal "so.<appId>.error" del MF actual.
 */
export function codigoResponseInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
  const appId = inject(SO_APP_ID);

  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) {
        const body = event.body as SoApiResponse | null;
        if (body && body.codigo !== '0') {
          ChannelBus.publish(`so.${appId}.error`, { codigo: body.codigo, mensaje: body.mensaje });
        }
      }
    })
  );
}
