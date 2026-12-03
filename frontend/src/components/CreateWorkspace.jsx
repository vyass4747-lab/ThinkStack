import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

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
    <div className="page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="eyebrow">New workspace</p>
          <h2 className="mt-1">A desk for one idea</h2>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => navigate("/dashboard")}>
          ← Cancel
        </button>
      </div>

      <form onSubmit={handleCreateWorkspace} className="paper-card rise mx-auto max-w-2xl p-6 sm:p-8">
        <p className="text-sm leading-relaxed text-[color:var(--ink-soft)]">
          Worth naming well — the title shows up on your dashboard, and the description is
          the first thing future-you reads when opening it months later.
        </p>

        {error && (
          <div className="alert mt-5" role="alert">
            <span aria-hidden="true">▲</span>
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-4">
          <div className="field">
            <label className="field-label" htmlFor="workspace-title">
              Title
            </label>
            <input
              id="workspace-title"
              className="field-input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Thesis chapter 3 — sources"
              autoFocus
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="workspace-description">
              Description
            </label>
            <textarea
              id="workspace-description"
              className="field-input min-h-[130px] resize-y"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What lives in here, and what do you want to get out of it?"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="mono text-[0.6rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              {title.length}/200 characters
            </span>
            <button type="submit" className="btn btn--accent" disabled={submitting}>
              {submitting ? <span className="spinner" aria-hidden="true" /> : null}
              {submitting ? "Building…" : "Create workspace"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateWorkspace;
