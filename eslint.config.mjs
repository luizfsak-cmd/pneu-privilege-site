import next from 'eslint-config-next';

const config = [
  ...next,
  { ignores: ['_legacy/**', 'out/**', 'out-promo/**', '.next/**', 'scripts/**', 'backend/supabase/functions/promo/**', 'tests/e2e/**', 'node_modules/**'] },
];

export default config;
