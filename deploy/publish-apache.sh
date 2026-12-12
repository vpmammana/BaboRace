#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
if [[ $EUID -ne 0 ]]; then
    printf 'Execute: sudo bash %s/deploy/publish-apache.sh\n' "$PWD" >&2
    exit 1
fi
curl --fail --silent --show-error http://127.0.0.1:18116/baborace/php/busca_lista_de_usuarios.php > /dev/null
apache2ctl configtest
destination=/etc/apache2/conf-available/baborace-fisica.conf
if [[ -e "$destination" ]] && ! cmp -s deploy/apache-host.conf "$destination"; then
    printf 'Já existe uma configuração diferente em %s; revise antes de substituí-la.\n' "$destination" >&2
    exit 1
fi
a2enmod proxy proxy_http headers
install -o root -g root -m 0644 deploy/apache-host.conf "$destination"
a2enconf baborace-fisica
if ! apache2ctl configtest; then
    a2disconf baborace-fisica
    exit 1
fi
if ! systemctl reload apache2; then
    a2disconf baborace-fisica
    exit 1
fi
curl --fail --silent --show-error -H 'Host: host.simserv.com.br' http://127.0.0.1:8080/baborace-fisica/php/busca_lista_de_usuarios.php > /dev/null
printf 'BaboRace experimental publicado: https://host.simserv.com.br/baborace-fisica/\n'
