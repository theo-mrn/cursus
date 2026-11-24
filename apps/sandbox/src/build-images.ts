/** Prépare les images des labs (nœuds kubeadm + poste) à l'avance : pnpm --filter sandbox build:images */
import { config } from "./config.ts";
import { ensureImages } from "./sessions.ts";

console.log(`Images : ${config.nodeImage}, ${config.workspaceImage}…`);
await ensureImages();
console.log("Prêt.");
process.exit(0);
