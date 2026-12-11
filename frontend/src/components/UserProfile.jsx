import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api, { clearSession } from "../api/axios";
import { Avatar, Badge, Button, Icon, Skeleton } from "./ui";

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Unknown";

const UserProfile = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [workspaceCount, setWorkspaceCount] = useState(0);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("thinkstack-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light")
  );

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profileResponse, workspaceResponse] = await Promise.all([
          api.get("account/profile/"),
          api.get("workspace/"),
        ]);
        setUser(profileResponse.data.data);
        setWorkspaceCount(
          Array.isArray(workspaceResponse.data)
            ? workspaceResponse.data.length
            : 0
        );
        setError("");
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          clearSession();
          navigate("/");
          return;
        }
        setError("Your profile could not be loaded.");
      }
    };

    loadProfile();
  }, [navigate]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("thinkstack-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (location.hash === "#settings") {
      window.document
        .getElementById("settings")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash]);

  const signOut = () => {
    clearSession();
    navigate("/");
  };

  if (error) {
    return (
      <div className="page profile-page">
        <div className="page-alert" role="alert">{error}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page profile-page">
        <div className="profile-loading">
          <Skeleton className="profile-loading__avatar" />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </div>
    );
  }

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username;

  return (
    <div className="page profile-page">
      <header className="profile-header">
        <div className="profile-header__identity">
          <Avatar name={fullName} size="lg" />
          <div>
            <p className="page-eyebrow">Account</p>
            <h1>{fullName}</h1>
            <p>@{user.username}</p>
          </div>
        </div>
        <div className="profile-header__badges">
          <Badge tone={user.is_verified ? "brass" : "neutral"}>
            {user.is_verified ? "Verified" : "Email not verified"}
          </Badge>
          <Badge>{workspaceCount} workspace{workspaceCount === 1 ? "" : "s"}</Badge>
        </div>
      </header>

      <div className="profile-layout">
        <section className="profile-panel">
          <div className="profile-panel__header">
            <div>
              <p className="page-eyebrow">Profile</p>
              <h2>Account details</h2>
            </div>
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <Icon name="chevron" size={15} className="is-flipped" /> Overview
            </Button>
          </div>

          <div className="profile-details">
            <div>
              <span>Username</span>
              <strong>{user.username}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{user.email}</strong>
            </div>
            <div>
              <span>Full name</span>
              <strong>{fullName}</strong>
            </div>
            <div>
              <span>Account created</span>
              <strong>{formatDate(user.createdAt)}</strong>
            </div>
            <div>
              <span>Last updated</span>
              <strong>{formatDate(user.updated_at)}</strong>
            </div>
            <div>
              <span>Workspaces</span>
              <strong>{workspaceCount}</strong>
            </div>
          </div>

          <p className="profile-panel__note">
            Profile editing is not available in the current account API. These details
            are displayed from the authenticated profile response.
          </p>
        </section>

        <aside className="profile-settings">
          <section id="settings" className="profile-panel">
            <div className="profile-panel__header">
              <div>
                <p className="page-eyebrow">Preferences</p>
                <h2>Appearance</h2>
              </div>
            </div>
            <p className="profile-panel__description">
              Choose a theme for this browser. Your preference is saved locally.
            </p>
            <div className="profile-theme-options">
              <button
                type="button"
                className={theme === "light" ? "is-active" : ""}
                onClick={() => setTheme("light")}
              >
                <span className="profile-theme-preview profile-theme-preview--light" />
                <span>
                  <strong>Light</strong>
                  <small>Warm off-white workspace</small>
                </span>
              </button>
              <button
                type="button"
                className={theme === "dark" ? "is-active" : ""}
                onClick={() => setTheme("dark")}
              >
                <span className="profile-theme-preview profile-theme-preview--dark" />
                <span>
                  <strong>Dark</strong>
                  <small>Deep charcoal and green</small>
                </span>
              </button>
            </div>
          </section>

          <section className="profile-panel profile-panel--session">
            <div>
              <p className="page-eyebrow">Session</p>
              <h2>Sign out</h2>
              <p>End this browser session and clear the stored JWT tokens.</p>
            </div>
            <Button variant="danger" onClick={signOut}>
              <Icon name="logout" size={16} /> Sign out
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default UserProfile;
