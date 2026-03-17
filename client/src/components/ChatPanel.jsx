import { useEffect, useRef } from "react";
import { MessageSquare, Loader2 } from "lucide-react";
import { cn } from "../lib/utils";

/**
 * Renders the conversation history as chat bubbles.
 *
 * Props:
 *   messages: { role: "user" | "assistant" | "system", text: string }[]
 *   isStreaming: boolean
 */
export default function ChatPanel({ messages, isStreaming }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-center px-3">
        <MessageSquare className="h-6 w-6 text-dim mb-2" />
        <p className="text-[10px] text-dim">
          Conversation history will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-2">
      {messages.map((msg, i) => (
        <ChatBubble key={i} role={msg.role} text={msg.text} />
      ))}

      {isStreaming && (
        <div className="flex justify-start">
          <div className="flex items-center gap-2 bg-card border border-[var(--border)] text-accent rounded-2xl rounded-bl-sm px-3 py-2.5 text-xs font-medium shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Generating…
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

function ChatBubble({ role, text }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] px-3.5 py-2.5 text-[11px] leading-relaxed rounded-2xl rounded-br-sm text-bg font-medium shadow-sm"
          style={{ background: "linear-gradient(135deg,var(--accent),var(--purple))" }}>
          {text}
        </div>
      </div>
    );
  }

  if (role === "assistant") {
    return (
      <div className="flex justify-start">
        <div className="max-w-[92%] bg-card border border-[var(--border)] rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 mb-1.5 text-[8px] font-bold uppercase tracking-widest text-accent">
            <MessageSquare className="h-2.5 w-2.5" /> Insight AI
          </div>
          <p className="text-[11px] text-label leading-relaxed">{text}</p>
        </div>
      </div>
    );
  }

  // system
  return (
    <div className="flex justify-center">
      <p className="text-[10px] text-dim italic text-center px-2">{text}</p>
    </div>
  );
}
