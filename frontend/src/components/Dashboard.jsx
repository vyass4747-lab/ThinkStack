import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const ACCENTS = ["#d94f2b", "#126e59", "#e0a324", "#2f6f8f", "#7a4a68"];

const SearchIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const EmptyStack = () => (
  <svg className="empty-board__art" viewBox="0 0 160 120" aria-hidden="true">
    <rect x="26" y="62" width="108" height="30" rx="8" fill="#e0a324" stroke="#1b1714" strokeWidth="2" />
    <rect x="34" y="38" width="92" height="30" rx="8" fill="#d94f2b" stroke="#1b1714" strokeWidth="2" />
    <rect
      x="42"
      y="14"
      width="76"
      height="30"
      rx="8"
      fill="#fffdf7"
      stroke="#1b1714"
      strokeWidth="2"
      strokeDasharray="5 5"
    />
    <path d="M60 29h40" stroke="#1b1714" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6" />
  </svg>
);

const Dashboard = () => {
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [discoverable, setDiscoverable] = useState([]);
  const [invitations, setInvitations] = useState([]);

  useEffect(() => {
    const getWorkspaces = async () => {
      try {
        const response = await api.get("workspace/");
        setWorkspaces(Array.isArray(response.data) ? response.data : []);
        setError("");
        try {
          const discoverResponse = await api.get("workspace/discover/");
          setDiscoverable(Array.isArray(discoverResponse.data) ? discoverResponse.data : []);
        } catch {
          setDiscoverable([]);
        }
        try {
          const invitationResponse = await api.get("workspace/invitations/");
          setInvitations(
            (Array.isArray(invitationResponse.data) ? invitationResponse.data : [])
              .filter((invitation) => invitation.status === "PENDING")
          );
        } catch {
          setInvitations([]);
        }
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("Could not load your workspaces. Is the API running on port 8000?");
      } finally {
        setLoading(false);
      }
    };

    getWorkspaces();
  }, [navigate]);

  const deleteWorkspace = async (id) => {
    setDeletingId(id);

    try {
      await api.delete(`workspace/${id}/`);
      setWorkspaces((current) => current.filter((workspace) => workspace.id !== id));
    } catch {
      setError("That workspace could not be deleted. Please try again.");
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  };

  const requestJoin = async (id) => {
    try {
      await api.post(`workspace/${id}/join-requests/`);
      setDiscoverable((current) => current.filter((workspace) => workspace.id !== id));
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
        "The join request could not be sent."
      );
    }
  };

  const resolveInvitation = async (invitationId, action) => {
    try {
      await api.post(`workspace/invitations/${invitationId}/${action}/`);
      setInvitations((current) =>
        current.filter((invitation) => invitation.id !== invitationId)
      );
      if (action === "accept") {
        const response = await api.get("workspace/");
        setWorkspaces(Array.isArray(response.data) ? response.data : []);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.detail ||
        `The invitation could not be ${action === "accept" ? "accepted" : "rejected"}.`
      );
    }
  };

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return workspaces;

    return workspaces.filter(
      (workspace) =>
        workspace.title?.toLowerCase().includes(needle) ||
        workspace.description?.toLowerCase().includes(needle)
    );
  }, [workspaces, query]);

  const ownedVisible = useMemo(
    () => visible.filter((workspace) => workspace.is_owner),
    [visible]
  );
  const joinedVisible = useMemo(
    () => visible.filter((workspace) => !workspace.is_owner),
    [visible]
  );

  const latest = useMemo(() => {
    if (workspaces.length === 0) return null;

    return workspaces.reduce((newest, workspace) =>
      new Date(workspace.updated_at) > new Date(newest.updated_at) ? workspace : newest
    );
  }, [workspaces]);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="page">
      <section className="ink-panel dash-hero rise">
        <div className="relative z-10">
          <span className="chip chip--live">{today}</span>
          <h1 className="dash-hero__title">
            Your stack is <em>open for work.</em>
          </h1>
          <p className="dash-hero__copy">
            Every workspace is a desk: notes on the left, documents on the right, and an
            assistant that has actually read them.
          </p>
        </div>

        <div className="stat-strip relative z-10">
          <div className="stat">
            <p className="stat__value">
              {loading ? "—" : workspaces.length}
            </p>
            <p className="stat__label">workspaces</p>
          </div>
          <div className="stat">
            <p
              className="stat__value truncate text-[1.05rem] leading-tight"
              title={latest?.title}
            >
              {latest ? latest.title : "—"}
            </p>
            <p className="stat__label">last touched</p>
          </div>
          <div className="stat">
            <p className="stat__value">
              {latest
                ? new Date(latest.updated_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })
                : "—"}
            </p>
            <p className="stat__label">updated</p>
          </div>
        </div>
      </section>

      <div className="section-head">
        <div>
          <p className="eyebrow">Workspaces</p>
          <h2 className="mt-1">Pick a desk, or build a new one</h2>
        </div>

        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="search-box">
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter workspaces"
              aria-label="Filter workspaces"
            />
          </div>
          <button className="btn btn--accent btn--sm" onClick={() => navigate("/Create-Workspace")}>
            + New
          </button>
        </div>
      </div>

      {invitations.length > 0 ? (
        <section className="paper-card mb-5 p-5">
          <div className="panel-head">
            <h2>Pending invitations <span className="count-badge">{invitations.length}</span></h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {invitations.map((invitation) => (
              <div key={invitation.id} className="row-item">
                <div>
                  <h3 className="row-item__title">
                    {invitation.workspace?.title || "Workspace invitation"}
                  </h3>
                  <p className="mt-1 text-sm text-[color:var(--ink-soft)]">
                    Invited by {invitation.invited_by?.name || invitation.invited_by?.username || "the owner"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn btn--jade btn--sm"
                    onClick={() => resolveInvitation(invitation.id, "accept")}
                  >
                    Accept
                  </button>
                  <button
                    className="btn btn--quiet btn--sm"
                    onClick={() => resolveInvitation(invitation.id, "reject")}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {discoverable.length > 0 ? (
        <section className="paper-card mb-5 p-5">
          <div className="panel-head">
            <h2>Workspaces open to join</h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {discoverable.map((workspace) => (
              <div key={workspace.id} className="row-item">
                <div>
                  <h3 className="row-item__title">{workspace.title}</h3>
                  <p className="mt-1 text-sm text-[color:var(--ink-soft)]">
                    {workspace.description || "No description"}
                  </p>
                </div>
                <button
                  className="btn btn--jade btn--sm"
                  onClick={() => requestJoin(workspace.id)}
                >
                  Request join
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {error && (
        <div className="alert mb-5" role="alert">
          <span aria-hidden="true">▲</span>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="ws-grid">
          {[0, 1, 2].map((key) => (
            <div key={key} className="ws-card paper-card--flat" style={{ minHeight: 168 }}>
              <span className="ws-card__index">loading…</span>
              <div className="h-4 w-2/3 rounded bg-[rgba(27,23,20,0.08)]" />
              <div className="h-3 w-full rounded bg-[rgba(27,23,20,0.06)]" />
            </div>
          ))}
        </div>
      ) : visible.length > 0 ? (
        <div>
          {ownedVisible.length > 0 ? (
            <>
              <p className="eyebrow mb-3">Owned workspaces</p>
              <div className="ws-grid stagger mb-7">
                {ownedVisible.map((workspace, index) => (
            <article
              key={workspace.id}
              className="ws-card"
              style={{ "--accent": ACCENTS[index % ACCENTS.length] }}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="ws-card__index">WS-{String(index + 1).padStart(2, "0")}</span>
                {workspace.is_owner ? (
                  <button
                    className="btn btn--quiet btn--sm"
                    aria-label={`Delete ${workspace.title}`}
                    onClick={() =>
                      setConfirmingId((current) => (current === workspace.id ? null : workspace.id))
                    }
                  >
                    {confirmingId === workspace.id ? "Cancel" : "Delete"}
                  </button>
                ) : (
                  <span className="chip">{workspace.role || "Member"}</span>
                )}
              </div>

              <div>
                <h3 className="ws-card__title">{workspace.title}</h3>
                <p className="ws-card__desc mt-1.5">
                  {workspace.description?.trim() || "No description yet — open it and add some context."}
                </p>
              </div>

              {confirmingId === workspace.id ? (
                <div className="ws-card__stub">
                  <span className="text-xs font-medium text-[color:var(--clay)]">
                    Delete this workspace?
                  </span>
                  <button
                    className="btn btn--accent btn--sm"
                    disabled={deletingId === workspace.id}
                    onClick={() => deleteWorkspace(workspace.id)}
                  >
                    {deletingId === workspace.id ? "Removing…" : "Yes, delete"}
                  </button>
                </div>
              ) : (
                <div className="ws-card__stub">
                  <span
                    className="ws-card__open"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/workspace/${workspace.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        navigate(`/workspace/${workspace.id}`);
                      }
                    }}
                  >
                    Open desk
                    <span className="ws-card__arrow" aria-hidden="true">
                      →
                    </span>
                  </span>
                  <span className="mono text-[0.6rem] uppercase tracking-[0.14em] text-[color:var(--muted)]">
                    {new Date(workspace.updated_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              )}
            </article>
                ))}
              </div>
            </>
          ) : null}
          {joinedVisible.length > 0 ? (
            <>
              <p className="eyebrow mb-3">Joined workspaces</p>
              <div className="ws-grid stagger">
                {joinedVisible.map((workspace, index) => (
                  <article
                    key={workspace.id}
                    className="ws-card"
                    style={{ "--accent": ACCENTS[index % ACCENTS.length] }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="ws-card__index">MEMBER</span>
                      <span className="chip">{workspace.role || "Member"}</span>
                    </div>
                    <div>
                      <h3 className="ws-card__title">{workspace.title}</h3>
                      <p className="ws-card__desc mt-1.5">
                        {workspace.description?.trim() || "No description yet."}
                      </p>
                    </div>
                    <div className="ws-card__stub">
                      <span
                        className="ws-card__open"
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/workspace/${workspace.id}`)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            navigate(`/workspace/${workspace.id}`);
                          }
                        }}
                      >
                        Open desk
                        <span className="ws-card__arrow" aria-hidden="true">→</span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <div className="empty-board">
          <EmptyStack />
          <h3 className="text-xl">
            {query ? "Nothing matches that filter" : "Your stack is still flat"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[color:var(--ink-soft)]">
            {query
              ? "Try a different word, or clear the filter to see every workspace."
              : "Create your first workspace and give it a name worth coming back to."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {query ? (
              <button className="btn btn--ghost btn--sm" onClick={() => setQuery("")}>
                Clear filter
              </button>
            ) : (
              <button className="btn btn--accent" onClick={() => navigate("/Create-Workspace")}>
                Create workspace
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
