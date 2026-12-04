#!/bin/sh
# Deploy the built client to Cloudflare Pages. Needs CLOUDFLARE_API_TOKEN in env.
set -e
cd "$(dirname "$0")/.."
[ -n "$CLOUDFLARE_API_TOKEN" ] || { echo "CLOUDFLARE_API_TOKEN missing" >&2; exit 1; }
cd client
npm run build
cd ..
npx --yes wrangler@4 pages project create qawem-bgad --production-branch main 2>/dev/null || true
npx --yes wrangler@4 pages deploy client/dist --project-name qawem-bgad --branch main --commit-dirty=true
