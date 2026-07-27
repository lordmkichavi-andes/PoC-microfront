import { withModuleFederation } from '@nx/module-federation/angular';
import config from './module-federation.config';

/**
 * DTS Plugin is disabled in Nx Workspaces as Nx already provides Typing support for Module Federation
 * The DTS Plugin can be enabled by setting dts: true
 * Learn more about the DTS Plugin here: https://module-federation.io/configure/dts.html
 */
export default withModuleFederation(
  {
    ...config,
    // Ports published by compose.yaml for each remote's Podman container.
    remotes: [
      ['mf-cuentas', 'http://localhost:4201'],
      ['mf-gestion', 'http://localhost:4202'],
    ],
  },
  { dts: false },
);
