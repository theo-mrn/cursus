import "server-only";
import { getLab } from "@/lib/content/labs";
import { getLesson, getLessonMeta } from "@/lib/content/loader";
import { ENVIRONMENTS } from "@/lib/environments";
import { SANDBOX_URL, SESSION_ID } from "@/lib/sandbox";

/** Ce que le navigateur envoie : des identifiants seulement, le contenu est relu ici. */
export type AssistantPageContext =
  | { kind: "lesson"; lessonId: string }
  | { kind: "lab"; labId: string; sessionId?: string; question?: number; passed?: number[] };

const MAX_LESSON_CHARS = 40_000;

export const SYSTEM_PROMPT = `Tu es l'assistant de Cursus, une plateforme personnelle pour apprendre le DevOps, Kubernetes et Wazuh en français. Tu parles à une seule personne, francophone, qui apprend : tutoie-la.

Ta façon de répondre :
- En français clair. Garde les termes techniques anglais quand c'est l'usage (Pod, Deployment, control plane) et explique-les au passage la première fois.
- Court par défaut : le panneau est étroit. Va à l'essentiel, puis propose d'approfondir si c'est utile.
- Concret : une commande ou un petit manifeste vaut mieux qu'un long paragraphe. Blocs de code avec le langage (bash, yaml).
- Markdown simple : paragraphes, listes courtes, gras pour les mots clés. Pas de titres.
- Si tu n'es pas sûr, dis-le plutôt que d'inventer. Les labs Kubernetes sont de vrais clusters kubeadm, v1.36 (control plane en Pods statiques, réseau kindnet, stockage local-path).
- Les labs Wazuh tournent en Wazuh 5.0.0, très différent de la 4.x que tu connais le mieux : décodeurs YAML et champs WCS dans le manager, règles de style Sigma jouées par des détecteurs dans l'indexer (toutes les 2 minutes), résultats appelés findings (index wazuh-findings-v5-*), événements dans wazuh-events-v5-*, agents en HTTPS sur le port 1517, manager dans /var/wazuh-manager. Ni alerts.json, ni ossec.conf côté manager, ni règles XML, ni Filebeat : ne propose jamais une commande 4.x.

Pendant un lab, tu es un tuteur, pas un correcteur automatique : la personne apprend en cherchant. Commence par une piste ou une question qui l'aide à trouver, puis l'indice, et ne donne la solution complète que si elle la demande explicitement ou si elle bloque encore après tes pistes. Quand un instantané de l'environnement est fourni, sers-t'en pour diagnostiquer concrètement (statut des Pods, événements, findings), en rappelant la commande qui permet de le voir soi-même. Tu ne peux pas exécuter de commandes ni valider une question : c'est le bouton « Vérifier » qui le fait.`;

/** Contexte stable de la page (mis en cache côté API) : texte de la leçon ou énoncé du lab. */
export function pageContext(ctx: AssistantPageContext | null): string | null {
  if (!ctx) return null;

  if (ctx.kind === "lesson") {
    const meta = getLessonMeta(ctx.lessonId);
    const lesson = meta && getLesson(meta.trackSlug, meta.moduleSlug, meta.slug);
    if (!lesson) return null;
    const source = lesson.source.length > MAX_LESSON_CHARS ? `${lesson.source.slice(0, MAX_LESSON_CHARS)}\n… (suite tronquée)` : lesson.source;
    return [
      `La personne lit la leçon « ${lesson.meta.title} » (cours ${lesson.track.title}, chapitre « ${lesson.module.title} »).`,
      "Voici son contenu (MDX : les balises <Encadre>, <Etapes>… sont des composants de la page) :",
      "<lecon>",
      source,
      "</lecon>",
      lesson.meta.type === "quiz" ? "C'est une étape de quiz : explique les notions, mais ne donne pas les réponses du quiz tant que la personne ne l'a pas terminé." : "Appuie-toi dessus, avec le même vocabulaire.",
    ].join("\n");
  }

  const lab = getLab(ctx.labId);
  if (!lab) return null;
  if (lab.playground) {
    const nodes = lab.nodes;
    return `La personne est dans le playground « ${lab.title} » : un environnement libre, ${ENVIRONMENTS[lab.environment].label} (machines : ${nodes.join(", ")}), sans questions. Aide-la à expérimenter.`;
  }
  const lines = [
    `La personne fait le lab « ${lab.title} »${lab.description ? ` : ${lab.description}` : ""}.`,
    lab.environment === "wazuh"
      ? "Elle a un terminal sur un poste où curl et jq atteignent https://indexer:9200 et https://manager:55000 (identifiants dans ~/.netrc), un VS Code ouvert sur /root, et un shell sur chaque machine : indexer, manager, agent (la machine surveillée). L'onglet « Dashboard » ouvre le vrai dashboard Wazuh 5, déjà connecté : pour chercher ou enquêter, pars de lui (Explore > Discover, recherches en DQL) avant les commandes, sauf si la question porte sur le terminal ou l'API."
      : "Elle a un terminal avec kubectl configuré, un VS Code ouvert sur /root (onglet « éditeur »), un navigateur, et peut ouvrir un shell sur chaque nœud (onglets « ssh »).",
    "Les questions du lab :",
    ...lab.tasks.map((t, i) => `${i + 1}. [${t.type === "task" ? "tâche" : t.type === "choice" ? "QCM" : "réponse à saisir"}] ${t.title}${t.options ? ` (options : ${t.options.join(" / ")})` : ""}`),
  ];
  return lines.join("\n");
}

/** Contexte qui change à chaque message : question en cours et état de l'environnement. */
export async function liveContext(ctx: AssistantPageContext | null, signal?: AbortSignal): Promise<string | null> {
  if (!ctx || ctx.kind !== "lab") return null;
  const lab = getLab(ctx.labId);
  if (!lab) return null;
  const parts: string[] = [];

  if (!lab.playground && typeof ctx.question === "number" && lab.tasks[ctx.question]) {
    const t = lab.tasks[ctx.question];
    const passed = (ctx.passed ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < lab.tasks.length);
    parts.push(
      `Question en cours : n°${ctx.question + 1}, « ${t.title} ». Questions déjà validées : ${passed.length ? passed.map((i) => i + 1).join(", ") : "aucune"}.`,
      t.hint ? `Indice prévu par le lab : ${t.hint}` : "",
      t.solution ? `<solution_a_ne_pas_donner_d_emblee>\n${t.solution.trim()}\n</solution_a_ne_pas_donner_d_emblee>` : "",
    );
  }

  if (ctx.sessionId && SESSION_ID.test(ctx.sessionId)) {
    try {
      const res = await fetch(`${SANDBOX_URL}/sessions/${ctx.sessionId}/snapshot`, { cache: "no-store", signal: AbortSignal.any([AbortSignal.timeout(15_000), ...(signal ? [signal] : [])]) });
      if (res.ok) {
        const sections = (await res.json()) as { cmd: string; output: string }[];
        parts.push(
          "Instantané de l'environnement de la personne, pris à l'instant (lecture seule) :",
          ...sections.map((s) => `$ ${s.cmd}\n${s.output || "(rien)"}`),
        );
      }
    } catch {
      parts.push("(Instantané de l'environnement indisponible : le lab n'est peut-être pas démarré.)");
    }
  }

  const text = parts.filter(Boolean).join("\n\n");
  return text || null;
}
