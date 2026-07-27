import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

export const SO_API_BASE_URL = new InjectionToken<string>('SO_API_BASE_URL');
/** Prefijo del MF actual para canales del ChannelBus, ej. "cuentas", "gestion", "shell". */
export const SO_APP_ID = new InjectionToken<string>('SO_APP_ID');

export interface SoApiResponse<T = unknown> {
  codigo: '0' | '99' | string;
  mensaje: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(
    private readonly http: HttpClient,
    @Inject(SO_API_BASE_URL) private readonly baseUrl: string
  ) {}

  get<T>(path: string): Observable<SoApiResponse<T>> {
    return this.http.get<SoApiResponse<T>>(`${this.baseUrl}${path}`);
  }

  post<T>(path: string, body: unknown): Observable<SoApiResponse<T>> {
    return this.http.post<SoApiResponse<T>>(`${this.baseUrl}${path}`, body);
  }
}
