import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, User, Loader2, Globe, Cpu, Trash2 } from "lucide-react";
import { TestSession } from "../types";

interface AiAssistantViewProps {
  session: TestSession;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ url: string; title?: string }>;
}

const SUGGESTED_PROMPTS = [
  "Summarize the highest-risk defects in this session",
  "Suggest 5 negative edge-case tests for the core modules",
  "Draft a concise stakeholder sign-off summary",
  "What accessibility issues should we fix first?",
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({ session }) => {
  const buildWelcomeMessage = (s: TestSession): Message => ({
    role: "assistant",
    content: `Ready to analyze session **${s.id}** for **${s.assignment.projectName}** (${s.url}). Select a Gemini model or enable Search Grounding for live QA research.`,
  });

  const [messages, setMessages] = useState<Message[]>([buildWelcomeMessage(session)]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-helium");
  const [useSearch, setUseSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([buildWelcomeMessage(session)]);
  }, [session.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    setInput("");
    const nextMessages: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages,
          sessionContext: session,
          model: selectedModel,
          useSearch,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to communicate with AI Assistant");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply, sources: data.sources },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Error: ${err?.message || "Failed to generate AI response."}` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const handleClear = () => {
    setMessages([buildWelcomeMessage(session)]);
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto h-[calc(100vh-4rem)] flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-line pb-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-ink tracking-tight">AI Testing Assistant</h2>
          <p className="text-sm text-ink-muted mt-1">
            Multi-model QA reasoning with optional live Google Search grounding.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 h-9 px-3 bg-surface border border-line rounded-lg">
            <Cpu className="w-3.5 h-3.5 text-accent-ink shrink-0" />
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              aria-label="Select AI model"
              className="bg-transparent text-xs text-ink-secondary font-mono focus:outline-none cursor-pointer"
            >
              <option value="gemini-helium" className="bg-surface">gemini-helium (General QA)</option>
              <option value="gemini-4-carbon" className="bg-surface">gemini-4-carbon (Deep Reasoning)</option>
              <option value="gemini-4-neon" className="bg-surface">gemini-4-neon (Complex Interactive)</option>
              <option value="gemini-3.5-flash-lite" className="bg-surface">gemini-3.5-flash-lite (Fast Triage)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 h-9 px-3 bg-surface border border-line rounded-lg cursor-pointer text-xs text-ink-secondary hover:text-ink">
            <input
              type="checkbox"
              checked={useSearch}
              onChange={(e) => setUseSearch(e.target.checked)}
              className="w-3.5 h-3.5 rounded bg-canvas border-line-strong accent-teal-700"
            />
            <Globe className="w-3.5 h-3.5 text-accent-ink" />
            <span>Search Grounding</span>
          </label>

          <button
            type="button"
            onClick={handleClear}
            className="h-9 px-3 bg-surface hover:bg-surface-subtle border border-line rounded-lg text-xs text-ink-secondary flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Quick Suggested Prompts */}
      <div className="flex flex-wrap gap-2 shrink-0">
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isLoading}
            onClick={() => sendPrompt(prompt)}
            className="px-3 py-1.5 bg-surface hover:bg-surface-subtle border border-line hover:border-line-strong rounded-lg text-xs text-ink-secondary hover:text-ink disabled:opacity-50 cursor-pointer transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages */}
      <div className="flex-1 bg-surface border border-line rounded-xl p-5 overflow-y-auto space-y-5 min-h-0">
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          return (
            <div key={idx} className={`flex items-start gap-3.5 ${isUser ? "flex-row-reverse" : ""}`}>
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isUser
                    ? "bg-accent text-white"
                    : "bg-canvas text-accent-ink border border-line"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-2xl px-4 py-3 rounded-xl text-sm leading-relaxed ${
                  isUser
                    ? "bg-accent text-white"
                    : "bg-canvas text-ink-secondary border border-line space-y-3"
                }`}
              >
                <div className="whitespace-pre-wrap">{isUser ? msg.content : renderFormattedText(msg.content)}</div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-2.5 border-t border-line space-y-1.5">
                    <div className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Globe className="w-3 h-3 text-accent-ink" />
                      <span>Grounded Sources</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {msg.sources.map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs bg-surface hover:bg-surface-subtle text-accent-ink px-2.5 py-1 rounded-md border border-line truncate max-w-xs"
                        >
                          {src.title || src.url}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-lg bg-canvas text-accent-ink border border-line flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-canvas text-ink-muted border border-line px-4 py-3 rounded-xl text-sm">
              Reasoning with <span className="font-mono text-ink-secondary">{selectedModel}</span>
              {useSearch ? " + Search Grounding" : ""}...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2.5 bg-surface border border-line p-2 rounded-xl shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about failures, edge cases, regression scope, or QA standards..."
          aria-label="Ask AI testing assistant"
          className="flex-1 h-10 bg-canvas border border-line rounded-lg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="h-10 px-4 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
