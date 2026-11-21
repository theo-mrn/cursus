/**
 * Point d'entrée de l'assistant IA.
 *
 * Le contrat est déjà celui qui sera utilisé : on reçoit l'historique de la
 * conversation + le contexte (leçon en cours), on renvoie une réponse.
 * Il restera à brancher un modèle (API Anthropic) et à passer en streaming.
 */
interface AssistantRequest {
  messages: { role: "user" | "assistant"; content: string }[];
  context: { lessonId: string; lessonTitle: string; trackTitle: string } | null;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as AssistantRequest | null;
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  const where = body.context ? ` sur la leçon « ${body.context.lessonTitle} »` : "";
  return Response.json({
    reply:
      `Je ne suis pas encore branché à un modèle d'IA, mais l'interface est prête${where}.\n\n` +
      "Dès que la clé API sera configurée, je pourrai t'expliquer les notions, te donner des exemples et t'interroger sur ce que tu viens de lire.",
  });
}
