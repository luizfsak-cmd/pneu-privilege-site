import next from 'eslint-config-next';

const config = [
  ...next,
  { ignores: ['_legacy/**', 'out/**', '.next/**', 'scripts/**', 'tests/e2e/**', 'node_modules/**'] },
];

export default config;
