import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const WELCOME = {
  id: 1,
  role: "assistant",
  content:
    "Hi — I have read this document. Ask me anything about it and I will quote the parts that matter.",
};

const Chat = () => {
  const navigate = useNavigate();
  const { workspaceId, documentId } = useParams();

  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([WELCOME]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const getDocument = async () => {
      try {
        const response = await api.get(
          `/documents/workspace/${workspaceId}/document/${documentId}/`
        );
        setDocument(response.data);
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
        }
      }
    };

    getDocument();
  }, [workspaceId, documentId, navigate]);

  const SendQuestion = async () => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", content: trimmedQuestion },
    ]);
    setQuestion("");
    setLoading(true);

    try {
      const response = await api.post(`/AI/workspace/${workspaceId}/chat/`, {
        question: trimmedQuestion,
        document_id: Number(documentId),
      });

      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, role: "assistant", content: response.data.answer },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: "That question did not go through. Please try asking again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const HandleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      SendQuestion();
    }
  };

  return (
    <div className="page flex min-h-[calc(100vh-8rem)] flex-col">
      <div className="paper-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => navigate(`/workspace/${workspaceId}`)}
            className="btn btn--ghost btn--sm"
            aria-label="Back to workspace"
          >
            ←
          </button>

          <div className="min-w-0">
            <p className="mono text-[0.58rem] uppercase tracking-[0.18em] text-[color:var(--muted)]">
              asking
            </p>
            <h1 className="truncate text-[1.05rem] leading-tight">
              {document?.title || "Document chat"}
            </h1>
          </div>
        </div>

        <span className="chip chip--live">assistant ready</span>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-4">
        <div className="flex-1 space-y-4 overflow-y-auto pb-2">
          {messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`order-2 flex max-w-[85%] gap-2.5 sm:max-w-[72%] ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className="order-2 grid h-8 w-8 flex-none place-items-center rounded-full border-[1.5px] border-[color:var(--ink)] text-[0.6rem] font-bold uppercase"
                    style={{
                      background: isUser ? "var(--ink)" : "var(--gold)",
                      color: isUser ? "#fffaf0" : "var(--ink)",
                    }}
                    aria-hidden="true"
                  >
                    {isUser ? "you" : "ts"}
                  </div>

                  <div
                    className="order-1 whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed"
                    style={
                      isUser
                        ? {
                            background: "var(--ink)",
                            color: "#fdf7ec",
                            borderTopRightRadius: 6,
                          }
                        : {
                            background: "var(--card)",
                            color: "var(--ink-soft)",
                            border: "1.5px solid color-mix(in srgb, var(--ink) 16%, transparent)",
                            borderTopLeftRadius: 6,
                          }
                    }
                  >
                    {message.content}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 flex-none place-items-center rounded-full border-[1.5px] border-[color:var(--ink)] bg-[color:var(--gold)] text-[0.6rem] font-bold uppercase">
                ts
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl border-[1.5px] border-[color:rgba(27,23,20,0.16)] bg-[color:var(--card)] px-5 py-4">
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-[color:var(--muted)]"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="paper-card p-3">
          <div className="flex items-end gap-2.5">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={HandleKeyDown}
              disabled={loading}
              rows={1}
              placeholder="Ask anything about this document…"
              className="field-input max-h-40 min-h-[46px] flex-1 resize-none border-transparent bg-transparent focus:shadow-none"
            />

            <button
              onClick={SendQuestion}
              disabled={loading || !question.trim()}
              className="btn btn--accent h-[46px] w-[46px] flex-none p-0 text-lg"
              aria-label="Send question"
            >
              ➤
            </button>
          </div>

          <p className="mono px-2 pt-2 text-[0.56rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
            enter to send · shift + enter for a new line
          </p>
        </div>
      </div>
    </div>
  );
};

export default Chat;
