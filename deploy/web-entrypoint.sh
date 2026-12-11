#!/bin/sh
set -eu
php /var/www/baborace/php/migrar.php
exec docker-php-entrypoint "$@"
