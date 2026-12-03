import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { saveSession } from "../api/axios";
import AuthShell from "./AuthShell";
import PasswordInput from "./PasswordInput";

const FieldError = ({ children }) =>
  children ? (
    <p className="field-error">
      <span aria-hidden="true">▲</span>
      {children}
    </p>
  ) : null;

const Login = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setGeneralError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Enter the email you signed up with.";
    if (!form.password) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await api.post("account/login/", {
        email: form.email.trim(),
        password: form.password,
      });

      saveSession(response.data);
      navigate("/dashboard");
    } catch (error) {
      const data = error.response?.data;

      if (!error.response) {
        setGeneralError("Cannot reach the API on port 8000 — is the Django server running?");
      } else if (data?.detail) {
        setGeneralError(data.detail);
      } else if (data && typeof data === "object") {
        const nextFieldErrors = {};
        Object.entries(data).forEach(([key, value]) => {
          nextFieldErrors[key] = Array.isArray(value) ? value.join(" ") : String(value);
        });
        setErrors(nextFieldErrors);
      } else {
        setGeneralError(`Login failed (${error.response.status}). Please try again.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Pick up where your"
      highlight="thinking stopped."
      copy="Your notes, documents and the answers you pulled out of them are exactly where you left them."
    >
      <div className="stagger">
        <header>
          <p className="eyebrow">Sign in</p>
          <h2 className="mt-2 text-[1.7rem] leading-tight">Open your stack</h2>
          <p className="mt-2 text-sm text-[color:var(--ink-soft)]">
            First time here?{" "}
            <Link to="/register" className="link-underline">
              Create an account
            </Link>
          </p>
        </header>

        {generalError && (
          <div className="alert mt-5" role="alert">
            <span aria-hidden="true">▲</span>
            <span>{generalError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4" noValidate>
          <div className="field">
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className={`field-input ${errors.email ? "field-input--invalid" : ""}`}
              value={form.email}
              onChange={update("email")}
              placeholder="ada@example.com"
              autoComplete="email"
            />
            <FieldError>{errors.email}</FieldError>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <PasswordInput
              id="password"
              value={form.password}
              onChange={update("password")}
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
            />
            <FieldError>{errors.password}</FieldError>
          </div>

          <button type="submit" className="btn btn--block mt-2" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? "Opening…" : "Sign in"}
          </button>

          <div className="stitched mt-1 flex items-center gap-3 px-3 py-2.5">
            <span className="mono text-[0.6rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              tip
            </span>
            <p className="text-xs leading-relaxed text-[color:var(--ink-soft)]">
              Register once, then keep one workspace per project instead of one tab per thought.
            </p>
          </div>
        </form>
      </div>
    </AuthShell>
  );
};

export default Login;
