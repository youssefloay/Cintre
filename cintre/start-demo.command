#!/bin/zsh
cd "${0:A:h}"
echo "Cintre · Mode démonstration"
echo "Ouvre http://localhost:3000 dans ton navigateur."
DEMO=1 HOST=127.0.0.1 PORT=3000 PUBLIC_URL=http://localhost:3000 node server.mjs
