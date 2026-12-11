import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, Icon, Skeleton } from "./ui";

const NoteEdit = () => {
  const { NoteId, workspaceId } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const fetchNote = async () => {
      try {
        const response = await api.get(`notes/${NoteId}/`);
        setTitle(response.data.title ?? "");
        setContent(response.data.content ?? "");
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          navigate("/");
          return;
        }
        setError("That note could not be loaded.");
      } finally {
        setLoading(false);
      }
    };

    fetchNote();
  }, [NoteId, navigate]);

  const UpdateNote = async (event) => {
    event?.preventDefault();
    setError("");
    setSaving(true);

    try {
      await api.patch(`/notes/${NoteId}/`, { title, content });
      setSaved(true);
      navigate(`/workspace/${workspaceId}`);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        navigate("/");
        return;
      }
      setError("Saving failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page form-page">
        <div className="workspace-loading">
          <Skeleton className="workspace-loading__title" />
          <Skeleton className="workspace-loading__line" />
        </div>
      </div>
    );
  }

  return (
    <div className="page form-page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="page-eyebrow">Edit note</p>
          <h1>Rework it until it makes sense</h1>
        </div>
        <div className="dashboard-header__actions">
          <Button
            variant="ghost"
            onClick={() => navigate(`/workspace/${workspaceId}`)}
          >
            <Icon name="chevron" size={16} className="is-flipped" /> Back
          </Button>
          <Button onClick={UpdateNote} disabled={saving}>
            {saving ? "Saving…" : saved ? "Saved ✓" : "Save note"}
          </Button>
        </div>
      </div>

      {error && (
        <div className="page-alert" role="alert">{error}</div>
      )}

      <form onSubmit={UpdateNote} className="form-card">
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Untitled note"
          className="note-editor__title"
        />

        <div className="note-editor__divider" />

        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write freely. You can restructure it later."
          className="note-editor__content"
        />
      </form>
    </div>
  );
};

export default NoteEdit;
