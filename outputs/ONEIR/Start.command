#!/bin/zsh
cd "${0:A:h}"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
(sleep 1; open http://127.0.0.1:4731) &
node server.mjs
