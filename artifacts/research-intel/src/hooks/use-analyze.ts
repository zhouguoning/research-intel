import { useState, useCallback, useRef } from "react";
import type { AnalyzeResearchBody } from "@workspace/api-client-react";

export function useAnalyze() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [contentStream, setContentStream] = useState("");
  const [parsedResult, setParsedResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const analyze = useCallback(async (body: AnalyzeResearchBody) => {
    setIsStreaming(true);
    setContentStream("");
    setParsedResult(null);
    setError(null);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/research/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            if (!dataStr) continue;

            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                break;
              } else if (data.content) {
                fullContent += data.content;
                setContentStream(fullContent);
              }
            } catch (e) {
              // ignore parse errors for incomplete chunks
            }
          }
        }
      }

      try {
        const parsed = JSON.parse(fullContent);
        setParsedResult(parsed);
      } catch (e) {
        // Handle case where AI didn't return valid JSON
        console.error("Failed to parse JSON result", e);
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setError(err.message || "An error occurred during analysis");
      }
    } finally {
      setIsStreaming(false);
    }
  }, []);

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return { analyze, cancel, isStreaming, contentStream, parsedResult, error };
}
