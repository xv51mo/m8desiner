#!/bin/sh
set -eu
cd "$(dirname "$0")"
docker build -t watad-executive-local .
printf 'Open http://127.0.0.1:10000\n'
exec docker run --rm -p 127.0.0.1:10000:10000 watad-executive-local
