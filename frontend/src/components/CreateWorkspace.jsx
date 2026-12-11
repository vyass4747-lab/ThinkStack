import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { Button, Icon } from "./ui";

const CreateWorkspace = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Give the workspace a title first.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await api.post("workspace/", {
        title: title.trim(),
        description: description.trim(),
      });

      navigate(`/workspace/${response.data.id}`);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        navigate("/");
        return;
      }
      setError("That workspace could not be created. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page form-page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="page-eyebrow">New workspace</p>
          <h1>A desk for one idea</h1>
        </div>
        <Button variant="ghost" onClick={() => navigate("/dashboard")}>
          <Icon name="chevron" size={16} className="is-flipped" /> Cancel
        </Button>
      </div>

      <form onSubmit={handleCreateWorkspace} className="form-card">
        <p className="form-card__intro">
          Worth naming well — the title shows up on your dashboard, and the description is
          the first thing future-you reads when opening it months later.
        </p>

        {error && (
          <div className="page-alert" role="alert">{error}</div>
        )}

        <div className="dashboard-layout__main" style={{ gap: "1rem", marginTop: "1rem" }}>
          <div className="form-field">
            <label htmlFor="workspace-title">Title</label>
            <input
              id="workspace-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Platform architecture"
              autoFocus
            />
          </div>

          <div className="form-field">
            <label htmlFor="workspace-description">Description</label>
            <textarea
              id="workspace-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What lives in this workspace?"
            />
          </div>

          <div className="form-footer">
            <small>
              {title.length}/200 characters
            </small>
            <Button type="submit" disabled={submitting}>
              <Icon name="workspace" size={16} />
              {submitting ? "Building…" : "Create workspace"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateWorkspace;
