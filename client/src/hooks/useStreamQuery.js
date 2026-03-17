import { useState, useRef, useCallback } from "react";

const API = "";

function parseResult(raw) {
  try { return JSON.parse(raw); }
  catch {
    const m = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/) || raw.match(/(\{[\s\S]*\})/);
    if (!m) throw new Error("No valid JSON in response");
    return JSON.parse(m[1]);
  }
}

/**
 * Encapsulates Gemini SSE streaming. Returns:
 *  - submit(queryText)  — kick off a stream
 *  - streaming          — boolean
 *  - streamLen          — chars received so far (drives progress bar steps)
 *  - error              — error string or null
 *  - lastQuery          — last submitted query text
 *  - setError           — clear/set error externally
 *  - abortRef           — AbortController ref (call abortRef.current.abort())
 */
export function useStreamQuery({ dataset, history, activeFilters, dateRange, onResult, onHistoryEntry }) {
  const [streaming, setStreaming]   = useState(false);
  const [streamLen, setStreamLen]   = useState(0);
  const [error, setError]           = useState(null);
  const [lastQuery, setLastQuery]   = useState("");
  const abortRef                    = useRef(null);

  const submit = useCallback(async (queryText) => {
    const txt = queryText.trim();
    if (!txt || streaming) return;

    setLastQuery(txt);
    setStreaming(true);
    setStreamLen(0);
    setError(null);
    abortRef.current = new AbortController();

    try {
      const res = await fetch(`${API}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: txt,
          schema:       dataset?.schema,
          sampleData:   dataset?.sampleData,
          aggregations: dataset?.aggregations,
          history,
          filters:   activeFilters,
          dateRange,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) throw new Error(`Server error ${res.status}`);

      const reader = res.body.getReader();
      const dec    = new TextDecoder();
      let buf = "", fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });

        const lines = buf.split("\n\n");
        buf = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          let evt;
          try { evt = JSON.parse(line.slice(6)); } catch { continue; }

          if (evt.type === "chunk") {
            fullText += evt.text;
            setStreamLen(fullText.length);

          } else if (evt.type === "done") {
            const result = parseResult(evt.fullText || fullText);
            if (result.error) {
              setError(result.error);
            } else {
              onResult(result);
              onHistoryEntry({ role: "user", content: txt });
              onHistoryEntry({ role: "assistant", content: evt.fullText || fullText });
            }

          } else if (evt.type === "error") {
            throw new Error(evt.message);
          }
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message || "Generation failed");
    } finally {
      setStreaming(false);
      setStreamLen(0);
    }
  }, [streaming, dataset, history, activeFilters, dateRange, onResult, onHistoryEntry]);

  return { submit, streaming, streamLen, error, setError, lastQuery, abortRef };
}
