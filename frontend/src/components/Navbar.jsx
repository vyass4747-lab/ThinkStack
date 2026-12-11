import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { clearSession } from "../api/axios";
import { Avatar, Button, Icon } from "./ui";

const getInitialTheme = () =>
  localStorage.getItem("thinkstack-theme") ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

const pageTitle = (pathname) => {
  if (pathname.startsWith("/workspace/")) return "Workspace";
  if (pathname.startsWith("/dashboard/Userprofile")) return "Profile";
  if (pathname === "/Create-Workspace") return "New workspace";
  return "Overview";
};

const Navbar = ({
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onOpenMobile,
  onCloseMobile,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("thinkstack-theme", theme);
  }, [theme]);

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const [profileResponse, workspaceResponse] = await Promise.all([
          api.get("account/profile/"),
          api.get("workspace/"),
        ]);
        setUser(profileResponse.data.data);
        setWorkspaces(
          Array.isArray(workspaceResponse.data) ? workspaceResponse.data : []
        );
      } catch (error) {
        if (error.response?.status === 401) navigate("/");
      }
    };

    loadAccount();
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
        setNotificationError("");
      } catch {
        setNotificationError("Notifications could not be loaded.");
      }
    };

    loadNotifications();
    const interval = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const activeWorkspaceId = useMemo(() => {
    const match = location.pathname.match(/^\/workspace\/(\d+)/);
    return match ? match[1] : null;
  }, [location.pathname]);

  const selectedWorkspace =
    workspaces.find((item) => String(item.id) === activeWorkspaceId) ||
    workspaces.find((item) => String(item.id) === localStorage.getItem("thinkstack-workspace")) ||
    workspaces[0];

  const workspaceHref = selectedWorkspace
    ? `/workspace/${selectedWorkspace.id}`
    : "/dashboard";
  const aiHref = selectedWorkspace
    ? `/workspace/${selectedWorkspace.id}/chat`
    : "/dashboard";
  const discussionHref = selectedWorkspace
    ? `/workspace/${selectedWorkspace.id}/discussion`
    : "/dashboard";

  const navSections = [
    {
      label: "Workspace",
      links: [
        { label: "Overview", icon: "overview", href: "/dashboard" },
        { label: "Workspaces", icon: "workspace", href: "/dashboard?section=workspaces" },
        { label: "Documents", icon: "document", href: `${workspaceHref}#documents` },
        { label: "My notes", icon: "note", href: `${workspaceHref}#notes` },
        { label: "AI Knowledge", icon: "spark", href: aiHref },
      ],
    },
    {
      label: "Collaboration",
      links: [
        { label: "Team members", icon: "team", href: `${workspaceHref}#members` },
        { label: "Discussions", icon: "discussion", href: discussionHref },
        { label: "Notifications", icon: "notification", href: "/notifications" },
      ],
    },
    {
      label: "Preferences",
      links: [
        {
          label: "Settings",
          icon: "settings",
          href: "/dashboard/Userprofile#settings",
        },
        { label: "User profile", icon: "profile", href: "/dashboard/Userprofile" },
      ],
    },
  ];

  const isLinkActive = (href) => {
    if (href === "/dashboard") {
      return location.pathname === "/dashboard" && !location.search && !location.hash;
    }
    if (href === "/dashboard?section=workspaces") {
      return location.pathname === "/dashboard" && location.search === "?section=workspaces";
    }
    const [path, hash] = href.split("#");
    if (hash) {
      return location.pathname === path && location.hash === `#${hash}`;
    }
    return location.pathname === path;
  };

  const closeMenus = () => {
    setNotificationsOpen(false);
    setProfileOpen(false);
    setWorkspaceMenuOpen(false);
  };

  const navigateTo = (href) => {
    navigate(href);
    closeMenus();
    onCloseMobile();
  };

  const switchWorkspace = (workspace) => {
    localStorage.setItem("thinkstack-workspace", String(workspace.id));
    navigateTo(`/workspace/${workspace.id}`);
  };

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
        setNotificationError("That notification could not be marked as read.");
        return;
      }
    }
    if (notification.link) navigateTo(notification.link);
    else closeMenus();
  };

  const markAllRead = async () => {
    try {
      await api.post("workspace/notifications/read-all/");
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
      setUnreadCount(0);
      setNotificationError("");
    } catch {
      setNotificationError("Notifications could not be marked as read.");
    }
  };

  const logout = () => {
    clearSession();
    navigate("/");
  };

  const displayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    "Your account";

  return (
    <>
      <button
        type="button"
        className={`sidebar-backdrop ${mobileOpen ? "is-open" : ""}`}
        onClick={onCloseMobile}
        aria-label="Close navigation"
        tabIndex={mobileOpen ? 0 : -1}
      />

      <aside className={`sidebar ${collapsed ? "sidebar--collapsed" : ""} ${mobileOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar__brand">
          <Link to="/dashboard" className="sidebar__logo" onClick={onCloseMobile}>
            <span className="sidebar__mark">T</span>
            {!collapsed ? <span>ThinkStack</span> : null}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="sidebar__collapse"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name="chevron" className={collapsed ? "" : "is-flipped"} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="sidebar__mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <Icon name="close" />
          </Button>
        </div>

        <div className="sidebar__workspace">
          <button
            type="button"
            className="workspace-switcher"
            onClick={() =>
              collapsed
                ? onToggleCollapsed()
                : setWorkspaceMenuOpen((open) => !open)
            }
            aria-expanded={workspaceMenuOpen}
          >
            <span className="workspace-switcher__mark">
              {selectedWorkspace?.title?.[0]?.toUpperCase() || "W"}
            </span>
            {!collapsed ? (
              <span className="workspace-switcher__copy">
                <span>{selectedWorkspace?.title || "Select workspace"}</span>
                <small>{selectedWorkspace?.is_owner ? "Owner" : "Member"}</small>
              </span>
            ) : null}
            {!collapsed ? <Icon name="chevron" size={15} /> : null}
          </button>

          {workspaceMenuOpen && !collapsed ? (
            <div className="workspace-menu">
              {workspaces.length === 0 ? (
                <p>No workspaces yet.</p>
              ) : (
                workspaces.map((workspace) => (
                  <button
                    type="button"
                    key={workspace.id}
                    onClick={() => switchWorkspace(workspace)}
                  >
                    <span>{workspace.title}</span>
                    <small>{workspace.is_owner ? "Owner" : "Member"}</small>
                  </button>
                ))
              )}
              <button type="button" onClick={() => navigateTo("/Create-Workspace")}>
                <Icon name="plus" size={15} />
                <span>New workspace</span>
              </button>
            </div>
          ) : null}
        </div>

        <nav className="sidebar__nav" aria-label="Primary navigation">
          {navSections.map((section) => (
            <div className="sidebar__section" key={section.label}>
              {!collapsed ? <p className="sidebar__label">{section.label}</p> : null}
              {section.links.map((item) => {
                const active = isLinkActive(item.href);
                return (
                  <Link
                    key={item.label}
                    to={item.href}
                    className={`sidebar__link ${active ? "is-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    onClick={onCloseMobile}
                  >
                    <Icon name={item.icon} />
                    {!collapsed ? <span>{item.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}

        </nav>

        <div className="sidebar__footer">
          <button
            type="button"
            className="sidebar__account"
            onClick={() =>
              collapsed ? onToggleCollapsed() : setProfileOpen((open) => !open)
            }
            aria-expanded={profileOpen}
          >
            <Avatar name={displayName} size="sm" />
            {!collapsed ? (
              <span>
                <strong>{displayName}</strong>
                <small>{user?.email || "Signed in"}</small>
              </span>
            ) : null}
          </button>

          {profileOpen && !collapsed ? (
            <div className="sidebar__account-menu">
              <button type="button" onClick={() => navigateTo("/dashboard/Userprofile")}>
                <Icon name="profile" size={16} /> Profile
              </button>
              <button type="button" onClick={logout}>
                <Icon name="logout" size={16} /> Sign out
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      <header className="app-topbar">
        <div className="app-topbar__left">
          <Button
            variant="ghost"
            size="icon"
            className="app-topbar__menu"
            onClick={onOpenMobile}
            aria-label="Open navigation"
          >
            <Icon name="menu" />
          </Button>
          <div>
            <p className="app-topbar__eyebrow">ThinkStack</p>
            <p className="app-topbar__title">{pageTitle(location.pathname)}</p>
          </div>
        </div>

        <div className="app-topbar__actions">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label="Notifications"
          >
            <Icon name="notification" />
            {unreadCount > 0 ? <span className="topbar-unread">{unreadCount}</span> : null}
          </Button>
        </div>

        {notificationsOpen ? (
          <div className="notification-panel">
            <div className="notification-panel__head">
              <div>
                <p className="notification-panel__eyebrow">Inbox</p>
                <h2>Notifications</h2>
              </div>
              {unreadCount > 0 ? (
                <Button variant="quiet" size="sm" onClick={markAllRead}>
                  Mark all read
                </Button>
              ) : null}
            </div>

            {notificationError ? (
              <p className="notification-panel__error" role="alert">{notificationError}</p>
            ) : null}

            {notifications.length === 0 ? (
              <p className="notification-panel__empty">No notifications yet.</p>
            ) : (
              <div className="notification-panel__list">
                {notifications.map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    className={notification.is_read ? "" : "is-unread"}
                    onClick={() => markNotificationRead(notification)}
                  >
                    <span className="notification-panel__dot" />
                    <span>
                      <strong>{notification.title}</strong>
                      <small>{notification.message}</small>
                      <time>{new Date(notification.created_at).toLocaleString()}</time>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </header>
    </>
  );
};

export default Navbar;
