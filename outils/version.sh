#!/bin/sh
# Marque tous les fichiers du jeu avec un nouveau numéro, pour que les navigateurs
# ne mélangent pas anciennes et nouvelles versions. Usage : sh outils/version.sh 3
cd "$(dirname "$0")/.." || exit 1
[ -n "$1" ] || { echo "Usage : sh outils/version.sh NUMERO"; exit 1; }
sed -i.bak -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$1'#g" js/*.js
sed -i.bak -E "s#((css|js)/[a-z]+\.(css|js))(\?v=[0-9]+)?\"#\1?v=$1\"#g" index.html
rm -f js/*.bak index.html.bak
