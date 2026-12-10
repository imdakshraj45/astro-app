"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { BirthInput } from "@/lib/types";
import { fetchPrediction } from "@/lib/api";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

export default function ChatPanel({ input }: { input: BirthInput }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(q: string) {
    if (!q.trim()) return;
    setError(null);
    setMessages((m) => [...m, { role: "user", content: q }]);
    setQuestion("");
    setLoading(true);
    try {
      const res = await fetchPrediction(input, q);
      setMessages((m) => [...m, { role: "assistant", content: res.reading }]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const suggestions = [
    "Give me a full life reading",
    "How is my career and finances?",
    "What about marriage and relationships?",
    "What is my current dasha bringing?",
  ];

  return (
    <div className="card chat">
      <h2>Ask the Astrologer (AI)</h2>
      <div className="suggestions">
        {suggestions.map((s) => (
          <button key={s} className="chip" onClick={() => ask(s)} disabled={loading}>
            {s}
          </button>
        ))}
      </div>

      <div className="messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.role === "assistant" ? (
              <ReactMarkdown>{m.content}</ReactMarkdown>
            ) : (
              m.content
            )}
          </div>
        ))}
        {loading && <div className="msg assistant">Consulting the charts…</div>}
        {error && <div className="msg error">{error}</div>}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <input
          type="text"
          value={question}
          placeholder="Ask anything about this chart…"
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          Ask
        </button>
      </form>
    </div>
  );
}
