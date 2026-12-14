#!/usr/bin/env bash
# Runs ON the EC2 server (GitHub Actions pipes it over SSH).
# Updates the app to origin/master, installs dependencies and restarts it.
# The server's .env is untracked (.gitignore), so it survives the reset.
set -euo pipefail

APP_DIR="${APP_DIR:?APP_DIR must be set}"
APP_NAME="${APP_NAME:-altobeats-server}"
BRANCH="${BRANCH:-master}"

# Non-interactive SSH sessions don't load nvm; pick it up if it's installed.
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

cd "$APP_DIR"
echo "==> Deploying $(git rev-parse --short HEAD) -> origin/$BRANCH in $APP_DIR"

git fetch --prune origin "$BRANCH"
git reset --hard "origin/$BRANCH"
echo "==> Now at $(git log -1 --format='%h %s')"

npm ci --omit=dev --no-audit --no-fund

# The app runs in a detached `screen` session (how it has always been started
# on this server). Restart it there, appending output to a log file.
LOG_FILE="${LOG_FILE:-$HOME/$APP_NAME.log}"
screen -S "$APP_NAME" -X quit >/dev/null 2>&1 || true
sleep 1
screen -dmS "$APP_NAME" bash -c "cd '$APP_DIR' && exec node alto.server.js >> '$LOG_FILE' 2>&1"
echo "==> Restarted in screen session '$APP_NAME' (log: $LOG_FILE)"

# The API listens on 127.0.0.1 only; check it came back up.
PORT="$(grep -E '^PORT=' .env 2>/dev/null | cut -d= -f2 || true)"
for i in $(seq 1 15); do
  if curl -fsS -o /dev/null -X OPTIONS "http://127.0.0.1:${PORT:-5001}/api/subscribe"; then
    echo "==> $APP_NAME is up"
    exit 0
  fi
  sleep 1
done
echo "!! $APP_NAME did not respond after restart; recent logs:" >&2
tail -n 40 "$LOG_FILE" >&2 || true
exit 1
