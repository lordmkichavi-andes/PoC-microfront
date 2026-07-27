import { ModuleFederationConfig } from '@nx/module-federation';

const config: ModuleFederationConfig = {
  name: 'mf-gestion',
  exposes: {
    './Routes': 'apps/mf-gestion/src/app/remote-entry/entry.routes.ts',
  },
};

export default config;
