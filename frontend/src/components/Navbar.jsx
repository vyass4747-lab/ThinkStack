import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { clearSession } from "../api/axios";

const Navbar = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      try {
        const response = await api.get("account/profile/");
        setUser(response.data.data);
      } catch (error) {
        if (error.response?.status === 401) {
          navigate("/");
        }
      }
    };

    getUser();
  }, [navigate]);

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const [listResponse, countResponse] = await Promise.all([
          api.get("workspace/notifications/?limit=20"),
          api.get("workspace/notifications/unread-count/"),
        ]);
        const results = listResponse.data.results || listResponse.data;
        setNotifications(Array.isArray(results) ? results : []);
        setUnreadCount(countResponse.data.count || 0);
      } catch {
        setNotifications([]);
        setUnreadCount(0);
      }
    };

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const markNotificationRead = async (notification) => {
    if (!notification.is_read) {
      try {
        await api.post(`workspace/notifications/${notification.id}/read/`);
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, is_read: true } : item
          )
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      } catch {
        return;
      }
    }
    if (notification.link) navigate(notification.link);
    setNotificationsOpen(false);
  };

  const markAllRead = async () => {
    try {
      await api.post("workspace/notifications/read-all/");
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
      setUnreadCount(0);
    } catch {
      // Leave the notification state unchanged when the request fails.
    }
  };

  const logout = () => {
    clearSession();
    navigate("/");
  };

  const initials = [user?.first_name?.[0], user?.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || user?.username?.[0]?.toUpperCase() || "?";

  return (
    <nav className="topbar">
      <Link to="/dashboard" className="flex items-center gap-3 no-underline">
        <span className="brand-mark">T</span>
        <span className="leading-tight">
          <span className="serif block text-[1.05rem] font-semibold">ThinkStack</span>
          <span className="mono block text-[0.56rem] uppercase tracking-[0.2em] text-[color:var(--muted)]">
            workspace for thinkers
          </span>
        </span>
      </Link>

      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <Link to="/dashboard" className="nav-link">
          Dashboard
        </Link>
        <Link to="/Create-Workspace" className="nav-link">
          New workspace
        </Link>

        <div className="relative">
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label="Notifications"
          >
            Notifications
            {unreadCount > 0 ? (
              <span className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded-full bg-[color:var(--clay)] px-1 text-[0.62rem] text-white">
                {unreadCount}
              </span>
            ) : null}
          </button>

          {notificationsOpen ? (
            <div className="paper-card absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] p-3 shadow-lg">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="text-sm">Notification centre</h3>
                {unreadCount > 0 ? (
                  <button className="btn btn--quiet btn--sm" onClick={markAllRead}>
                    Mark all read
                  </button>
                ) : null}
              </div>

              {notifications.length === 0 ? (
                <p className="py-5 text-center text-sm text-[color:var(--ink-soft)]">
                  No notifications yet.
                </p>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  {notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => markNotificationRead(notification)}
                      className="block w-full border-t border-[rgba(27,23,20,0.10)] px-2 py-3 text-left"
                      style={{
                        background: notification.is_read
                          ? "transparent"
                          : "rgba(224,163,36,0.12)",
                      }}
                    >
                      <span className="block text-sm font-semibold">{notification.title}</span>
                      <span className="mt-1 block text-xs text-[color:var(--ink-soft)]">
                        {notification.message}
                      </span>
                      <span className="mono mt-1 block text-[0.56rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                        {new Date(notification.created_at).toLocaleString()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        <button onClick={() => navigate("/dashboard/Userprofile")} className="user-chip">
          <span className="avatar">{initials}</span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[0.82rem] font-semibold">
              {user?.username || "loading…"}
            </span>
            <span className="mono block text-[0.56rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              profile
            </span>
          </span>
        </button>

        <button onClick={logout} className="btn btn--ghost btn--sm">
          Sign out
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
