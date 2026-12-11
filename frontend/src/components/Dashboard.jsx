import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { Avatar, Badge, Button, EmptyState, Icon, Skeleton } from "./ui";

const formatDate = (value) => {
  if (!value) return "Recently";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [notes, setNotes] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [invitations, setInvitations] = useState([]);
  const [discoverable, setDiscoverable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resourceError, setResourceError] = useState("");
  const [query, setQuery] = useState("");
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [requestingId, setRequestingId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        const [
          profileResponse,
          workspaceResponse,
          invitationResponse,
          discoverResponse,
          notificationResponse,
          unreadResponse,
        ] = await Promise.all([
          api.get("account/profile/"),
          api.get("workspace/"),
          api.get("workspace/invitations/"),
          api.get("workspace/discover/"),
          api.get("workspace/notifications/?limit=8"),
          api.get("workspace/notifications/unread-count/"),
        ]);

        if (!active) return;

        const workspaceData = Array.isArray(workspaceResponse.data)
          ? workspaceResponse.data
          : [];
        setUser(profileResponse.data.data);
        setWorkspaces(workspaceData);
        setInvitations(
          (Array.isArray(invitationResponse.data) ? invitationResponse.data : [])
            .filter((invitation) => invitation.status === "PENDING")
        );
        setDiscoverable(
          Array.isArray(discoverResponse.data) ? discoverResponse.data : []
        );
        const notificationData =
          notificationResponse.data.results || notificationResponse.data;
        setNotifications(
          Array.isArray(notificationData) ? notificationData : []
        );
        setUnreadCount(unreadResponse.data.count || 0);
        setError("");

        const resourceResults = await Promise.allSettled(
          workspaceData.map(async (workspace) => {
            const [noteResponse, documentResponse] = await Promise.all([
              api.get(`/notes/?workspace=${workspace.id}`),
              api.get(`/documents/workspace/${workspace.id}/`),
            ]);
            return {
              workspace,
              notes: Array.isArray(noteResponse.data) ? noteResponse.data : [],
              documents: Array.isArray(documentResponse.data)
                ? documentResponse.data
                : [],
            };
          })
        );

        if (!active) return;

        const recentDocuments = [];
        const recentNotes = [];
        let resourceFailure = false;
        resourceResults.forEach((result) => {
          if (result.status === "rejected") {
            resourceFailure = true;
            return;
          }
          const { workspace, notes: workspaceNotes, documents: workspaceDocuments } =
            result.value;
          workspaceNotes.forEach((note) =>
            recentNotes.push({ ...note, workspaceTitle: workspace.title })
          );
          workspaceDocuments.forEach((document) =>
            recentDocuments.push({
              ...document,
              workspaceTitle: workspace.title,
            })
          );
        });
        setDocuments(
          recentDocuments.sort(
            (a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at)
          )
        );
        setNotes(
          recentNotes.sort(
            (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
          )
        );
        setResourceError(
          resourceFailure
            ? "Some recent resources could not be loaded."
            : ""
        );
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("The overview could not be loaded. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [navigate]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return workspaces;
    return workspaces.filter((workspace) =>
      [workspace.title, workspace.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle))
    );
  }, [workspaces, query]);

  const owned = useMemo(
    () => visible.filter((workspace) => workspace.is_owner),
    [visible]
  );
  const joined = useMemo(
    () => visible.filter((workspace) => !workspace.is_owner),
    [visible]
  );
  const recentWorkspaces = useMemo(
    () =>
      [...workspaces]
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 4),
    [workspaces]
  );
  const selectedWorkspace = useMemo(
    () =>
      workspaces.find(
        (workspace) =>
          String(workspace.id) === localStorage.getItem("thinkstack-workspace")
      ) || workspaces[0],
    [workspaces]
  );

  const deleteWorkspace = async (id) => {
    setDeletingId(id);
    try {
      await api.delete(`workspace/${id}/`);
      setWorkspaces((current) => current.filter((workspace) => workspace.id !== id));
      setConfirmingId(null);
      setError("");
    } catch {
      setError("That workspace could not be deleted.");
    } finally {
      setDeletingId(null);
    }
  };

  const requestJoin = async (id) => {
    setRequestingId(id);
    try {
      await api.post(`workspace/${id}/join-requests/`);
      setDiscoverable((current) =>
        current.filter((workspace) => workspace.id !== id)
      );
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
          "The join request could not be sent."
      );
    } finally {
      setRequestingId(null);
    }
  };

  const resolveInvitation = async (invitationId, action) => {
    setResolvingId(invitationId);
    try {
      await api.post(`workspace/invitations/${invitationId}/${action}/`);
      setInvitations((current) =>
        current.filter((invitation) => invitation.id !== invitationId)
      );
      if (action === "accept") {
        const response = await api.get("workspace/");
        setWorkspaces(Array.isArray(response.data) ? response.data : []);
      }
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
          `The invitation could not be ${action === "accept" ? "accepted" : "rejected"}.`
      );
    } finally {
      setResolvingId(null);
    }
  };

  const displayName =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    "there";

  const workspaceCard = (workspace) => (
    <article className="workspace-card" key={workspace.id}>
      <div className="workspace-card__head">
        <span className="workspace-card__mark">
          {workspace.title?.[0]?.toUpperCase() || "W"}
        </span>
        <Badge tone={workspace.is_owner ? "brass" : "neutral"}>
          {workspace.is_owner ? "Owner" : workspace.role || "Member"}
        </Badge>
      </div>
      <div>
        <h3>{workspace.title}</h3>
        <p>{workspace.description?.trim() || "No description yet."}</p>
      </div>
      <div className="workspace-card__meta">
        <span>{workspace.member_count || 0} members</span>
        <span>Updated {formatDate(workspace.updated_at)}</span>
      </div>
      <div className="workspace-card__actions">
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate(`/workspace/${workspace.id}`)}
        >
          Open workspace
        </Button>
        {workspace.is_owner ? (
          confirmingId === workspace.id ? (
            <Button
              variant="danger"
              size="sm"
              disabled={deletingId === workspace.id}
              onClick={() => deleteWorkspace(workspace.id)}
            >
              {deletingId === workspace.id ? "Deleting…" : "Confirm delete"}
            </Button>
          ) : (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => setConfirmingId(workspace.id)}
            >
              Delete
            </Button>
          )
        ) : null}
      </div>
    </article>
  );

  return (
    <div className="page dashboard-page">
      <section className="dashboard-header">
        <div>
          <p className="page-eyebrow">Overview</p>
          <h1>Good to see you, {displayName}</h1>
          <p>
            Continue with the workspace, document, or team thread that matters now.
          </p>
        </div>
        <div className="dashboard-header__actions">
          <Button
            variant="primary"
            onClick={() => navigate("/Create-Workspace")}
          >
            <Icon name="plus" size={16} /> New workspace
          </Button>
          {selectedWorkspace ? (
            <Button
              variant="ghost"
              onClick={() =>
                navigate(`/workspace/${selectedWorkspace.id}/chat`)
              }
            >
              <Icon name="spark" size={16} /> Ask workspace
            </Button>
          ) : null}
        </div>
      </section>

      {error ? (
        <div className="page-alert" role="alert">{error}</div>
      ) : null}

      {resourceError ? (
        <div className="page-alert page-alert--warning" role="status">
          {resourceError}
        </div>
      ) : null}

      <div className="dashboard-summary">
        <div>
          <span>Workspaces</span>
          <strong>{loading ? <Skeleton /> : workspaces.length}</strong>
        </div>
        <div>
          <span>Pending invitations</span>
          <strong>{loading ? <Skeleton /> : invitations.length}</strong>
        </div>
        <div>
          <span>Unread notifications</span>
          <strong>{loading ? <Skeleton /> : unreadCount}</strong>
        </div>
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-layout__main">
          <section className="dashboard-panel">
            <div className="dashboard-panel__header">
              <div>
                <p className="page-eyebrow">Recently accessed</p>
                <h2>Continue working</h2>
              </div>
              <div className="dashboard-search">
                <Icon name="search" size={15} />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter workspaces"
                  aria-label="Filter workspaces"
                />
              </div>
            </div>

            {loading ? (
              <div className="workspace-grid">
                {[0, 1, 2].map((key) => (
                  <div className="workspace-card workspace-card--skeleton" key={key}>
                    <Skeleton />
                    <Skeleton />
                    <Skeleton />
                  </div>
                ))}
              </div>
            ) : recentWorkspaces.length > 0 ? (
              <div className="workspace-grid">
                {recentWorkspaces.map(workspaceCard)}
              </div>
            ) : (
              <EmptyState
                icon="workspace"
                title="No workspaces yet"
                description="Create a workspace to organize documents, notes, and team discussions."
                action={
                  <Button onClick={() => navigate("/Create-Workspace")}>
                    Create workspace
                  </Button>
                }
              />
            )}
          </section>

          {!loading && visible.length > 0 ? (
            <section className="dashboard-panel">
              <div className="dashboard-panel__header">
                <div>
                  <p className="page-eyebrow">All workspaces</p>
                  <h2>Owned and joined</h2>
                </div>
              </div>
              {owned.length > 0 ? (
                <div className="dashboard-group">
                  <p className="dashboard-group__label">Owned</p>
                  <div className="workspace-grid">{owned.map(workspaceCard)}</div>
                </div>
              ) : null}
              {joined.length > 0 ? (
                <div className="dashboard-group">
                  <p className="dashboard-group__label">Joined</p>
                  <div className="workspace-grid">{joined.map(workspaceCard)}</div>
                </div>
              ) : null}
            </section>
          ) : null}

          <div className="dashboard-two-column">
            <section className="dashboard-panel">
              <div className="dashboard-panel__header">
                <div>
                  <p className="page-eyebrow">Knowledge</p>
                  <h2>Recent documents</h2>
                </div>
              </div>
              {documents.length === 0 ? (
                <EmptyState
                  icon="document"
                  title="No recent documents"
                  description="Uploaded documents will appear here as soon as they are available."
                />
              ) : (
                <div className="dashboard-list">
                  {documents.slice(0, 5).map((document) => (
                    <button
                      type="button"
                      key={`${document.workspace}-${document.id}`}
                      onClick={() =>
                        navigate(
                          `/workspace/${document.workspace}/document/${document.id}/chat`
                        )
                      }
                    >
                      <span className="dashboard-list__icon">
                        <Icon name="document" size={16} />
                      </span>
                      <span>
                        <strong>{document.title}</strong>
                        <small>
                          {document.workspaceTitle} · {formatDate(document.uploaded_at)}
                        </small>
                      </span>
                      <Icon name="chevron" size={15} />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel__header">
                <div>
                  <p className="page-eyebrow">Writing</p>
                  <h2>Recent notes</h2>
                </div>
              </div>
              {notes.length === 0 ? (
                <EmptyState
                  icon="note"
                  title="No recent notes"
                  description="Workspace notes will appear here with their author and update time."
                />
              ) : (
                <div className="dashboard-list">
                  {notes.slice(0, 5).map((note) => (
                    <button
                      type="button"
                      key={`${note.workspace}-${note.id}`}
                      onClick={() => navigate(`/workspace/${note.workspace}`)}
                    >
                      <span className="dashboard-list__icon">
                        <Icon name="note" size={16} />
                      </span>
                      <span>
                        <strong>{note.title}</strong>
                        <small>
                          {note.author?.name || "Unknown author"} ·{" "}
                          {note.workspaceTitle}
                        </small>
                      </span>
                      <Icon name="chevron" size={15} />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        <aside className="dashboard-layout__aside">
          <section className="dashboard-panel">
            <div className="dashboard-panel__header">
              <div>
                <p className="page-eyebrow">Team activity</p>
                <h2>Notifications</h2>
              </div>
              <Badge tone="brass">{unreadCount} unread</Badge>
            </div>
            {notifications.length === 0 ? (
              <EmptyState
                icon="notification"
                title="No activity yet"
                description="Workspace invitations and team updates will appear here."
              />
            ) : (
              <div className="dashboard-activity">
                {notifications.slice(0, 6).map((notification) => (
                  <div key={notification.id}>
                    <span className={notification.is_read ? "" : "is-unread"} />
                    <p>
                      <strong>{notification.title}</strong>
                      <small>{notification.message}</small>
                      <time>{formatDate(notification.created_at)}</time>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-panel">
            <div className="dashboard-panel__header">
              <div>
                <p className="page-eyebrow">Invitations</p>
                <h2>Pending</h2>
              </div>
              <Badge>{invitations.length}</Badge>
            </div>
            {invitations.length === 0 ? (
              <EmptyState
                icon="team"
                title="No pending invitations"
                description="Workspace invitations you receive will be listed here."
              />
            ) : (
              <div className="dashboard-invitations">
                {invitations.map((invitation) => (
                  <div key={invitation.id}>
                    <Avatar
                      name={invitation.invited_by?.name || "Workspace owner"}
                      size="sm"
                    />
                    <span>
                      <strong>{invitation.workspace?.title || "Workspace"}</strong>
                      <small>
                        Invited by{" "}
                        {invitation.invited_by?.name ||
                          invitation.invited_by?.username ||
                          "the owner"}
                      </small>
                    </span>
                    <div>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={resolvingId === invitation.id}
                        onClick={() =>
                          resolveInvitation(invitation.id, "accept")
                        }
                      >
                        Accept
                      </Button>
                      <Button
                        variant="quiet"
                        size="sm"
                        disabled={resolvingId === invitation.id}
                        onClick={() =>
                          resolveInvitation(invitation.id, "reject")
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {discoverable.length > 0 ? (
            <section className="dashboard-panel">
              <div className="dashboard-panel__header">
                <div>
                  <p className="page-eyebrow">Discover</p>
                  <h2>Open to join</h2>
                </div>
              </div>
              <div className="dashboard-discover">
                {discoverable.slice(0, 4).map((workspace) => (
                  <div key={workspace.id}>
                    <span>
                      <strong>{workspace.title}</strong>
                      <small>{workspace.description || "No description."}</small>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={requestingId === workspace.id}
                      onClick={() => requestJoin(workspace.id)}
                    >
                      {requestingId === workspace.id
                        ? "Requesting…"
                        : "Request join"}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
};

export default Dashboard;
