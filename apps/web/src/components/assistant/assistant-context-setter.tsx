"use client";

import { useEffect } from "react";
import type { AssistantPageContext } from "@/lib/assistant/context";
import { useAssistant } from "./assistant-provider";

/** Indique à l'assistant sur quelle page on se trouve (leçon ou lab). */
export function AssistantContextSetter({ title, page }: { title: string; page: AssistantPageContext }) {
  const { setContext } = useAssistant();
  const key = JSON.stringify(page);
  useEffect(() => {
    setContext({ title, page: JSON.parse(key) as AssistantPageContext });
    return () => setContext(null);
  }, [title, key, setContext]);
  return null;
}
