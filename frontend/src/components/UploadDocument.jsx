import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const CloudIcon = () => (
  <svg
    width="46"
    height="46"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.5a3.5 3.5 0 0 1 .4 6.97" />
    <path d="M12 21v-7" />
    <path d="m9 16.5 3-3 3 3" />
  </svg>
);

const UploadDocument = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const fileInput = useRef(null);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const pickFile = (selected) => {
    if (!selected) return;

    setFile(selected);
    setError("");
    if (!title.trim()) {
      setTitle(selected.name.replace(/\.[^.]+$/, ""));
    }
  };

  const uploadDocument = async (event) => {
    event.preventDefault();
    setError("");

    if (!file) {
      setError("Choose a file first.");
      return;
    }

    const formData = new FormData();
    formData.append("workspace", workspaceId);
    formData.append("file", file);
    formData.append("title", title.trim() || file.name);

    setSubmitting(true);

    try {
      await api.post("documents/", formData);
      navigate(`/workspace/${workspaceId}`);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        navigate("/");
        return;
      }
      setError("Upload failed. PDF, DOCX and TXT up to the server limit are supported.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="eyebrow">New document</p>
          <h2 className="mt-1">Feed the stack something to read</h2>
        </div>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => navigate(`/workspace/${workspaceId}`)}
        >
          ← Back to workspace
        </button>
      </div>

      <form onSubmit={uploadDocument} className="paper-card rise mx-auto max-w-2xl p-6 sm:p-8">
        {error && (
          <div className="alert mb-5" role="alert">
            <span aria-hidden="true">▲</span>
            <span>{error}</span>
          </div>
        )}

        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            pickFile(event.dataTransfer.files?.[0]);
          }}
          className="stitched flex cursor-pointer flex-col items-center gap-2 px-6 py-10 text-center transition"
          style={{
            background: dragging ? "rgba(224,163,36,0.14)" : "rgba(255,253,247,0.7)",
            transform: dragging ? "translate(-2px,-2px)" : "none",
          }}
        >
          <span className="text-[color:var(--clay)]">
            <CloudIcon />
          </span>
          <span className="serif text-[1.05rem]">
            {file ? file.name : "Drop a file here, or click to browse"}
          </span>
          <span className="mono text-[0.6rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
            {file ? `${(file.size / 1024).toFixed(1)} kb selected` : "pdf · docx · txt"}
          </span>

          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
        </label>

        <div className="field mt-5">
          <label className="field-label" htmlFor="document-title">
            Document title
          </label>
          <input
            id="document-title"
            className="field-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Annual report 2025"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => fileInput.current?.click()}
          >
            Choose another file
          </button>
          <button type="submit" className="btn btn--jade" disabled={submitting || !file}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? "Uploading…" : "Upload document"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UploadDocument;
