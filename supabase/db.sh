#!/bin/sh
# Runs the Supabase CLI against the hosted database, using the password in .env.local.
#   npm run db:push    applies new migrations in supabase/migrations
#   npm run db:seed    loads the food list in supabase/seed.sql. Needs psql
#   npm run db:types   rewrites lib/supabase/database.types.ts from the live schema
set -eu
cd "$(dirname "$0")/.."
set -a
. ./.env.local
set +a
: "${SUPABASE_DB_PASSWORD:?Add SUPABASE_DB_PASSWORD to .env.local}"
DB="postgresql://postgres.usmjiqrvoocsljodxqkx:${SUPABASE_DB_PASSWORD}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

case "${1:-}" in
  push) supabase db push --remote "$DB" ;;
  seed) psql "$DB" -X -q -v ON_ERROR_STOP=1 --single-transaction -f supabase/seed.sql ;;
  types)
    supabase gen types typescript --remote "$DB" --schema public > lib/supabase/database.types.ts
    npx -y oxfmt@0.80.0 lib/supabase/database.types.ts
    ;;
  *) echo "Usage: supabase/db.sh push|seed|types" >&2; exit 1 ;;
esac
