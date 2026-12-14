#!/usr/bin/env bash
# Fresh, private database and capture-only SMTP; never uses production mail or data.
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
export BABORACE_TEST_PROJECT="baborace-admin-test-$(date +%s)-$$"
export BABORACE_TEST_ENV_FILE="runtime/${BABORACE_TEST_PROJECT}.env"
export NODE_PATH="${NODE_PATH:-$PWD/runtime/browser/node_modules}"
node -e "require('playwright')"
npm ci --prefix server --ignore-scripts --no-audit --no-fund
if (( $# == 0 )); then node --test testes/physics-unit.cjs testes/biblioteca-unit.cjs testes/partidas-unit.cjs testes/controle-fluxo-unit.cjs testes/posicao-unit.cjs testes/chegada-unit.cjs testes/se-tocar-unit.cjs testes/batidas-unit.cjs testes/texto-cronometro-unit.cjs testes/limpar-eventos-unit.cjs testes/inteiro-unit.cjs testes/repita-ate-unit.cjs testes/incremento-distancia-unit.cjs testes/mapa-bi-axial-unit.cjs; fi
umask 077
mkdir -p runtime
python3 - <<'PY'
import os, secrets
from pathlib import Path
project = os.environ['BABORACE_TEST_PROJECT']
smtp = Path('runtime', project + '-msmtprc').resolve()
smtp.write_text('defaults\nauth off\ntls off\ntimeout 5\naccount default\nhost smtp\nport 1025\nfrom admin@example.test\n')
# The web worker must be able to read the capture configuration (no credentials).
smtp.chmod(0o644)
Path(os.environ['BABORACE_TEST_ENV_FILE']).write_text(
    'BABORACE_DB_PASSWORD=' + secrets.token_hex(24) + '\n'
    'BABORACE_DB_ROOT_PASSWORD=' + secrets.token_hex(24) + '\n'
    'BABORACE_CONFIG_NOTIFY_TOKEN=' + secrets.token_hex(32) + '\n'
    'BABORACE_PUBLIC_URL=http://127.0.0.1:18106/baborace\n'
    'BABORACE_MAIL_FROM=admin@example.test\nBABORACE_ADMIN_EMAILS=admin@example.test\n'
    'BABORACE_MSMTP_CONFIG=' + str(smtp) + '\nBABORACE_TEST_PROJECT=' + project + '\n')
PY
compose=(docker compose --env-file "$BABORACE_TEST_ENV_FILE" -p "$BABORACE_TEST_PROJECT" -f compose.yaml -f testes/compose-admin.yaml)
cleanup() {
    local result=$?
    if (( result )); then
        "${compose[@]}" logs --no-color --tail 100 websocket > "runtime/${BABORACE_TEST_PROJECT}-websocket.log" 2>&1 || true
        echo "Diagnóstico WebSocket: runtime/${BABORACE_TEST_PROJECT}-websocket.log" >&2
    fi
    "${compose[@]}" down -v --remove-orphans
    python3 - <<'PY'
import os
from pathlib import Path
Path(os.environ['BABORACE_TEST_ENV_FILE']).unlink(missing_ok=True)
Path('runtime', os.environ['BABORACE_TEST_PROJECT'] + '-msmtprc').unlink(missing_ok=True)
PY
}
trap cleanup EXIT
"${compose[@]}" up -d --build --wait --wait-timeout 180
export BABORACE_TEST_URL=http://127.0.0.1:18106/baborace
export BABORACE_TEST_PLAYERS=babolina2,babolina3
export BABORACE_TEST_PLAYER=babolina4
if (( $# )); then
    for suite in "$@"; do
        case "$suite" in
            administracao|faixa_comandos|editor|camera|zoom|smoke|enquadramento|carregamento|fisica_compartilhada|conectividade|biblioteca|labirintos-admin|audio|pwa|cores_comandos|selecao_labirinto|blocos_biblioteca|confirmacao_exclusao|controle_fluxo|variaveis_posicao|chegada_admin|se_tocar|batidas_variaveis|alvos_contato|debug_cabecalho|batidas_comparacoes|texto_cronometro|cadastro_variaveis|limpar_eventos|publicacao_programa|rolagem_execucao|mapa_bi_axial|catalogo_inicial|inteiro|repita_ate|incremento_distancia) ;;
            *) echo "Suíte desconhecida: $suite" >&2; exit 2 ;;
        esac
        node "testes/$suite.cjs"
    done
    exit
fi
node testes/administracao.cjs
for suite in faixa_comandos editor camera zoom smoke enquadramento carregamento; do
    node "testes/$suite.cjs"
done
node testes/fisica_compartilhada.cjs
node testes/conectividade.cjs
node testes/biblioteca.cjs
node testes/selecao_labirinto.cjs
node testes/blocos_biblioteca.cjs
node testes/confirmacao_exclusao.cjs
node testes/controle_fluxo.cjs
node testes/se_tocar.cjs
node testes/alvos_contato.cjs
node testes/variaveis_posicao.cjs
node testes/batidas_variaveis.cjs
node testes/debug_cabecalho.cjs
node testes/batidas_comparacoes.cjs
node testes/texto_cronometro.cjs
node testes/cadastro_variaveis.cjs
node testes/limpar_eventos.cjs
node testes/inteiro.cjs
node testes/repita_ate.cjs
node testes/incremento_distancia.cjs
node testes/publicacao_programa.cjs
node testes/rolagem_execucao.cjs
node testes/chegada_admin.cjs
node testes/labirintos-admin.cjs
node testes/mapa_bi_axial.cjs
node testes/catalogo_inicial.cjs
node testes/cores_comandos.cjs
node testes/audio.cjs
node testes/pwa.cjs
