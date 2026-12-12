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
    config.write('BABORACE_PUBLIC_URL=http://127.0.0.1:18116/baborace\n')
    config.write('BABORACE_WEB_PORT=18116\n')
    config.write('BABORACE_MAIL_FROM=\nBABORACE_ADMIN_EMAILS=\n')
    config.write('BABORACE_MSMTP_CONFIG=./runtime/msmtprc\n')
PY
fi
mkdir -p runtime
/usr/bin/python3 - <<'PY'
import os
import secrets
from pathlib import Path
values = dict(line.split('=', 1) for line in Path('.env').read_text().splitlines() if '=' in line and not line.lstrip().startswith('#'))
if not os.environ.get('BABORACE_CONFIG_NOTIFY_TOKEN') and not values.get('BABORACE_CONFIG_NOTIFY_TOKEN', '').strip('"\''):
    with Path('.env').open('a') as config:
        config.write('\nBABORACE_CONFIG_NOTIFY_TOKEN=' + secrets.token_hex(32) + '\n')
    Path('.env').chmod(0o600)
path = Path(os.environ.get('BABORACE_MSMTP_CONFIG', values.get('BABORACE_MSMTP_CONFIG', './runtime/msmtprc')).strip('"\''))
if not path.is_file():
    raise SystemExit('Configure BABORACE_MSMTP_CONFIG em .env com um arquivo SMTP existente. Modelo: deploy/msmtprc.example. Defina também BABORACE_MAIL_FROM e BABORACE_ADMIN_EMAILS; não versione credenciais.')
PY
docker compose up -d --build --wait --wait-timeout 180
