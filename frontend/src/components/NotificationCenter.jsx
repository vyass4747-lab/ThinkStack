import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { Badge, Button, EmptyState, Icon, Skeleton } from "./ui";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Unknown time";

const iconFor = (eventType) => {
  if (eventType?.includes("INVIT")) return "team";
  if (eventType?.includes("DISCUSSION")) return "discussion";
  if (eventType?.includes("DOCUMENT")) return "document";
  if (eventType?.includes("WORKSPACE")) return "workspace";
  return "notification";
};

const NotificationCenter = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [error, setError] = useState("");

  const loadNotifications = async () => {
    setRefreshing(true);
    try {
      const [listResponse, countResponse] = await Promise.all([
        api.get("workspace/notifications/?limit=100"),
        api.get("workspace/notifications/unread-count/"),
      ]);
      const results = listResponse.data.results || listResponse.data;
      setNotifications(Array.isArray(results) ? results : []);
      setUnreadCount(countResponse.data.count || 0);
      setError("");
    } catch {
      setError("Notifications could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [listResponse, countResponse] = await Promise.all([
          api.get("workspace/notifications/?limit=100"),
          api.get("workspace/notifications/unread-count/"),
        ]);
        if (!active) return;
        const results = listResponse.data.results || listResponse.data;
        setNotifications(Array.isArray(results) ? results : []);
        setUnreadCount(countResponse.data.count || 0);
        setError("");
      } catch {
        if (active) setError("Notifications could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const visibleNotifications = useMemo(
    () =>
      filter === "unread"
        ? notifications.filter((notification) => !notification.is_read)
        : notifications,
    [notifications, filter]
  );

  const markRead = async (notification) => {
    setMarkingId(notification.id);
    try {
      if (!notification.is_read) {
        await api.post(
          `workspace/notifications/${notification.id}/read/`
        );
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, is_read: true } : item
          )
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      }
      setError("");
      if (notification.link) navigate(notification.link);
    } catch {
      setError("That notification could not be marked as read.");
    } finally {
      setMarkingId(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await api.post("workspace/notifications/read-all/");
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
      setUnreadCount(0);
      setError("");
    } catch {
      setError("Notifications could not be marked as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="page notification-page">
      <header className="notification-page__header">
        <div>
          <p className="page-eyebrow">Communication</p>
          <h1>Notification centre</h1>
          <p>Review workspace invitations, team updates, and account activity.</p>
        </div>
        <div>
          <Badge tone="brass">{unreadCount} unread</Badge>
          <Button
            variant="ghost"
            disabled={refreshing}
            onClick={() => loadNotifications(true)}
          >
            <Icon name="notification" size={16} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
          <Button
            variant="primary"
            disabled={markingAll || unreadCount === 0}
            onClick={markAllRead}
          >
            {markingAll ? "Marking…" : "Mark all read"}
          </Button>
        </div>
      </header>

      {error ? (
        <div className="page-alert" role="alert">{error}</div>
      ) : null}

      <div className="notification-page__layout">
        <aside className="notification-page__filters">
          <p className="page-eyebrow">Views</p>
          <button
            type="button"
            className={filter === "all" ? "is-active" : ""}
            onClick={() => setFilter("all")}
          >
            <Icon name="notification" size={16} />
            All notifications
            <Badge>{notifications.length}</Badge>
          </button>
          <button
            type="button"
            className={filter === "unread" ? "is-active" : ""}
            onClick={() => setFilter("unread")}
          >
            <Icon name="spark" size={16} />
            Unread
            <Badge tone="brass">{unreadCount}</Badge>
          </button>
        </aside>

        <section className="notification-page__list">
          <div className="notification-page__list-head">
            <div>
              <p className="page-eyebrow">{filter === "unread" ? "Unread" : "All"}</p>
              <h2>
                {filter === "unread"
                  ? "Unread notifications"
                  : "Notification history"}
              </h2>
            </div>
            <span>{visibleNotifications.length} items</span>
          </div>

          {loading ? (
            <div className="notification-page__loading">
              {[0, 1, 2, 3].map((key) => (
                <div key={key}>
                  <Skeleton />
                  <Skeleton />
                  <Skeleton />
                </div>
              ))}
            </div>
          ) : visibleNotifications.length === 0 ? (
            <EmptyState
              icon="notification"
              title={filter === "unread" ? "You're all caught up" : "No notifications"}
              description={
                filter === "unread"
                  ? "There are no unread notifications."
                  : "Workspace invitations and team updates will appear here."
              }
            />
          ) : (
            visibleNotifications.map((notification) => (
              <button
                type="button"
                key={notification.id}
                className={notification.is_read ? "" : "is-unread"}
                disabled={markingId === notification.id}
                onClick={() => markRead(notification)}
              >
                <span className="notification-page__icon">
                  <Icon name={iconFor(notification.event_type)} size={18} />
                </span>
                <span>
                  <strong>{notification.title}</strong>
                  <small>{notification.message}</small>
                  <time>{formatDate(notification.created_at)}</time>
                  {notification.workspace_title ? (
                    <em>{notification.workspace_title}</em>
                  ) : null}
                </span>
                <span className="notification-page__state">
                  {notification.is_read ? "Read" : "Unread"}
                </span>
              </button>
            ))
          )}
        </section>
      </div>
    </div>
  );
};

export default NotificationCenter;
