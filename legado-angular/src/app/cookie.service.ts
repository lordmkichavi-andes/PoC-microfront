import { Injectable } from '@angular/core';

/**
 * Cookies simples (document.cookie) al estilo de apps Angular 6.
 * Prefijo so_legado_* para validarlas desde el shell en localhost.
 */
@Injectable()
export class CookieService {
  readonly prefix = 'so_legado_';

  set(name: string, value: string, days: number = 1): void {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    // Path=/ y sin HttpOnly → visibles en JS del iframe y del shell (mismo host localhost).
    document.cookie =
      encodeURIComponent(name) +
      '=' +
      encodeURIComponent(value) +
      '; expires=' +
      expires.toUTCString() +
      '; path=/; SameSite=Lax';
  }

  get(name: string): string | null {
    const target = encodeURIComponent(name) + '=';
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(target) === 0) {
        return decodeURIComponent(parts[i].substring(target.length));
      }
    }
    return null;
  }

  getAll(): { [key: string]: string } {
    const out: { [key: string]: string } = {};
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (let i = 0; i < parts.length; i++) {
      const eq = parts[i].indexOf('=');
      if (eq < 0) {
        continue;
      }
      const key = decodeURIComponent(parts[i].substring(0, eq));
      const val = decodeURIComponent(parts[i].substring(eq + 1));
      out[key] = val;
    }
    return out;
  }

  getLegadoCookies(): { [key: string]: string } {
    const all = this.getAll();
    const out: { [key: string]: string } = {};
    Object.keys(all).forEach((key) => {
      if (key.indexOf(this.prefix) === 0) {
        out[key] = all[key];
      }
    });
    return out;
  }
}
