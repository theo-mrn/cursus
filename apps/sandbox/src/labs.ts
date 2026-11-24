import { defaultNode, labNodes, listLabRefs, loadLab, type LabDefinition, type LabTask } from "@cursus/content";
import { config } from "./config.ts";

/**
 * Labs du service : lus par le paquet partagé @cursus/content (même lecture que le site).
 * Référence d'un lab : id de l'étape « cours/chapitre/étape » ou « playgrounds/<nom> ».
 */
export type { LabDefinition, LabTask };
export { defaultNode, labNodes };

/** Relu à chaque appel : on peut modifier un lab sans redémarrer le service. */
export function getLab(ref: string): LabDefinition | undefined {
  return loadLab(config.contentDir, ref);
}

export function listLabIds(): string[] {
  return listLabRefs(config.contentDir);
}
