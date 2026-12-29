/**
 * Prépare les images des labs à l'avance : pnpm --filter sandbox build:images [kubernetes|wazuh]
 * Sans argument : tous les environnements.
 */
import { ensureImages, ENVIRONMENTS, imageNames } from "./sessions.ts";

const wanted = process.argv[2];
const environments = ENVIRONMENTS.filter((e) => !wanted || e === wanted);
if (!environments.length) {
  console.error(`Environnement inconnu : ${wanted} (${ENVIRONMENTS.join(" ou ")})`);
  process.exit(2);
}
for (const env of environments) {
  console.log(`Images ${env} : ${imageNames(env).join(", ")}…`);
  await ensureImages(env);
}
console.log("Prêt.");
process.exit(0);
