import { ModuleFederationConfig } from '@nx/module-federation';

const config: ModuleFederationConfig = {
  name: 'mf-cuentas',
  exposes: {
    './Routes': 'apps/mf-cuentas/src/app/remote-entry/entry.routes.ts',
  },
};

export default config;
