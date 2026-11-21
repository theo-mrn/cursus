"use client";

import { useEffect } from "react";
import { useAssistant, type AssistantContext } from "./assistant-provider";

/** Indique à l'assistant sur quelle leçon on se trouve. */
export function AssistantContextSetter(props: AssistantContext) {
  const { setContext } = useAssistant();
  const { lessonId, lessonTitle, trackTitle } = props;
  useEffect(() => {
    setContext({ lessonId, lessonTitle, trackTitle });
    return () => setContext(null);
  }, [lessonId, lessonTitle, trackTitle, setContext]);
  return null;
}
