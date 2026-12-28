#!/bin/zsh -l
# Dois cliques no Finder abrem o Rota no navegador.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  echo "Falta instalar o Node.js: https://nodejs.org (versão LTS)"
  read -k 1 "?Aperte qualquer tecla para fechar."
  exit 1
fi
exec node server.js --abrir
