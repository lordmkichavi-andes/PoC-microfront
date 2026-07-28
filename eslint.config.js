const nx = require('@nx/eslint-plugin');

module.exports = [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?js$'],
          depConstraints: [
            // Por scope: un MF no puede importar otro MF; shared solo depende de shared.
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: ['scope:shared'],
            },
            {
              sourceTag: 'scope:shell',
              // El host orquesta remotos (loadChildren / tipos MF); los MF no se orquestan entre sí.
              onlyDependOnLibsWithTags: [
                'scope:shared',
                'scope:shell',
                'scope:cuentas',
                'scope:gestion',
              ],
            },
            {
              sourceTag: 'scope:cuentas',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:cuentas'],
            },
            {
              sourceTag: 'scope:gestion',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:gestion'],
            },
            // Por tipo: las apps solo dependen de libs; las libs no dependen de apps.
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:util',
                'type:data-access',
                'type:ui',
                'scope:shared',
                'scope:shell',
                'scope:cuentas',
                'scope:gestion',
              ],
            },
            {
              sourceTag: 'type:ui',
              onlyDependOnLibsWithTags: ['type:util', 'type:ui', 'scope:shared'],
            },
            {
              sourceTag: 'type:data-access',
              onlyDependOnLibsWithTags: ['type:util', 'type:data-access', 'scope:shared'],
            },
            {
              sourceTag: 'type:util',
              onlyDependOnLibsWithTags: ['type:util', 'scope:shared'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {},
  },
];
