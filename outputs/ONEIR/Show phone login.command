#!/bin/zsh
cd "${0:A:h}"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
node -e "let c=require('../../work/phone-access/config.json');console.log('https://'+c.address+':'+c.port+'\nUsername   oneir\nPassword   '+c.password)"
read -s '?Press Return to clear'
clear
