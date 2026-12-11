import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { Button, Icon } from "./ui";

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
    <div className="page form-page">
      <div className="section-head" style={{ marginTop: 0 }}>
        <div>
          <p className="page-eyebrow">New document</p>
          <h1>Feed the stack something to read</h1>
        </div>
        <Button
          variant="ghost"
          onClick={() => navigate(`/workspace/${workspaceId}`)}
        >
          <Icon name="chevron" size={16} className="is-flipped" /> Back
        </Button>
      </div>

      <form onSubmit={uploadDocument} className="form-card">
        {error && (
          <div className="page-alert" role="alert">{error}</div>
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
          className={`upload-dropzone ${dragging ? "is-dragging" : ""}`}
        >
          <span className="upload-dropzone__icon">
            <CloudIcon />
          </span>
          <strong>
            {file ? file.name : "Drop a file here, or click to browse"}
          </strong>
          <small>
            {file ? `${(file.size / 1024).toFixed(1)} kb selected` : "pdf · docx · txt"}
          </small>

          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
        </label>

        <div className="form-field" style={{ marginTop: "1rem" }}>
          <label htmlFor="document-title">Document title</label>
          <input
            id="document-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Annual report 2025"
          />
        </div>

        <div className="form-footer">
          <Button
            variant="quiet"
            type="button"
            onClick={() => fileInput.current?.click()}
          >
            Choose another file
          </Button>
          <Button type="submit" disabled={submitting || !file}>
            <Icon name="document" size={16} />
            {submitting ? "Uploading…" : "Upload document"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UploadDocument;
