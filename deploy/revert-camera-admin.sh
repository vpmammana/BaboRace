#!/usr/bin/env bash
# Revert this delivery while retaining the server's pre-existing local settings.
set -euo pipefail
main() {
    cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
    local restart=1 saved=''
    if [[ "${1:-}" == --sem-reiniciar ]]; then restart=0
    elif [[ $# -ne 0 ]]; then echo 'Uso: bash deploy/revert-camera-admin.sh [--sem-reiniciar]' >&2; return 1; fi
    git rev-parse --verify entrega/camera-tempo-real-eixos-20261212 >/dev/null
    if ! git diff --cached --quiet; then
        echo 'Há alterações preparadas para commit. Conclua esse trabalho antes de reverter.' >&2
        return 1
    fi
    local changed
    while IFS= read -r changed; do
        if [[ "$changed" != compose.yaml && "$changed" != deploy/seed.sql ]]; then
            echo "Há alteração local em $changed. Preserve esse trabalho antes de reverter." >&2
            return 1
        fi
    done < <(git diff --name-only)
    if ! git diff --quiet -- compose.yaml deploy/seed.sql; then
        git stash push -m baborace-ajustes-locais-antes-reversao -- compose.yaml deploy/seed.sql
        saved=$(git rev-parse refs/stash)
    fi
    if ! git revert --no-edit entrega/camera-tempo-real-eixos-20261212; then
        echo "Resolva a reversão antes de reiniciar. Ajustes locais preservados no stash: ${saved:-nenhum}." >&2
        return 1
    fi
    if [[ -n "$saved" ]]; then
        if ! git stash apply "$saved"; then
            echo "Reaplique os ajustes locais do stash $saved antes de reiniciar." >&2
            return 1
        fi
        if [[ "$(git rev-parse refs/stash)" == "$saved" ]]; then git stash drop; fi
    fi
    if [[ "$restart" == 1 ]]; then
        docker compose up -d --build --wait --wait-timeout 180
        # The old UI understands two priorities; retain all other settings/data.
        docker compose exec -T web php <<'PHP'
<?php
require '/var/www/baborace/php/conexao.php';
baborace_db()->query("UPDATE configuracoes_camera SET limite = 'labirinto', revisao = revisao + 1 WHERE limite = 'adaptativo'");
PHP
    fi
    echo 'Código anterior restaurado. Dados do banco e ajustes locais preservados. Recarregue o jogo após reiniciar os serviços.'
}
main "$@"
