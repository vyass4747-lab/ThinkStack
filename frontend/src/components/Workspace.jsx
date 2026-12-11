import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const DocumentIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5" />
  </svg>
);

const NoteIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 5h16" />
    <path d="M4 11h16" />
    <path d="M4 17h10" />
  </svg>
);

const Workspace = () => {
  const navigate = useNavigate();
  const { workspaceId } = useParams();

  const [notes, setNotes] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [workspace, setWorkspace] = useState(null);
  const [error, setError] = useState("");
  const [members, setMembers] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const redirectIfUnauthorized = (requestError) => {
    if (requestError.response?.status === 401) {
      navigate("/");
      return true;
    }
    return false;
  };

  useEffect(() => {
    const loadWorkspace = async () => {
      try {
        const [workspaceResponse, notesResponse, documentsResponse, profileResponse] = await Promise.all([
          api.get(`workspace/${workspaceId}/`),
          api.get(`/notes/?workspace=${workspaceId}`),
          api.get(`/documents/workspace/${workspaceId}/`),
          api.get("/account/profile/"),
        ]);

        setWorkspace(workspaceResponse.data);
        setNotes(Array.isArray(notesResponse.data) ? notesResponse.data : []);
        setDocuments(Array.isArray(documentsResponse.data) ? documentsResponse.data : []);
        setCurrentUser(profileResponse.data?.data || null);
        const membersResponse = await api.get(`/workspace/${workspaceId}/members/`);
        setMembers(Array.isArray(membersResponse.data) ? membersResponse.data : []);
        if (workspaceResponse.data.is_owner) {
          const requestsResponse = await api.get(`/workspace/${workspaceId}/join-requests/`);
          setJoinRequests(Array.isArray(requestsResponse.data) ? requestsResponse.data : []);
          const invitationsResponse = await api.get(`/workspace/${workspaceId}/invitations/`);
          setInvitations(Array.isArray(invitationsResponse.data) ? invitationsResponse.data : []);
        }
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("This workspace could not be loaded.");
      }
    };

    loadWorkspace();
  }, [workspaceId, navigate]);

  const DeleteNote = async (id) => {
    if (!window.confirm("Delete this note?")) return;

    try {
      await api.delete(`/notes/${id}/`);
      setNotes((current) => current.filter((note) => note.id !== id));
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const DeleteDocument = async (id) => {
    if (!window.confirm("Delete this document?")) return;

    try {
      await api.delete(`/documents/workspace/${workspaceId}/document/${id}/delete/`);
      setDocuments((current) => current.filter((document) => document.id !== id));
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const DownloadDocument = async (document) => {
    try {
      const response = await api.get(
        `/documents/workspace/${workspaceId}/document/${document.id}/download/`,
        { responseType: "blob" }
      );
      const blobUrl = window.URL.createObjectURL(response.data);
      const link = window.document.createElement("a");
      link.href = blobUrl;
      link.download = document.title || "document";
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const toggleJoinRequests = async () => {
    if (!workspace?.is_owner) return;
    try {
      const response = await api.patch(`/workspace/${workspaceId}/`, {
        join_requests_enabled: !workspace.join_requests_enabled,
      });
      setWorkspace(response.data);
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const resolveJoinRequest = async (requestId, action) => {
    try {
      await api.post(`/workspace/${workspaceId}/join-requests/${requestId}/${action}/`);
      setJoinRequests((current) => current.filter((item) => item.id !== requestId));
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const searchUsers = async (event) => {
    const value = event.target.value;
    setMemberSearch(value);
    if (value.trim().length < 2) {
      setMemberResults([]);
      return;
    }
    try {
      const response = await api.get("/account/search/", { params: { q: value.trim() } });
      setMemberResults(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const addMember = async (userId) => {
    try {
      const response = await api.post(`/workspace/${workspaceId}/members/`, { user_id: userId });
      setInvitations((current) => [response.data, ...current]);
      setMemberResults((current) => current.filter((user) => user.id !== userId));
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const removeMember = async (membershipId) => {
    if (!window.confirm("Remove this member from the workspace?")) return;
    try {
      await api.delete(`/workspace/${workspaceId}/members/${membershipId}/`);
      setMembers((current) => current.filter((member) => member.id !== membershipId));
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const cancelInvitation = async (invitationId) => {
    try {
      await api.post(`/workspace/${workspaceId}/invitations/${invitationId}/cancel/`);
      setInvitations((current) =>
        current.map((invitation) =>
          invitation.id === invitationId
            ? { ...invitation, status: "CANCELLED" }
            : invitation
        )
      );
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  const resendInvitation = async (invitationId) => {
    try {
      const response = await api.post(
        `/workspace/${workspaceId}/invitations/${invitationId}/resend/`
      );
      setInvitations((current) =>
        current.map((invitation) =>
          invitation.id === invitationId ? response.data : invitation
        )
      );
    } catch (requestError) {
      redirectIfUnauthorized(requestError);
    }
  };

  if (!workspace) {
    return (
      <div className="page">
        <div className="paper-card p-10">
          {error ? (
            <>
              <p className="serif text-lg">{error}</p>
              <button className="btn btn--ghost btn--sm mt-4" onClick={() => navigate("/dashboard")}>
                ← Back to dashboard
              </button>
            </>
          ) : (
            <p className="mono text-[0.66rem] uppercase tracking-[0.2em] text-[color:var(--muted)]">
              opening the desk…
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="ink-panel rise p-6 sm:p-8">
        <div className="relative z-10">
          <button
            className="mono mb-4 inline-flex items-center gap-2 text-[0.62rem] uppercase tracking-[0.18em] text-[#b6a996] transition hover:text-[#fdf7ec]"
            onClick={() => navigate("/dashboard")}
          >
            ← all workspaces
          </button>

          <h1 className="text-[clamp(1.8rem,3.4vw,2.5rem)] leading-tight text-[#fdf7ec]">
            {workspace.title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cfc3b3]">
            {workspace.description?.trim() || "No description yet."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              className="btn btn--accent btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/create-note`)}
            >
              + New note
            </button>
            <button
              className="btn btn--jade btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/upload-document`)}
            >
              + Upload document
            </button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/chat`)}
            >
              Ask workspace
            </button>
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/discussion`)}
            >
              Discussion
            </button>
            {workspace.is_owner ? (
              <button
                className="btn btn--ghost btn--sm"
                onClick={toggleJoinRequests}
              >
                Join requests {workspace.join_requests_enabled ? "on" : "off"}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="paper-card mt-5 p-5">
        <div className="panel-head">
          <h2>Members <span className="count-badge">{members.length}</span></h2>
        </div>
        <div className="flex flex-col gap-2.5">
          {members.map((member) => (
            <div key={member.id} className="row-item">
              <div>
                <span className="row-item__title">
                  {member.user.name || member.user.username}
                </span>
                <p className="mono mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                  {member.role} · joined {new Date(member.joined_at).toLocaleDateString()}
                </p>
              </div>
              {workspace.is_owner && member.role !== "owner" ? (
                <button
                  className="btn btn--quiet btn--sm"
                  onClick={() => removeMember(member.id)}
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
        </div>

        {workspace.is_owner ? (
          <div className="mt-4 border-t border-[rgba(27,23,20,0.12)] pt-4">
            <div className="field">
              <label className="field-label" htmlFor="member-search">Add registered user</label>
              <input
                id="member-search"
                className="field-input"
                value={memberSearch}
                onChange={searchUsers}
                placeholder="Search by name or username"
              />
            </div>
            {memberResults.length > 0 ? (
              <div className="mt-2 flex flex-col gap-2">
                {memberResults.map((user) => (
                  <div key={user.id} className="row-item">
                    <span>{user.first_name || user.username} {user.last_name || ""}</span>
                    <button className="btn btn--jade btn--sm" onClick={() => addMember(user.id)}>
                      Add
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            {joinRequests.length > 0 ? (
              <div className="mt-5">
                <h3 className="mb-2">Pending join requests</h3>
                {joinRequests.map((item) => (
                  <div key={item.id} className="row-item">
                    <span>{item.user.name || item.user.username}</span>
                    <div className="flex gap-2">
                      <button
                        className="btn btn--jade btn--sm"
                        onClick={() => resolveJoinRequest(item.id, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn--quiet btn--sm"
                        onClick={() => resolveJoinRequest(item.id, "reject")}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {invitations.length > 0 ? (
              <div className="mt-5">
                <h3 className="mb-2">Workspace invitations</h3>
                {invitations.map((item) => (
                  <div key={item.id} className="row-item">
                    <div>
                      <span>{item.invitee?.name || item.invitee?.username}</span>
                      <p className="mono mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                        {item.status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {item.status === "PENDING" ? (
                        <button
                          className="btn btn--quiet btn--sm"
                          onClick={() => cancelInvitation(item.id)}
                        >
                          Cancel
                        </button>
                      ) : (
                        <button
                          className="btn btn--ghost btn--sm"
                          onClick={() => resendInvitation(item.id)}
                        >
                          Resend
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="paper-card p-5">
          <div className="panel-head">
            <div className="flex items-center gap-2">
              <span className="text-[color:var(--clay)]">
                <NoteIcon />
              </span>
              <h2>Notes</h2>
              <span className="count-badge">{notes.length}</span>
            </div>
            <button
              className="btn btn--quiet btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/create-note`)}
            >
              add
            </button>
          </div>

          {notes.length === 0 ? (
            <p className="stitched px-4 py-6 text-center text-sm text-[color:var(--ink-soft)]">
              Nothing written yet. Start with the thought you had on the way here.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {notes.map((note) => (
                <div key={note.id} className="row-item">
                  <div className="min-w-0">
                    <h3
                      className="row-item__title"
                      onClick={
                        note.author?.id === currentUser?.id
                          ? () => navigate(`/workspace/${workspaceId}/note-update/${note.id}`)
                          : undefined
                      }
                    >
                      {note.title}
                    </h3>
                    <p className="mono mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                      {note.author?.name || "Unknown author"}
                    </p>
                  </div>
                  {note.author?.id === currentUser?.id ? (
                    <button
                      className="btn btn--quiet btn--sm"
                      onClick={() => DeleteNote(note.id)}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="paper-card p-5">
          <div className="panel-head">
            <div className="flex items-center gap-2">
              <span className="text-[color:var(--jade)]">
                <DocumentIcon />
              </span>
              <h2>Documents</h2>
              <span className="count-badge">{documents.length}</span>
            </div>
            <button
              className="btn btn--quiet btn--sm"
              onClick={() => navigate(`/workspace/${workspaceId}/upload-document`)}
            >
              upload
            </button>
          </div>

          {documents.length === 0 ? (
            <p className="stitched px-4 py-6 text-center text-sm text-[color:var(--ink-soft)]">
              No documents yet. Upload one and ask it questions.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {documents.map((document) => (
                <div key={document.id} className="row-item">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => DownloadDocument(document)}
                      className="serif block truncate text-[0.98rem] no-underline transition hover:text-[color:var(--clay)]"
                    >
                      {document.title}
                    </button>
                    <p className="mono mt-0.5 truncate text-[0.58rem] uppercase tracking-[0.12em] text-[color:var(--muted)]">
                      {document.uploader?.name || "Unknown uploader"} · {document.file?.split("/").pop()}
                    </p>
                  </div>

                  <div className="flex flex-none gap-1.5">
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() =>
                        navigate(`/workspace/${workspaceId}/document/${document.id}/chat`)
                      }
                    >
                      Ask
                    </button>
                    <button
                      className="btn btn--quiet btn--sm"
                      onClick={() => DeleteDocument(document.id)}
                      style={{ display: document.uploader?.id === currentUser?.id ? undefined : "none" }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Workspace;
