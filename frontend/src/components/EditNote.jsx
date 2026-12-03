import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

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
      <div className="page">
        <div className="paper-card p-10">
          <p className="mono text-[0.66rem] uppercase tracking-[0.2em] text-[color:var(--muted)]">
            opening note…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="eyebrow">Edit note</p>
          <h2 className="mt-1">Rework it until it makes sense</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => navigate(`/workspace/${workspaceId}`)}
          >
            ← Back
          </button>
          <button className="btn btn--accent btn--sm" onClick={UpdateNote} disabled={saving}>
            {saving ? "Saving…" : saved ? "Saved ✓" : "Save note"}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert mb-4" role="alert">
          <span aria-hidden="true">▲</span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={UpdateNote} className="paper-card rise mx-auto max-w-3xl p-6 sm:p-8">
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Untitled note"
          className="field-input serif border-transparent bg-transparent px-1 text-[1.6rem] font-semibold focus:shadow-none"
        />

        <div
          className="my-4 h-px w-full"
          style={{ background: "color-mix(in srgb, var(--ink) 14%, transparent)" }}
        />

        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write freely. You can restructure it later."
          className="field-input min-h-[60vh] resize-y border-transparent bg-transparent px-1 leading-8 focus:shadow-none"
        />
      </form>
    </div>
  );
};

export default NoteEdit;
