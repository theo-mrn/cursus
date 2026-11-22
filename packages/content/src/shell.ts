/**
 * Règle sur les scripts bash des labs, joués avec `set -eo pipefail`.
 *
 * `commande | grep -q motif` y est fragile : grep s'arrête dès qu'il a trouvé, la commande peut être
 * coupée en pleine écriture (SIGPIPE, code 141), et la vérification échoue alors que la réponse est bonne.
 * Forme sûre : grep -q motif <<<"$(commande)"
 */

/** Le code d'une ligne, sans ses commentaires ni ses chaînes ; le contenu de `$(…)` est gardé, même entre guillemets. */
function codeOf(line: string): string {
  const stack: ("'" | '"' | "(")[] = [];
  let out = "";
  let opened = 0; // position du dernier guillemet ouvrant
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    const top = stack.at(-1);
    if (top === "'") {
      if (c === "'") stack.pop();
    } else if (c === "\\") {
      i++;
    } else if (c === "$" && line[i + 1] === "(") {
      stack.push("(");
      out += "$(";
      i++;
    } else if (top === '"') {
      if (c === '"') stack.pop();
    } else if (c === "'" || c === '"') {
      stack.push(c);
      opened = i;
      out += "_";
    } else if (c === "#" && (i === 0 || /\s/.test(line[i - 1]!))) {
      break;
    } else {
      if (c === ")" && top === "(") stack.pop();
      out += c;
    }
  }
  // Guillemet non refermé : c'est la fin d'une chaîne commencée plus haut (un filtre jq, par exemple),
  // et la suite est du code ; sauf après `sh -c`, dont le script n'est pas joué en mode strict.
  const last = stack.at(-1);
  if ((last === "'" || last === '"') && !/-c\s*$/.test(line.slice(0, opened))) out += ` ${line.slice(opened + 1)}`;
  return out;
}

const PIPED_QUIET_GREP = /(?<!\|)\|&?\s*[ef]?grep\b[^|;&)]*?\s(?:-[A-Za-z]*q|--quiet\b|--silent\b)/;

/** Lignes du script qui envoient une commande dans `grep -q` par un pipe. */
export function pipedQuietGreps(script: string): string[] {
  const lines = script.split("\n");
  return lines
    .filter((line, i) => {
      const code = codeOf(line);
      // Un pipe en fin de ligne continue sur la suivante.
      const before = i > 0 && /(?<!\|)\|\s*$/.test(codeOf(lines[i - 1]!)) ? "| " : "";
      return PIPED_QUIET_GREP.test(before + code);
    })
    .map((line) => line.trim());
}
