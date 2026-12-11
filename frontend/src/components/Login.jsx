import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { saveSession } from "../api/axios";
import AuthShell from "./AuthShell";
import PasswordInput from "./PasswordInput";
import { Button, Icon } from "./ui";

const FieldError = ({ children }) =>
  children ? (
    <p className="auth-field__error">{children}</p>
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
      <div className="auth-form">
        <header>
          <p className="page-eyebrow">Sign in</p>
          <h2>Open your stack</h2>
          <p>
            First time here?{" "}
            <Link to="/register" className="auth-link">
              Create an account
            </Link>
          </p>
        </header>

        {generalError && (
          <div className="page-alert" role="alert">{generalError}</div>
        )}

        <form onSubmit={handleLogin} className="auth-form__fields" noValidate>
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className={errors.email ? "is-invalid" : ""}
              value={form.email}
              onChange={update("email")}
              placeholder="ada@example.com"
              autoComplete="email"
            />
            <FieldError>{errors.email}</FieldError>
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              value={form.password}
              onChange={update("password")}
              autoComplete="current-password"
              invalid={Boolean(errors.password)}
            />
            <FieldError>{errors.password}</FieldError>
          </div>

          <Button type="submit" disabled={submitting} className="auth-submit">
            <Icon name="logout" size={16} />
            {submitting ? "Opening…" : "Sign in"}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
};

export default Login;
