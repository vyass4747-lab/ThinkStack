import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Avatar, Badge, Button, EmptyState, Icon, Skeleton } from "./ui";

const displayName = (sender) =>
  sender?.name || sender?.first_name || sender?.username || "Member";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Unknown time";

const Discussion = () => {
  const navigate = useNavigate();
  const { workspaceId } = useParams();
  const [workspace, setWorkspace] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [parent, setParent] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState("");
  const [replies, setReplies] = useState({});
  const [replyLoading, setReplyLoading] = useState(null);
  const endRef = useRef(null);

  const loadMessages = useCallback(
    async (quiet = false) => {
      try {
        const response = await api.get(
          `/workspace/${workspaceId}/discussion/`
        );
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
    },
    [workspaceId, navigate]
  );

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [workspaceResponse, profileResponse] = await Promise.all([
          api.get(`/workspace/${workspaceId}/`),
          api.get("/account/profile/"),
        ]);
        if (!active) return;
        setWorkspace(workspaceResponse.data);
        setCurrentUser(profileResponse.data?.data || null);
        await loadMessages();
        await api.post(`/workspace/${workspaceId}/discussion/read/`);
        const unreadResponse = await api.get(
          `/workspace/${workspaceId}/discussion/unread-count/`
        );
        if (active) setUnreadCount(unreadResponse.data.unread_count || 0);
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) navigate("/");
        else setError("Discussion could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    const interval = window.setInterval(() => loadMessages(true), 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [workspaceId, navigate, loadMessages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
      setError("");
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
      await api.patch(
        `/workspace/${workspaceId}/discussion/${messageId}/`,
        { content: trimmed }
      );
      setEditingId(null);
      setEditingContent("");
      await loadMessages(true);
      setReplies({});
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail || "Message could not be updated."
      );
    }
  };

  const deleteMessage = async (messageId) => {
    if (!window.confirm("Delete this discussion message?")) return;
    try {
      await api.delete(
        `/workspace/${workspaceId}/discussion/${messageId}/`
      );
      await loadMessages(true);
      setReplies({});
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail || "Message could not be deleted."
      );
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
      <article
        key={message.id}
        className={`discussion-message ${isReply ? "is-reply" : ""}`}
      >
        <Avatar name={displayName(message.sender)} size="sm" />
        <div>
          <header>
            <div>
              <strong>{displayName(message.sender)}</strong>
              <time>{formatDate(message.created_at)}</time>
            </div>
            <div className="discussion-message__actions">
              {!isReply ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => setParent(message)}
                >
                  Reply
                </Button>
              ) : null}
              {canEdit ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    setEditingId(message.id);
                    setEditingContent(message.content);
                  }}
                >
                  Edit
                </Button>
              ) : null}
              {canManage ? (
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => deleteMessage(message.id)}
                >
                  Delete
                </Button>
              ) : null}
            </div>
          </header>

          {editingId === message.id ? (
            <div className="discussion-message__edit">
              <textarea
                value={editingContent}
                onChange={(event) => setEditingContent(event.target.value)}
                aria-label="Edit discussion message"
              />
              <div>
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!editingContent.trim()}
                  onClick={() => saveEdit(message.id)}
                >
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <p>{message.content}</p>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="page discussion-page">
      <header className="discussion-header">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/workspace/${workspaceId}`)}
          >
            <Icon name="chevron" size={15} className="is-flipped" /> Workspace
          </Button>
          <p className="page-eyebrow">Team discussion</p>
          <h1>{workspace?.title || "Workspace discussion"}</h1>
          <p>Technical conversation, replies, and decisions in one thread.</p>
        </div>
        {unreadCount > 0 ? (
          <Badge tone="brass">
            {unreadCount} unread
          </Badge>
        ) : null}
      </header>

      {error ? (
        <div className="page-alert" role="alert">{error}</div>
      ) : null}

      <div className="discussion-layout">
        <section className="discussion-thread">
          <div className="discussion-thread__head">
            <div>
              <p className="page-eyebrow">Conversation</p>
              <h2>Workspace thread</h2>
            </div>
            <span>{messages.length} message{messages.length === 1 ? "" : "s"}</span>
          </div>

          <div className="discussion-thread__messages">
            {loading ? (
              <div className="discussion-loading">
                {[0, 1, 2].map((key) => (
                  <div key={key}>
                    <Skeleton />
                    <Skeleton />
                    <Skeleton />
                  </div>
                ))}
              </div>
            ) : messages.length === 0 ? (
              <EmptyState
                icon="discussion"
                title="No messages yet"
                description="Start the workspace conversation with a technical update or question."
              />
            ) : (
              messages.map((message) => (
                <div key={message.id}>
                  {renderMessage(message)}
                  {(message.reply_count || 0) > 0 ? (
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={replyLoading === message.id}
                      onClick={() => loadReplies(message.id)}
                    >
                      {replyLoading === message.id
                        ? "Loading…"
                        : replies[message.id]
                          ? "Hide replies"
                          : `${message.reply_count} reply${message.reply_count === 1 ? "" : "s"}`}
                    </Button>
                  ) : null}
                  {replies[message.id]?.map((reply) =>
                    renderMessage(reply, true)
                  )}
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          {parent ? (
            <div className="discussion-replying">
              <span>
                Replying to <strong>{displayName(parent.sender)}</strong>
              </span>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => setParent(null)}
              >
                Cancel
              </Button>
            </div>
          ) : null}

          <form onSubmit={sendMessage} className="discussion-composer">
            <textarea
              rows={3}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write a technical update or question…"
              aria-label="Discussion message"
            />
            <div>
              <small>Messages refresh automatically</small>
              <Button
                type="submit"
                disabled={sending || !content.trim()}
              >
                {sending ? "Sending…" : "Send message"}
              </Button>
            </div>
          </form>
        </section>

        <aside className="discussion-context">
          <p className="page-eyebrow">Workspace context</p>
          <h2>{workspace?.title || "Workspace"}</h2>
          <p>{workspace?.description || "No description yet."}</p>
          <div>
            <span>
              <small>Role</small>
              <strong>
                {workspace?.role ||
                  (workspace?.is_owner ? "Owner" : "Member")}
              </strong>
            </span>
            <span>
              <small>Unread</small>
              <strong>{unreadCount}</strong>
            </span>
          </div>
          <Button
            variant="ghost"
            onClick={() => navigate(`/workspace/${workspaceId}`)}
          >
            Open workspace
          </Button>
        </aside>
      </div>
    </div>
  );
};

export default Discussion;
