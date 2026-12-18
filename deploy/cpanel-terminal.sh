#!/bin/bash
# Run inside cPanel Terminal AFTER:
# - Setup Node.js App: root ~/az-khana, URL azkhana.tick.company, env vars from deploy/tick-cpanel.env
# - Git clone or "Deploy from Git" already pulled main into ~/az-khana
set -euo pipefail
cd ~/az-khana
git pull origin main
npm ci
npm run db:migrate
npm run build
echo "Done. Restart the Node.js app in cPanel (npm start), then open https://azkhana.tick.company/login"