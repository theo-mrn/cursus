// Injecte nos réglages par défaut dans la configuration de la page VS Code web
// (option « configurationDefaults »), appliquée avant le premier affichage :
// thème, pas de page d'accueil, pas d'IA… Échoue si le code attendu n'est pas trouvé.
import fs from "node:fs";

const [serverFile, defaultsFile] = process.argv.slice(2);
const source = fs.readFileSync(serverFile, "utf8");
const defaults = JSON.stringify(JSON.parse(fs.readFileSync(defaultsFile, "utf8")));
const pattern = /productConfiguration:(\w+),callbackRoute:(\w+)\}/g;
const matches = source.match(pattern) ?? [];
if (matches.length !== 1) {
  console.error(`patch-defaults : ${matches.length} correspondance(s) au lieu d'une, version d'openvscode-server à vérifier.`);
  process.exit(1);
}
fs.writeFileSync(serverFile, source.replace(pattern, (m) => `${m.slice(0, -1)},configurationDefaults:${defaults}}`));
console.log("patch-defaults : réglages par défaut injectés.");
