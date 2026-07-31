import { SoModulo } from '@soluciones-oficina/core';

/**
 * Catálogo de módulos del menú del shell.
 * Vive en el host (orquestación), no en libs compartidas.
 * En producción vendrá de LDAP/servicio del banco.
 */
export const MODULOS_DISPONIBLES: SoModulo[] = [
  { id: 'cuentas', label: 'Productos de Ahorro', ruta: '/cuentas', grupoRequerido: 'ASESOR_CUENTAS' },
  { id: 'gestion', label: 'Gestión de Oficinas', ruta: '/gestion', grupoRequerido: 'GESTION' },
  {
    id: 'legado',
    label: 'Angular 6 / CLI 6.2 (iframe)',
    ruta: '/legado',
    grupoRequerido: 'ASESOR_CUENTAS',
  },
];
