#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ ! -e .env ]]; then
    umask 077
    /usr/bin/python3 - <<'PY'
import secrets
from pathlib import Path
with Path('.env').open('x') as config:
    config.write('BABORACE_DB_PASSWORD=' + secrets.token_hex(24) + '\n')
    config.write('BABORACE_DB_ROOT_PASSWORD=' + secrets.token_hex(24) + '\n')
PY
fi
docker compose up -d --build --wait --wait-timeout 180
