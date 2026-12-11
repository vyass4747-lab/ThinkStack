import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Avatar, Badge, Button, EmptyState, Icon, Skeleton } from "./ui";

const formatDate = (value) => {
  if (!value) return "Unknown date";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const fileType = (document) => {
  const extension = document.title?.split(".").pop()?.toLowerCase();
  if (["pdf", "docx", "txt"].includes(extension)) return extension.toUpperCase();
  return "DOC";
};

const Workspace = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaceId } = useParams();

  const [workspace, setWorkspace] = useState(null);
  const [notes, setNotes] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [members, setMembers] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [documentQuery, setDocumentQuery] = useState("");
  const [documentFilter, setDocumentFilter] = useState("all");
  const [noteQuery, setNoteQuery] = useState("");
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [togglingJoinRequests, setTogglingJoinRequests] = useState(false);
  const [resolvingRequestId, setResolvingRequestId] = useState(null);
  const [addingMemberId, setAddingMemberId] = useState(null);
  const [removingMemberId, setRemovingMemberId] = useState(null);
  const [invitationActionId, setInvitationActionId] = useState(null);

  const activeSection = useMemo(() => {
    const section = location.hash.slice(1);
    return ["documents", "notes", "members"].includes(section)
      ? section
      : "overview";
  }, [location.hash]);

  useEffect(() => {
    let active = true;

    const loadWorkspace = async () => {
      try {
        const [
          workspaceResponse,
          notesResponse,
          documentsResponse,
          profileResponse,
          membersResponse,
        ] = await Promise.all([
          api.get(`workspace/${workspaceId}/`),
          api.get(`/notes/?workspace=${workspaceId}`),
          api.get(`/documents/workspace/${workspaceId}/`),
          api.get("/account/profile/"),
          api.get(`/workspace/${workspaceId}/members/`),
        ]);

        if (!active) return;

        setWorkspace(workspaceResponse.data);
        setNotes(Array.isArray(notesResponse.data) ? notesResponse.data : []);
        setDocuments(
          Array.isArray(documentsResponse.data) ? documentsResponse.data : []
        );
        setCurrentUser(profileResponse.data?.data || null);
        setMembers(
          Array.isArray(membersResponse.data) ? membersResponse.data : []
        );
        setError("");

        if (workspaceResponse.data.is_owner) {
          const [requestsResponse, invitationsResponse] = await Promise.all([
            api.get(`/workspace/${workspaceId}/join-requests/`),
            api.get(`/workspace/${workspaceId}/invitations/`),
          ]);
          if (!active) return;
          setJoinRequests(
            Array.isArray(requestsResponse.data) ? requestsResponse.data : []
          );
          setInvitations(
            Array.isArray(invitationsResponse.data)
              ? invitationsResponse.data
              : []
          );
        }
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("This workspace could not be loaded.");
      }
    };

    loadWorkspace();
    return () => {
      active = false;
    };
  }, [workspaceId, navigate]);

  const handleApiError = (requestError, fallback) => {
    if (requestError.response?.status === 401) {
      navigate("/");
      return;
    }
    setError(
      requestError.response?.data?.detail ||
        requestError.response?.data?.content?.[0] ||
        fallback
    );
  };

  const deleteNote = async (id) => {
    if (!window.confirm("Delete this note?")) return;
    setDeletingId(`note-${id}`);
    try {
      await api.delete(`/notes/${id}/`);
      setNotes((current) => current.filter((note) => note.id !== id));
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The note could not be deleted.");
    } finally {
      setDeletingId(null);
    }
  };

  const deleteDocument = async (id) => {
    if (!window.confirm("Delete this document?")) return;
    setDeletingId(`document-${id}`);
    try {
      await api.delete(
        `/documents/workspace/${workspaceId}/document/${id}/delete/`
      );
      setDocuments((current) =>
        current.filter((document) => document.id !== id)
      );
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The document could not be deleted.");
    } finally {
      setDeletingId(null);
    }
  };

  const downloadDocument = async (document) => {
    setDownloadingId(document.id);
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
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The document could not be downloaded.");
    } finally {
      setDownloadingId(null);
    }
  };

  const toggleJoinRequests = async () => {
    if (!workspace?.is_owner || togglingJoinRequests) return;
    setTogglingJoinRequests(true);
    try {
      const response = await api.patch(`/workspace/${workspaceId}/`, {
        join_requests_enabled: !workspace.join_requests_enabled,
      });
      setWorkspace(response.data);
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "Join request settings could not be updated.");
    } finally {
      setTogglingJoinRequests(false);
    }
  };

  const resolveJoinRequest = async (requestId, action) => {
    setResolvingRequestId(requestId);
    try {
      await api.post(
        `/workspace/${workspaceId}/join-requests/${requestId}/${action}/`
      );
      setJoinRequests((current) =>
        current.filter((item) => item.id !== requestId)
      );
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The join request could not be resolved.");
    } finally {
      setResolvingRequestId(null);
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
      const response = await api.get("/account/search/", {
        params: { q: value.trim() },
      });
      setMemberResults(Array.isArray(response.data) ? response.data : []);
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "Member search could not be completed.");
    }
  };

  const addMember = async (userId) => {
    setAddingMemberId(userId);
    try {
      const response = await api.post(`/workspace/${workspaceId}/members/`, {
        user_id: userId,
      });
      setInvitations((current) => [response.data, ...current]);
      setMemberResults((current) =>
        current.filter((user) => user.id !== userId)
      );
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The invitation could not be sent.");
    } finally {
      setAddingMemberId(null);
    }
  };

  const removeMember = async (membershipId) => {
    if (!window.confirm("Remove this member from the workspace?")) return;
    setRemovingMemberId(membershipId);
    try {
      await api.delete(
        `/workspace/${workspaceId}/members/${membershipId}/`
      );
      setMembers((current) =>
        current.filter((member) => member.id !== membershipId)
      );
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The member could not be removed.");
    } finally {
      setRemovingMemberId(null);
    }
  };

  const updateInvitation = async (invitationId, action) => {
    setInvitationActionId(invitationId);
    try {
      if (action === "cancel") {
        await api.post(
          `/workspace/${workspaceId}/invitations/${invitationId}/cancel/`
        );
        setInvitations((current) =>
          current.map((invitation) =>
            invitation.id === invitationId
              ? { ...invitation, status: "CANCELLED" }
              : invitation
          )
        );
      } else {
        const response = await api.post(
          `/workspace/${workspaceId}/invitations/${invitationId}/resend/`
        );
        setInvitations((current) =>
          current.map((invitation) =>
            invitation.id === invitationId ? response.data : invitation
          )
        );
      }
      setError("");
    } catch (requestError) {
      handleApiError(requestError, "The invitation could not be updated.");
    } finally {
      setInvitationActionId(null);
    }
  };

  const filteredDocuments = useMemo(() => {
    const needle = documentQuery.trim().toLowerCase();
    return documents.filter((document) => {
      const type = fileType(document).toLowerCase();
      const matchesType =
        documentFilter === "all" || type === documentFilter;
      const matchesQuery =
        !needle ||
        [document.title, document.uploader?.name, document.processing_status]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(needle));
      return matchesType && matchesQuery;
    });
  }, [documents, documentQuery, documentFilter]);

  const filteredNotes = useMemo(() => {
    const needle = noteQuery.trim().toLowerCase();
    if (!needle) return notes;
    return notes.filter((note) =>
      [note.title, note.content, note.author?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle))
    );
  }, [notes, noteQuery]);

  const notesByAuthor = useMemo(() => {
    const grouped = {};
    filteredNotes.forEach((note) => {
      const author = note.author?.name || "Unknown author";
      if (!grouped[author]) grouped[author] = [];
      grouped[author].push(note);
    });
    return Object.entries(grouped);
  }, [filteredNotes]);

  const ownerMember = members.find((member) => member.role === "owner");
  const ownerName =
    ownerMember?.user?.name ||
    ownerMember?.user?.username ||
    (workspace?.owner ? `User ${workspace.owner}` : "Workspace owner");

  const navigateSection = (section) => {
    navigate(
      section === "overview"
        ? `/workspace/${workspaceId}`
        : `/workspace/${workspaceId}#${section}`
    );
  };

  if (!workspace) {
    return (
      <div className="page workspace-page">
        <div className="workspace-loading">
          {error ? (
            <>
              <p>{error}</p>
              <Button variant="ghost" onClick={() => navigate("/dashboard")}>
                Back to overview
              </Button>
            </>
          ) : (
            <>
              <Skeleton className="workspace-loading__title" />
              <Skeleton className="workspace-loading__line" />
              <Skeleton className="workspace-loading__line" />
            </>
          )}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: "overview" },
    { id: "documents", label: "Documents", icon: "document" },
    { id: "notes", label: "Notes", icon: "note" },
    { id: "members", label: "Members", icon: "team" },
  ];

  return (
    <div className="page workspace-page">
      <section className="workspace-hero">
        <div className="workspace-hero__top">
          <div>
            <p className="page-eyebrow">Workspace</p>
            <h1>{workspace.title}</h1>
            <p>{workspace.description?.trim() || "No description yet."}</p>
          </div>
          <div className="workspace-hero__actions">
            <Button
              variant="primary"
              onClick={() => navigate(`/workspace/${workspaceId}/create-note`)}
            >
              <Icon name="plus" size={16} /> New note
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                navigate(`/workspace/${workspaceId}/upload-document`)
              }
            >
              <Icon name="document" size={16} /> Upload document
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate(`/workspace/${workspaceId}/chat`)}
            >
              <Icon name="spark" size={16} /> Ask workspace
            </Button>
          </div>
        </div>

        <div className="workspace-hero__meta">
          <div>
            <Avatar name={ownerName} size="sm" />
            <span>
              <small>Owner</small>
              <strong>{ownerName}</strong>
            </span>
          </div>
          <div>
            <small>Your role</small>
            <strong>{workspace.role || (workspace.is_owner ? "Owner" : "Member")}</strong>
          </div>
          <div>
            <small>Members</small>
            <strong>{workspace.member_count || members.length}</strong>
          </div>
          {workspace.is_owner ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={togglingJoinRequests}
              onClick={toggleJoinRequests}
            >
              Join requests {workspace.join_requests_enabled ? "on" : "off"}
            </Button>
          ) : null}
        </div>
      </section>

      {error ? (
        <div className="page-alert" role="alert">{error}</div>
      ) : null}

      <nav className="workspace-tabs" aria-label="Workspace navigation">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={activeSection === tab.id ? "is-active" : ""}
            aria-current={activeSection === tab.id ? "page" : undefined}
            onClick={() => navigateSection(tab.id)}
          >
            <Icon name={tab.icon} size={16} />
            {tab.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => navigate(`/workspace/${workspaceId}/discussion`)}
        >
          <Icon name="discussion" size={16} />
          Discussions
        </button>
      </nav>

      {activeSection === "overview" ? (
        <div className="workspace-overview">
          <section className="workspace-panel">
            <div className="workspace-panel__header">
              <div>
                <p className="page-eyebrow">Knowledge</p>
                <h2>Recent documents</h2>
              </div>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => navigateSection("documents")}
              >
                View all
              </Button>
            </div>
            {documents.length === 0 ? (
              <EmptyState
                icon="document"
                title="No documents yet"
                description="Upload a PDF, DOCX, or TXT file to make it searchable by the workspace assistant."
              />
            ) : (
              <div className="resource-list">
                {documents.slice(0, 4).map((document) => (
                  <div key={document.id}>
                    <span className="resource-list__icon">
                      <Icon name="document" size={17} />
                    </span>
                    <span>
                      <strong>{document.title}</strong>
                      <small>
                        {document.uploader?.name || "Unknown uploader"} ·{" "}
                        {formatDate(document.uploaded_at)}
                      </small>
                    </span>
                    <Badge>{fileType(document)}</Badge>
                    <Button
                      variant="quiet"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/workspace/${workspaceId}/document/${document.id}/chat`
                        )
                      }
                    >
                      Ask
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="workspace-panel">
            <div className="workspace-panel__header">
              <div>
                <p className="page-eyebrow">Writing</p>
                <h2>Recent notes</h2>
              </div>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => navigateSection("notes")}
              >
                View all
              </Button>
            </div>
            {notes.length === 0 ? (
              <EmptyState
                icon="note"
                title="No notes yet"
                description="Create a shared workspace note and identify the author automatically."
              />
            ) : (
              <div className="resource-list">
                {notes.slice(0, 4).map((note) => (
                  <div key={note.id}>
                    <span className="resource-list__icon">
                      <Icon name="note" size={17} />
                    </span>
                    <span>
                      <strong>{note.title}</strong>
                      <small>
                        {note.author?.name || "Unknown author"} ·{" "}
                        {formatDate(note.updated_at)}
                      </small>
                    </span>
                    {note.author?.id === currentUser?.id ? (
                      <Button
                        variant="quiet"
                        size="sm"
                        onClick={() =>
                          navigate(
                            `/workspace/${workspaceId}/note-update/${note.id}`
                          )
                        }
                      >
                        Edit
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="workspace-panel workspace-panel--members">
            <div className="workspace-panel__header">
              <div>
                <p className="page-eyebrow">People</p>
                <h2>Workspace members</h2>
              </div>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => navigateSection("members")}
              >
                Manage
              </Button>
            </div>
            <div className="member-avatars">
              {members.slice(0, 8).map((member) => (
                <div key={member.id}>
                  <Avatar name={member.user?.name || member.user?.username} />
                  <span>
                    <strong>{member.user?.name || member.user?.username}</strong>
                    <small>{member.role}</small>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {activeSection === "documents" ? (
        <section className="workspace-panel workspace-panel--full">
          <div className="workspace-panel__header workspace-panel__header--toolbar">
            <div>
              <p className="page-eyebrow">Document library</p>
              <h2>Documents</h2>
            </div>
            <div className="resource-toolbar">
              <div className="resource-search">
                <Icon name="search" size={15} />
                <input
                  type="search"
                  value={documentQuery}
                  onChange={(event) => setDocumentQuery(event.target.value)}
                  placeholder="Search documents"
                  aria-label="Search documents"
                />
              </div>
              <select
                value={documentFilter}
                onChange={(event) => setDocumentFilter(event.target.value)}
                aria-label="Filter document type"
              >
                <option value="all">All types</option>
                <option value="pdf">PDF</option>
                <option value="docx">DOCX</option>
                <option value="txt">TXT</option>
              </select>
              <Button
                variant="primary"
                onClick={() =>
                  navigate(`/workspace/${workspaceId}/upload-document`)
                }
              >
                <Icon name="plus" size={16} /> Upload
              </Button>
            </div>
          </div>

          {filteredDocuments.length === 0 ? (
            <EmptyState
              icon="document"
              title={documents.length === 0 ? "No documents yet" : "No matches"}
              description={
                documents.length === 0
                  ? "Upload a document to start building workspace knowledge."
                  : "Try another title, uploader, or file type."
              }
            />
          ) : (
            <div className="document-table">
              <div className="document-table__head">
                <span>Document</span>
                <span>Uploader</span>
                <span>Uploaded</span>
                <span>Status</span>
                <span>Actions</span>
              </div>
              {filteredDocuments.map((document) => (
                <div className="document-table__row" key={document.id}>
                  <span>
                    <span className="document-type">{fileType(document)}</span>
                    <strong>{document.title}</strong>
                  </span>
                  <span>{document.uploader?.name || "Unknown uploader"}</span>
                  <span>{formatDate(document.uploaded_at)}</span>
                  <span>
                    <Badge>{document.processing_status || "uploaded"}</Badge>
                  </span>
                  <span>
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={downloadingId === document.id}
                      onClick={() => downloadDocument(document)}
                    >
                      {downloadingId === document.id ? "Downloading…" : "Download"}
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      onClick={() =>
                        navigate(
                          `/workspace/${workspaceId}/document/${document.id}/chat`
                        )
                      }
                    >
                      Ask
                    </Button>
                    {document.uploader?.id === currentUser?.id ? (
                      <Button
                        variant="quiet"
                        size="sm"
                        disabled={deletingId === `document-${document.id}`}
                        onClick={() => deleteDocument(document.id)}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {activeSection === "notes" ? (
        <section className="workspace-panel workspace-panel--full">
          <div className="workspace-panel__header workspace-panel__header--toolbar">
            <div>
              <p className="page-eyebrow">Shared writing</p>
              <h2>Workspace notes</h2>
            </div>
            <div className="resource-toolbar">
              <div className="resource-search">
                <Icon name="search" size={15} />
                <input
                  type="search"
                  value={noteQuery}
                  onChange={(event) => setNoteQuery(event.target.value)}
                  placeholder="Search notes"
                  aria-label="Search notes"
                />
              </div>
              <Button
                variant="primary"
                onClick={() => navigate(`/workspace/${workspaceId}/create-note`)}
              >
                <Icon name="plus" size={16} /> New note
              </Button>
            </div>
          </div>

          {notesByAuthor.length === 0 ? (
            <EmptyState
              icon="note"
              title={notes.length === 0 ? "No notes yet" : "No matches"}
              description={
                notes.length === 0
                  ? "Create the first shared note for this workspace."
                  : "Try another author, title, or phrase."
              }
            />
          ) : (
            <div className="notes-by-author">
              {notesByAuthor.map(([author, authorNotes]) => (
                <section key={author}>
                  <div className="notes-by-author__label">
                    <Avatar name={author} size="sm" />
                    <span>
                      <strong>{author}</strong>
                      <small>{authorNotes.length} note{authorNotes.length === 1 ? "" : "s"}</small>
                    </span>
                  </div>
                  <div className="note-grid">
                    {authorNotes.map((note) => (
                      <article key={note.id}>
                        <h3>{note.title}</h3>
                        <p>{note.content?.trim() || "No content yet."}</p>
                        <div>
                          <small>Updated {formatDate(note.updated_at)}</small>
                          {note.author?.id === currentUser?.id ? (
                            <span>
                              <Button
                                variant="quiet"
                                size="sm"
                                onClick={() =>
                                  navigate(
                                    `/workspace/${workspaceId}/note-update/${note.id}`
                                  )
                                }
                              >
                                Edit
                              </Button>
                              <Button
                                variant="quiet"
                                size="sm"
                                disabled={deletingId === `note-${note.id}`}
                                onClick={() => deleteNote(note.id)}
                              >
                                Delete
                              </Button>
                            </span>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {activeSection === "members" ? (
        <div className="workspace-members">
          <section className="workspace-panel">
            <div className="workspace-panel__header">
              <div>
                <p className="page-eyebrow">People</p>
                <h2>Members</h2>
              </div>
              <Badge>{members.length}</Badge>
            </div>
            <div className="member-list">
              {members.map((member) => (
                <div key={member.id}>
                  <Avatar name={member.user?.name || member.user?.username} />
                  <span>
                    <strong>{member.user?.name || member.user?.username}</strong>
                    <small>
                      @{member.user?.username} · joined{" "}
                      {formatDate(member.joined_at)}
                    </small>
                  </span>
                  <Badge>{member.role}</Badge>
                  {workspace.is_owner && member.role !== "owner" ? (
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={removingMemberId === member.id}
                      onClick={() => removeMember(member.id)}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          {workspace.is_owner ? (
            <section className="workspace-panel">
              <div className="workspace-panel__header">
                <div>
                  <p className="page-eyebrow">Administration</p>
                  <h2>Invite and approve</h2>
                </div>
              </div>

              <div className="member-admin">
                <label htmlFor="member-search">Invite a registered user</label>
                <div className="resource-search">
                  <Icon name="search" size={15} />
                  <input
                    id="member-search"
                    type="search"
                    value={memberSearch}
                    onChange={searchUsers}
                    placeholder="Search name or username"
                  />
                </div>
                {memberResults.map((user) => (
                  <div key={user.id}>
                    <span>
                      <strong>
                        {[user.first_name, user.last_name].filter(Boolean).join(" ") ||
                          user.username}
                      </strong>
                      <small>@{user.username}</small>
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={addingMemberId === user.id}
                      onClick={() => addMember(user.id)}
                    >
                      Invite
                    </Button>
                  </div>
                ))}
              </div>

              {joinRequests.length > 0 ? (
                <div className="member-admin__group">
                  <h3>Pending join requests</h3>
                  {joinRequests.map((item) => (
                    <div key={item.id}>
                      <span>
                        <strong>{item.user?.name || item.user?.username}</strong>
                        <small>Requested {formatDate(item.requested_at)}</small>
                      </span>
                      <div>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={resolvingRequestId === item.id}
                          onClick={() => resolveJoinRequest(item.id, "approve")}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="quiet"
                          size="sm"
                          disabled={resolvingRequestId === item.id}
                          onClick={() => resolveJoinRequest(item.id, "reject")}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {invitations.length > 0 ? (
                <div className="member-admin__group">
                  <h3>Workspace invitations</h3>
                  {invitations.map((item) => (
                    <div key={item.id}>
                      <span>
                        <strong>{item.invitee?.name || item.invitee?.username}</strong>
                        <small>{item.status}</small>
                      </span>
                      {item.status === "PENDING" ? (
                        <Button
                          variant="quiet"
                          size="sm"
                          disabled={invitationActionId === item.id}
                          onClick={() => updateInvitation(item.id, "cancel")}
                        >
                          Cancel
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={invitationActionId === item.id}
                          onClick={() => updateInvitation(item.id, "resend")}
                        >
                          Resend
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default Workspace;
