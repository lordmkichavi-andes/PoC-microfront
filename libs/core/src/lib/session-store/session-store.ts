import { Injectable, computed, signal } from '@angular/core';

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

/** Simula la tabla grupos→módulos que en producción vendrá de LDAP/servicio del banco. */
export const MODULOS_DISPONIBLES: SoModulo[] = [
  { id: 'cuentas', label: 'Productos de Ahorro', ruta: '/cuentas', grupoRequerido: 'ASESOR_CUENTAS' },
  { id: 'gestion', label: 'Gestión de Oficinas', ruta: '/gestion', grupoRequerido: 'GESTION' },
];

const USUARIO_MOCK: SoUsuario = {
  nombre: 'Asesor Demo',
  usuarioLdap: 'ademo',
  grupos: ['ASESOR_CUENTAS', 'GESTION'],
};

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly usuarioSignal = signal<SoUsuario>(USUARIO_MOCK);

  readonly usuario = this.usuarioSignal.asReadonly();

  readonly modulosHabilitados = computed<SoModulo[]>(() =>
    MODULOS_DISPONIBLES.filter((modulo) =>
      this.usuarioSignal().grupos.includes(modulo.grupoRequerido)
    )
  );

  tieneGrupo(grupo: string): boolean {
    return this.usuarioSignal().grupos.includes(grupo);
  }

  /** Solo para demo: simula login con un subconjunto de grupos. */
  loginMock(grupos: string[]): void {
    this.usuarioSignal.set({ ...USUARIO_MOCK, grupos });
  }
}
