import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const CreateNote = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCreateNote = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("A note needs a title.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("notes/", {
        workspace: workspaceId,
        title: title.trim(),
        content,
      });

      navigate(`/workspace/${workspaceId}`);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        navigate("/");
        return;
      }
      setError("That note could not be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="eyebrow">New note</p>
          <h2 className="mt-1">Write it down before it evaporates</h2>
        </div>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => navigate(`/workspace/${workspaceId}`)}
        >
          ← Back to workspace
        </button>
      </div>

      <form onSubmit={handleCreateNote} className="paper-card rise mx-auto max-w-2xl p-6 sm:p-8">
        {error && (
          <div className="alert mb-5" role="alert">
            <span aria-hidden="true">▲</span>
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-4">
          <div className="field">
            <label className="field-label" htmlFor="note-title">
              Title
            </label>
            <input
              id="note-title"
              className="field-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Interview takeaways — 24 Oct"
              autoFocus
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="note-content">
              Content
            </label>
            <textarea
              id="note-content"
              className="field-input min-h-[220px] resize-y leading-relaxed"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Paste rough thoughts. You can tidy them later — that is what the space is for."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="mono text-[0.6rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              {content.trim() ? `${content.trim().split(/\s+/).length} words` : "empty note"}
            </span>
            <button type="submit" className="btn btn--accent" disabled={submitting}>
              {submitting ? <span className="spinner" aria-hidden="true" /> : null}
              {submitting ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateNote;
