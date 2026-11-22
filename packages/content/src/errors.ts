import path from "node:path";

/** Erreur de contenu : indique le fichier fautif, relatif au dossier de contenu si possible. */
export class ContentError extends Error {
  file: string;
  constructor(file: string, message: string) {
    super(`${path.basename(path.dirname(file))}/${path.basename(file)} : ${message}`);
    this.file = file;
  }
}

export function fail(file: string, message: string): never {
  throw new ContentError(file, message);
}
