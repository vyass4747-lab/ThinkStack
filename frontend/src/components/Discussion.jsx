import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const displayName = (sender) =>
  sender?.name || sender?.first_name || sender?.username || "Member";

const Discussion = () => {
  const navigate = useNavigate();
  const { workspaceId } = useParams();
  const [workspace, setWorkspace] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [parent, setParent] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [replies, setReplies] = useState({});
  const [replyLoading, setReplyLoading] = useState(null);
  const endRef = useRef(null);

  const loadMessages = async (quiet = false) => {
    try {
      const response = await api.get(`/workspace/${workspaceId}/discussion/`);
      const payload = response.data.results || response.data;
      setMessages(Array.isArray(payload) ? payload : []);
      if (!quiet) setError("");
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        navigate("/");
      } else if (!quiet) {
        setError("Discussion could not be loaded.");
      }
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [workspaceResponse, profileResponse] = await Promise.all([
          api.get(`/workspace/${workspaceId}/`),
          api.get("/account/profile/"),
        ]);
        setWorkspace(workspaceResponse.data);
        setCurrentUser(profileResponse.data?.data || null);
        await loadMessages();
        await api.post(`/workspace/${workspaceId}/discussion/read/`);
        const unreadResponse = await api.get(
          `/workspace/${workspaceId}/discussion/unread-count/`
        );
        setUnreadCount(unreadResponse.data.unread_count || 0);
      } catch (requestError) {
        if (requestError.response?.status === 401) navigate("/");
        else setError("Discussion could not be loaded.");
      }
    };
    load();
    const interval = window.setInterval(() => loadMessages(true), 5000);
    return () => window.clearInterval(interval);
  }, [workspaceId, navigate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError("");
    try {
      await api.post(`/workspace/${workspaceId}/discussion/`, {
        content: trimmed,
        parent: parent?.id || null,
        client_message_id:
          globalThis.crypto?.randomUUID?.() ||
          `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setContent("");
      setParent(null);
      await loadMessages(true);
      await api.post(`/workspace/${workspaceId}/discussion/read/`);
    } catch (requestError) {
      setError(
        requestError.response?.data?.content?.[0] ||
        requestError.response?.data?.detail ||
        "Message could not be sent."
      );
    } finally {
      setSending(false);
    }
  };

  const loadReplies = async (messageId) => {
    if (replies[messageId]) {
      setReplies((current) => {
        const next = { ...current };
        delete next[messageId];
        return next;
      });
      return;
    }
    setReplyLoading(messageId);
    try {
      const response = await api.get(
        `/workspace/${workspaceId}/discussion/${messageId}/replies/`
      );
      const payload = response.data.results || response.data;
      setReplies((current) => ({
        ...current,
        [messageId]: Array.isArray(payload) ? payload : [],
      }));
    } catch {
      setError("Replies could not be loaded.");
    } finally {
      setReplyLoading(null);
    }
  };

  const saveEdit = async (messageId) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;
    try {
      await api.patch(`/workspace/${workspaceId}/discussion/${messageId}/`, {
        content: trimmed,
      });
      setEditingId(null);
      setEditingContent("");
      await loadMessages(true);
      setReplies({});
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Message could not be updated.");
    }
  };

  const deleteMessage = async (messageId) => {
    if (!window.confirm("Delete this discussion message?")) return;
    try {
      await api.delete(`/workspace/${workspaceId}/discussion/${messageId}/`);
      await loadMessages(true);
      setReplies({});
    } catch (requestError) {
      setError(requestError.response?.data?.detail || "Message could not be deleted.");
    }
  };

  const renderMessage = (message, isReply = false) => {
    const isOwner = workspace?.is_owner;
    const canManage =
      message.sender?.id === currentUser?.id ||
      isOwner ||
      message.can_manage;
    const canEdit = message.sender?.id === currentUser?.id;

    return (
      <div
        key={message.id}
        className={isReply ? "ml-8 border-l pl-4" : ""}
        style={{ borderColor: "rgba(27,23,20,0.14)" }}
      >
        <div className="rounded-xl border border-[rgba(27,23,20,0.12)] bg-[color:var(--card)] p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-sm font-semibold">
                {displayName(message.sender)}
              </span>
              <span className="mono ml-2 text-[0.56rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                {new Date(message.created_at).toLocaleString()}
              </span>
            </div>
            <div className="flex gap-1">
              {!isReply ? (
                <button
                  className="btn btn--quiet btn--sm"
                  onClick={() => setParent(message)}
                >
                  Reply
                </button>
              ) : null}
              {canEdit ? (
                <button
                  className="btn btn--quiet btn--sm"
                  onClick={() => {
                    setEditingId(message.id);
                    setEditingContent(message.content);
                  }}
                >
                  Edit
                </button>
              ) : null}
              {canManage ? (
                <button
                  className="btn btn--quiet btn--sm"
                  onClick={() => deleteMessage(message.id)}
                >
                  Delete
                </button>
              ) : null}
            </div>
          </div>

          {editingId === message.id ? (
            <div className="mt-3 flex gap-2">
              <textarea
                className="field-input min-h-[70px] flex-1"
                value={editingContent}
                onChange={(event) => setEditingContent(event.target.value)}
              />
              <button
                className="btn btn--accent btn--sm"
                onClick={() => saveEdit(message.id)}
              >
                Save
              </button>
            </div>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="eyebrow">Team discussion</p>
          <h2 className="mt-1">{workspace?.title || "Workspace"}</h2>
        </div>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => navigate(`/workspace/${workspaceId}`)}
        >
          ← Back to workspace
        </button>
      </div>

      {error ? (
        <div className="alert mb-4" role="alert">
          <span aria-hidden="true">▲</span>
          <span>{error}</span>
        </div>
      ) : null}

      {unreadCount > 0 ? (
        <p className="mono mb-3 text-[0.58rem] uppercase tracking-[0.12em] text-[color:var(--clay)]">
          {unreadCount} unread message{unreadCount === 1 ? "" : "s"}
        </p>
      ) : null}

      <section className="paper-card p-4 sm:p-5">
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="stitched px-4 py-8 text-center text-sm text-[color:var(--ink-soft)]">
              No messages yet. Start the workspace conversation.
            </p>
          ) : (
            messages.map((message) => (
              <div key={message.id} className="space-y-2">
                {renderMessage(message)}
                {(message.reply_count || 0) > 0 ? (
                  <button
                    className="ml-2 btn btn--quiet btn--sm"
                    onClick={() => loadReplies(message.id)}
                  >
                    {replyLoading === message.id
                      ? "Loading…"
                      : replies[message.id]
                        ? "Hide replies"
                        : `${message.reply_count} reply${message.reply_count === 1 ? "" : "s"}`}
                  </button>
                ) : null}
                {replies[message.id]?.map((reply) => renderMessage(reply, true))}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {parent ? (
          <div className="mt-3 flex items-center justify-between rounded-lg bg-[rgba(224,163,36,0.12)] px-3 py-2 text-xs">
            <span>
              Replying to {displayName(parent.sender)}
            </span>
            <button className="btn btn--quiet btn--sm" onClick={() => setParent(null)}>
              Cancel
            </button>
          </div>
        ) : null}

        <form onSubmit={sendMessage} className="mt-3 flex items-end gap-2">
          <textarea
            className="field-input min-h-[46px] flex-1 resize-none"
            rows={2}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write a message or mention @username…"
          />
          <button
            type="submit"
            className="btn btn--accent h-[46px]"
            disabled={sending || !content.trim()}
          >
            {sending ? "Sending…" : "Send"}
          </button>
        </form>
      </section>
    </div>
  );
};

export default Discussion;
