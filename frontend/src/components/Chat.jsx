import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import api from "../api/axios";
import { Badge, Button, Icon, Skeleton } from "./ui";

const DOCUMENT_WELCOME = {
  id: "document-welcome",
  role: "assistant",
  content:
    "This conversation is focused on the selected document. Ask for a summary, a technical comparison, or a specific implementation detail.",
};

const WORKSPACE_WELCOME = {
  id: "workspace-welcome",
  role: "assistant",
  content:
    "Ask about documents and notes in this workspace. Responses are generated from the workspace knowledge available to the assistant.",
};

const Chat = () => {
  const navigate = useNavigate();
  const { workspaceId, documentId } = useParams();
  const welcomeMessage = documentId ? DOCUMENT_WELCOME : WORKSPACE_WELCOME;

  const [workspace, setWorkspace] = useState(null);
  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([welcomeMessage]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationLoading, setConversationLoading] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [copyFailedMessageId, setCopyFailedMessageId] = useState(null);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const messageRefs = useRef({});

  useEffect(() => {
    let active = true;

    const loadContext = async () => {
      try {
        const [workspaceResponse, documentResponse] = await Promise.all([
          api.get(`/workspace/${workspaceId}/`),
          documentId
            ? api.get(
                `/documents/workspace/${workspaceId}/document/${documentId}/`
              )
            : Promise.resolve(null),
        ]);
        if (!active) return;
        setWorkspace(workspaceResponse.data);
        setDocument(documentResponse?.data || null);
        setError("");
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("The knowledge context could not be loaded.");
      }
    };

    loadContext();
    return () => {
      active = false;
    };
  }, [workspaceId, documentId, navigate]);

  useEffect(() => {
    let active = true;

    const loadConversation = async () => {
      setMessages([welcomeMessage]);
      setQuestion("");
      setConversationLoading(true);
      setCopiedMessageId(null);
      setCopyFailedMessageId(null);
      try {
        const url = `/AI/workspace/${workspaceId}/chat/`;
        const response = documentId
          ? await api.get(url, {
              params: { document_id: Number(documentId) },
            })
          : await api.get(url);
        if (!active) return;
        const history = Array.isArray(response.data.messages)
          ? response.data.messages
          : [];
        setMessages(history.length > 0 ? history : [welcomeMessage]);
        setError("");
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("Earlier conversation history could not be loaded.");
        setMessages([
          welcomeMessage,
          {
            id: `load-error-${Date.now()}`,
            role: "assistant",
            content:
              "Earlier messages could not be loaded. You can still ask a new question.",
          },
        ]);
      } finally {
        if (active) setConversationLoading(false);
      }
    };

    loadConversation();
    return () => {
      active = false;
    };
  }, [workspaceId, documentId, navigate, welcomeMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [messages, loading]);

  const questions = useMemo(
    () => messages.filter((message) => message.role === "user"),
    [messages]
  );

  const sendQuestion = async () => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || loading || conversationLoading) return;

    setMessages((current) => [
      ...current,
      {
        id: `question-${Date.now()}`,
        role: "user",
        content: trimmedQuestion,
      },
    ]);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await api.post(`/AI/workspace/${workspaceId}/chat/`, {
        question: trimmedQuestion,
        document_id: documentId ? Number(documentId) : null,
      });
      setMessages((current) => [
        ...current,
        {
          id: `answer-${Date.now()}`,
          role: "assistant",
          content: response.data.answer || "No answer was returned.",
        },
      ]);
    } catch (requestError) {
      const fallback =
        requestError.response?.data?.detail ||
        "That question did not go through. Please try again.";
      setError(fallback);
      setMessages((current) => [
        ...current,
        {
          id: `answer-error-${Date.now()}`,
          role: "assistant",
          content: fallback,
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

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendQuestion();
    }
  };

  const scrollToMessage = (id) => {
    messageRefs.current[id]?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="page chat-page">
      <header className="chat-header">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/workspace/${workspaceId}`)}
          >
            <Icon name="chevron" size={15} className="is-flipped" /> Workspace
          </Button>
          <p className="page-eyebrow">AI Knowledge</p>
          <h1>{documentId ? document?.title || "Document research" : "Workspace research"}</h1>
          <p>
            {documentId
              ? "Focused retrieval for a single document."
              : "Retrieve answers across workspace documents and notes."}
          </p>
        </div>
        <Badge tone="brass">{documentId ? "Document scope" : "Workspace scope"}</Badge>
      </header>

      {error ? (
        <div className="page-alert" role="alert">{error}</div>
      ) : null}

      <div className="chat-layout">
        <aside className="chat-context">
          <div>
            <p className="page-eyebrow">Current context</p>
            <h2>{documentId ? "Document" : "Workspace"}</h2>
          </div>

          <div className="chat-context__source">
            <span>
              <Icon name={documentId ? "document" : "workspace"} size={18} />
            </span>
            <div>
              <strong>
                {documentId
                  ? document?.title || "Loading document…"
                  : workspace?.title || "Loading workspace…"}
              </strong>
              <small>
                {documentId
                  ? "Answers are scoped to this document"
                  : "Answers can use workspace documents and notes"}
              </small>
            </div>
          </div>

          <div className="chat-context__history">
            <p className="page-eyebrow">This conversation</p>
            {conversationLoading ? (
              <div className="chat-context__loading">
                <Skeleton />
                <Skeleton />
                <Skeleton />
              </div>
            ) : questions.length === 0 ? (
              <p className="chat-context__empty">Questions will appear here.</p>
            ) : (
              questions.map((message, index) => (
                <button
                  type="button"
                  key={message.id}
                  onClick={() => scrollToMessage(message.id)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{message.content}</strong>
                </button>
              ))
            )}
          </div>

          <div className="chat-context__note">
            <Icon name="spark" size={16} />
            <p>
              The current API returns answer text and conversation history. Citation
              details are shown only when the answer itself includes them.
            </p>
          </div>
        </aside>

        <main className="chat-conversation">
          <div className="chat-conversation__messages">
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={message.id}
                  ref={(node) => {
                    messageRefs.current[message.id] = node;
                  }}
                  className={`chat-message ${isUser ? "is-user" : "is-assistant"}`}
                >
                  <span className="chat-message__avatar">
                    {isUser ? "YOU" : "TS"}
                  </span>
                  <div>
                    <div className="chat-message__content">
                      {isUser ? (
                        message.content
                      ) : (
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      )}
                    </div>
                    {!isUser ? (
                      <Button
                        variant="quiet"
                        size="sm"
                        onClick={() => copyAnswer(message)}
                        aria-label="Copy assistant answer"
                      >
                        {copiedMessageId === message.id
                          ? "Copied"
                          : copyFailedMessageId === message.id
                            ? "Copy failed"
                            : "Copy"}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {loading ? (
              <div className="chat-message is-assistant">
                <span className="chat-message__avatar">TS</span>
                <div className="chat-message__loading">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            ) : null}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-composer">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading || conversationLoading}
              rows={2}
              placeholder={
                documentId
                  ? "Ask anything about this document…"
                  : "Ask about workspace documents and notes…"
              }
              aria-label="Ask a knowledge question"
            />
            <Button
              size="icon"
              disabled={
                loading || conversationLoading || !question.trim()
              }
              onClick={sendQuestion}
              aria-label="Send question"
            >
              <Icon name="chevron" size={18} />
            </Button>
            <small>Enter to send · Shift + Enter for a new line</small>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Chat;
