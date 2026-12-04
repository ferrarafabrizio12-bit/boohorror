#!/bin/bash
cd "$(dirname "$0")" || exit 1
unset ELECTRON_RUN_AS_NODE

MAC_ELECTRON="./node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"

if [ -x "$MAC_ELECTRON" ]; then
  "$MAC_ELECTRON" .
  exit 0
fi

if command -v node >/dev/null 2>&1; then
  echo "Avvio BOOHORROR su macOS (modalita' browser/app locale)..."
  echo "Suggerimento: per la finestra Electron nativa su Mac M2 esegui una volta: rm -rf node_modules && npm install"
  node server.js --port=0 --open --autoclose
  exit 0
fi

if command -v python3 >/dev/null 2>&1; then
  echo "Avvio BOOHORROR con Python3..."
  open "http://127.0.0.1:4747/"
  python3 -m http.server 4747 --bind 127.0.0.1
  exit 0
fi

echo "Installa Node.js (https://nodejs.org) per avviare BOOHORROR su macOS."
read -n 1 -s -r -p "Premi un tasto per uscire..."
