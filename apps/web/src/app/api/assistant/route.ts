import Anthropic from "@anthropic-ai/sdk";
import { liveContext, pageContext, SYSTEM_PROMPT, type AssistantPageContext } from "@/lib/assistant/context";

/**
 * Assistant IA (DeepSeek), en streaming. DeepSeek accepte le format de l'API Anthropic : on garde donc son SDK.
 *
 * Requête : { messages: [{ role, content }], context: AssistantPageContext | null }
 * Réponse : une ligne JSON par événement (NDJSON) :
 *   { "t": "text", "v": "…" }   morceau de réponse
 *   { "t": "error", "v": "…" }  message d'erreur lisible
 *   { "t": "done" }
 *
 * Config (apps/web/.env.local) : DEEPSEEK_API_KEY ; facultatifs ASSISTANT_MODEL, ASSISTANT_EFFORT.
 */
const MODEL = process.env.ASSISTANT_MODEL ?? "deepseek-flash";
const BASE_URL = "https://api.deepseek.com/anthropic";
/** Réflexion avant de répondre : « low » garde une première phrase rapide. */
const EFFORTS = ["low", "high", "max"] as const;
type Effort = (typeof EFFORTS)[number];
const EFFORT: Effort = EFFORTS.includes(process.env.ASSISTANT_EFFORT as Effort) ? (process.env.ASSISTANT_EFFORT as Effort) : "low";
const MAX_HISTORY = 30;
const MAX_MESSAGE_CHARS = 8_000;

interface AssistantRequest {
  messages: { role: "user" | "assistant"; content: string }[];
  context: AssistantPageContext | null;
}

const KEY_HELP =
  process.env.NODE_ENV === "development"
    ? "Ajoute ta clé dans `apps/web/.env.local` : `DEEPSEEK_API_KEY=sk-…`, puis relance `pnpm dev`."
    : "La clé DeepSeek se règle dans le secret `cursus-assistant` du cluster.";

function errorMessage(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return `Clé API refusée. ${KEY_HELP}`;
  if (error instanceof Anthropic.PermissionDeniedError) return "Cette clé API n'a pas accès à ce modèle.";
  if (error instanceof Anthropic.RateLimitError) return "Trop de requêtes pour le moment : réessaie dans quelques secondes.";
  if (error instanceof Anthropic.APIError && error.status === 402) return "Ton compte DeepSeek n'a plus de crédit : recharge-le, puis réessaie.";
  if (error instanceof Anthropic.BadRequestError) return `Requête refusée par l'API : ${error.message}`;
  if (error instanceof Anthropic.APIConnectionError) return "Impossible de joindre l'API DeepSeek (connexion internet ?).";
  if (error instanceof Anthropic.APIError) return `Erreur de l'API (${error.status ?? "?"}) : réessaie dans un instant.`;
  return "Erreur inattendue de l'assistant.";
}

function parse(body: unknown): AssistantRequest | null {
  const b = body as Partial<AssistantRequest> | null;
  if (!b || !Array.isArray(b.messages) || b.messages.length === 0) return null;
  const messages = b.messages
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) }));
  // L'API attend un premier message « user » et un dernier message « user ».
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return null;

  const c = b.context as Record<string, unknown> | null | undefined;
  let context: AssistantPageContext | null = null;
  if (c?.kind === "lesson" && typeof c.lessonId === "string") context = { kind: "lesson", lessonId: c.lessonId };
  if (c?.kind === "lab" && typeof c.labId === "string") {
    context = {
      kind: "lab",
      labId: c.labId,
      sessionId: typeof c.sessionId === "string" ? c.sessionId : undefined,
      question: typeof c.question === "number" ? c.question : undefined,
      passed: Array.isArray(c.passed) ? c.passed.filter((n): n is number => typeof n === "number") : undefined,
    };
  }
  return { messages, context };
}

export async function POST(request: Request) {
  const body = parse(await request.json().catch(() => null));
  if (!body) return Response.json({ error: "Requête invalide." }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: { t: "text" | "error" | "done"; v?: string }) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const apiKey = process.env.DEEPSEEK_API_KEY;
        if (!apiKey) return emit({ t: "error", v: `Assistant non configuré. ${KEY_HELP}` });
        // `authToken: null` : sans lui, le SDK joindrait un éventuel ANTHROPIC_AUTH_TOKEN de la machine.
        const client = new Anthropic({ apiKey, authToken: null, baseURL: BASE_URL });
        const page = pageContext(body.context);
        const live = await liveContext(body.context, request.signal);

        // Préfixe stable (DeepSeek le met en cache tout seul) : consignes puis contexte de la page.
        const system: Anthropic.TextBlockParam[] = [{ type: "text", text: SYSTEM_PROMPT }];
        if (page) system.push({ type: "text", text: page });

        // Le contexte « en direct » (question en cours, cluster) va avec le dernier message,
        // après le préfixe mis en cache.
        const messages: Anthropic.MessageParam[] = body.messages.map((m) => ({ role: m.role, content: m.content }));
        if (live) {
          const last = messages[messages.length - 1];
          last.content = [
            { type: "text", text: `<contexte_en_direct>\n${live}\n</contexte_en_direct>` },
            { type: "text", text: last.content as string },
          ];
        }

        const response = client.messages.stream(
          {
            model: MODEL,
            max_tokens: 64_000,
            output_config: { effort: EFFORT },
            system,
            messages,
          },
          { signal: request.signal },
        );

        for await (const event of response) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") emit({ t: "text", v: event.delta.text });
        }
        const final = await response.finalMessage();
        if (final.stop_reason === "refusal") emit({ t: "text", v: "\n\n_Je ne peux pas répondre à cette demande._" });
        if (final.stop_reason === "max_tokens") emit({ t: "text", v: "\n\n_(réponse coupée : trop longue)_" });
        emit({ t: "done" });
      } catch (error) {
        if (!request.signal.aborted) {
          console.error("[assistant]", error);
          emit({ t: "error", v: errorMessage(error) });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
