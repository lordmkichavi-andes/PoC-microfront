import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';

export interface SoUsuario {
  nombre: string;
  usuarioLdap: string;
  grupos: string[];
}

export interface SoModulo {
  id: string;
  label: string;
  ruta: string;
  /** Grupo LDAP/AD requerido para ver este módulo en el menú del shell. */
  grupoRequerido: string;
}

/** Catálogo de módulos inyectado por el shell (orquestación). */
export const SO_MODULOS = new InjectionToken<SoModulo[]>('SO_MODULOS');

const USUARIO_MOCK: SoUsuario = {
  nombre: 'Asesor Demo',
  usuarioLdap: 'ademo',
  grupos: ['ASESOR_CUENTAS', 'GESTION'],
};

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly usuarioSignal = signal<SoUsuario>(USUARIO_MOCK);
  private readonly modulos = inject(SO_MODULOS, { optional: true }) ?? [];

  readonly usuario = this.usuarioSignal.asReadonly();

  readonly modulosHabilitados = computed<SoModulo[]>(() =>
    this.modulos.filter((modulo) => this.usuarioSignal().grupos.includes(modulo.grupoRequerido))
  );

  tieneGrupo(grupo: string): boolean {
    return this.usuarioSignal().grupos.includes(grupo);
  }

  /** Solo para demo: simula login con un subconjunto de grupos. */
  loginMock(grupos: string[]): void {
    this.usuarioSignal.set({ ...USUARIO_MOCK, grupos });
  }
}
