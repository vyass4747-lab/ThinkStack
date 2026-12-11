import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import api from "../api/axios";

const DOCUMENT_WELCOME = {
  id: 1,
  role: "assistant",
  content:
    "Hi — I have read this document. Ask me anything about it and I will quote the parts that matter.",
};

const WORKSPACE_WELCOME = {
  id: 1,
  role: "assistant",
  content:
    "Ask me about anything in this workspace. I can use its uploaded documents and notes.",
};

const Chat = () => {
  const navigate = useNavigate();
  const { workspaceId, documentId } = useParams();
  const welcomeMessage = documentId ? DOCUMENT_WELCOME : WORKSPACE_WELCOME;

  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [copyFailedMessageId, setCopyFailedMessageId] = useState(null);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const getDocument = async () => {
      if (!documentId) {
        setDocument(null);
        return;
      }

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

  useEffect(() => {
    let active = true;
    setMessages([welcomeMessage]);
    setQuestion("");
    setConversationLoading(true);
    setCopiedMessageId(null);
    setCopyFailedMessageId(null);

    const getConversation = async () => {
      try {
        const url = `/AI/workspace/${workspaceId}/chat/`;
        const response = documentId
          ? await api.get(url, { params: { document_id: Number(documentId) } })
          : await api.get(url);
        if (active) {
          setMessages(
            response.data.messages.length > 0
              ? response.data.messages
              : [welcomeMessage],
          );
        }
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
        } else if (active) {
          setMessages([
            welcomeMessage,
            {
              id: Date.now(),
              role: "assistant",
              content:
                "I could not load this conversation's earlier messages. You can still ask a new question.",
            },
          ]);
        }
      } finally {
        if (active) setConversationLoading(false);
      }
    };

    getConversation();
    return () => {
      active = false;
    };
  }, [workspaceId, documentId, navigate, welcomeMessage]);

  const SendQuestion = async () => {
    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading || conversationLoading) return;

    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", content: trimmedQuestion },
    ]);
    setQuestion("");
    setLoading(true);

    try {
      const response = await api.post(`/AI/workspace/${workspaceId}/chat/`, {
        question: trimmedQuestion,
        document_id: documentId ? Number(documentId) : null,
      });

      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, role: "assistant", content: response.data.answer },
      ]);
    } catch (requestError) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content:
            requestError.response?.data?.detail ||
            "That question did not go through. Please try asking again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyAnswer = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      setCopyFailedMessageId(null);
    } catch {
      setCopiedMessageId(null);
      setCopyFailedMessageId(message.id);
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
              {documentId ? "asking" : "workspace assistant"}
            </p>
            <h1 className="truncate text-[1.05rem] leading-tight">
              {documentId ? document?.title || "Document chat" : "Workspace chat"}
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

                  <div className="order-1 flex min-w-0 flex-col items-start gap-1">
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "whitespace-pre-wrap"
                          : "chat-markdown"
                      }`}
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
                      {isUser ? (
                        message.content
                      ) : (
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      )}
                    </div>
                    {!isUser ? (
                      <button
                        type="button"
                        className="btn btn--quiet btn--sm"
                        onClick={() => copyAnswer(message)}
                        aria-label="Copy assistant answer"
                      >
                        {copiedMessageId === message.id
                          ? "Copied"
                          : copyFailedMessageId === message.id
                            ? "Copy failed"
                            : "Copy"}
                      </button>
                    ) : null}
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
              disabled={loading || conversationLoading}
              rows={1}
              placeholder={
                documentId
                  ? "Ask anything about this document…"
                  : "Ask about workspace documents and notes…"
              }
              className="field-input max-h-40 min-h-[46px] flex-1 resize-none border-transparent bg-transparent focus:shadow-none"
            />

            <button
              onClick={SendQuestion}
              disabled={loading || conversationLoading || !question.trim()}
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
