import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, Icon } from "./ui";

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
    <div className="page form-page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="page-eyebrow">New note</p>
          <h1>Write it down before it evaporates</h1>
        </div>
        <Button
          variant="ghost"
          onClick={() => navigate(`/workspace/${workspaceId}`)}
        >
          <Icon name="chevron" size={16} className="is-flipped" /> Back
        </Button>
      </div>

      <form onSubmit={handleCreateNote} className="form-card">
        {error && (
          <div className="page-alert" role="alert">{error}</div>
        )}

        <div className="dashboard-layout__main" style={{ gap: "1rem" }}>
          <div className="form-field">
            <label htmlFor="note-title">Title</label>
            <input
              id="note-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Interview takeaways"
              autoFocus
            />
          </div>

          <div className="form-field">
            <label htmlFor="note-content">Content</label>
            <textarea
              id="note-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Paste rough thoughts or write a structured technical note."
            />
          </div>

          <div className="form-footer">
            <small>
              {content.trim() ? `${content.trim().split(/\s+/).length} words` : "empty note"}
            </small>
            <Button type="submit" disabled={submitting}>
              <Icon name="note" size={16} />
              {submitting ? "Saving…" : "Save note"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateNote;
