#!/usr/bin/env bash
# Recria o banco de teste local. Uso: PGHOST=/tmp/pgt PGPORT=5544 PGUSER=postgres backend/test/reset.sh
set -euo pipefail
psql -qX -c "drop database if exists pp_test" -c "create database pp_test" 2>&1 | grep -v NOTICE || true
for r in anon authenticated service_role; do psql -qX -d postgres -c "drop role if exists $r" >/dev/null 2>&1 || true; done
D="$(dirname "$0")"
psql -qX -d pp_test -v ON_ERROR_STOP=1 -f "$D/shim.sql" -f "$D/../supabase/migrations/20261222000001_customers_promo.sql" -f "$D/../supabase/migrations/20261223000001_invoicing.sql"
echo "banco pp_test pronto"
