import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { saveSession } from "../api/axios";
import AuthShell from "./AuthShell";
import PasswordInput from "./PasswordInput";
import { scorePassword, strengthLabels } from "../lib/password";

const SERVER_FIELD_MAP = {
  first_name: "firstName",
  last_name: "lastName",
  username: "username",
  email: "email",
  password: "password",
};

const extractServerErrors = (payload) => {
  const fieldErrors = {};
  const general = [];

  Object.entries(payload || {}).forEach(([key, value]) => {
    const message = Array.isArray(value) ? value.join(" ") : String(value);

    if (SERVER_FIELD_MAP[key]) {
      fieldErrors[SERVER_FIELD_MAP[key]] = message;
    } else {
      general.push(message);
    }
  });

  return { fieldErrors, general };
};

const validate = ({ firstName, lastName, email, username, password, confirmPassword }) => {
  const errors = {};

  if (!firstName.trim()) errors.firstName = "Tell us your first name.";
  if (!lastName.trim()) errors.lastName = "Tell us your last name.";

  if (!/^[A-Za-z0-9@+._-]{3,150}$/.test(username.trim())) {
    errors.username = "3+ characters using letters, numbers or @ . + - _";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
    errors.email = "That email address does not look right.";
  }

  if (password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (/^\d+$/.test(password)) {
    errors.password = "Numbers only is easy to guess — mix in letters.";
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = "The two passwords do not match.";
  }

  return errors;
};

const FieldError = ({ children }) =>
  children ? (
    <p className="field-error">
      <span aria-hidden="true">▲</span>
      {children}
    </p>
  ) : null;

const Register = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [generalErrors, setGeneralErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const strength = scorePassword(form.password);

  const handleRegister = async (event) => {
    event.preventDefault();
    setGeneralErrors([]);

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await api.post("account/register/", {
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      saveSession(response.data);
      navigate("/dashboard");
    } catch (error) {
      const data = error.response?.data;

      if (error.response?.status === 400 && data && typeof data === "object") {
        const { fieldErrors, general } = extractServerErrors(data);
        setErrors(fieldErrors);
        setGeneralErrors(general);
      } else if (!error.response) {
        setGeneralErrors([
          "Cannot reach the API on port 8000 — is the Django server running?",
        ]);
      } else {
        setGeneralErrors([`Registration failed (${error.response.status}). Please try again.`]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Create your account"
      title="Stack the ideas that"
      highlight="actually matter."
      copy="One handle, one address, and a workspace that keeps your notes, documents and AI threads together. No credit card, no noise."
    >
      <div className="stagger">
        <header>
          <p className="eyebrow">New here</p>
          <h2 className="mt-2 text-[1.7rem] leading-tight">Make your workspace</h2>
          <p className="mt-2 text-sm text-[color:var(--ink-soft)]">
            Already stacking?{" "}
            <Link to="/" className="link-underline">
              Sign in instead
            </Link>
          </p>
        </header>

        {generalErrors.length > 0 && (
          <div className="alert mt-5" role="alert">
            <span aria-hidden="true">▲</span>
            <div>
              {generalErrors.length === 1 ? (
                generalErrors[0]
              ) : (
                <ul>
                  {generalErrors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleRegister} className="mt-6 flex flex-col gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label className="field-label" htmlFor="firstName">
                First name
              </label>
              <input
                id="firstName"
                className={`field-input ${errors.firstName ? "field-input--invalid" : ""}`}
                value={form.firstName}
                onChange={update("firstName")}
                placeholder="Ada"
                autoComplete="given-name"
              />
              <FieldError>{errors.firstName}</FieldError>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="lastName">
                Last name
              </label>
              <input
                id="lastName"
                className={`field-input ${errors.lastName ? "field-input--invalid" : ""}`}
                value={form.lastName}
                onChange={update("lastName")}
                placeholder="Lovelace"
                autoComplete="family-name"
              />
              <FieldError>{errors.lastName}</FieldError>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              className={`field-input ${errors.username ? "field-input--invalid" : ""}`}
              value={form.username}
              onChange={update("username")}
              placeholder="ada.lovelace"
              autoComplete="username"
            />
            <FieldError>{errors.username}</FieldError>
          </div>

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

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <PasswordInput
                id="password"
                value={form.password}
                onChange={update("password")}
                autoComplete="new-password"
                invalid={Boolean(errors.password)}
              />
              <div className="password-meter" aria-hidden="true">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    data-level={strength}
                    className={`password-meter__seg ${strength >= level ? "is-on" : ""}`}
                  />
                ))}
              </div>
              <p className="field-hint">
                {form.password
                  ? `Strength: ${strengthLabels[strength]}`
                  : "8+ characters, mix letters, numbers, symbols."}
              </p>
              <FieldError>{errors.password}</FieldError>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="confirmPassword">
                Confirm password
              </label>
              <PasswordInput
                id="confirmPassword"
                value={form.confirmPassword}
                onChange={update("confirmPassword")}
                autoComplete="new-password"
                invalid={Boolean(errors.confirmPassword)}
              />
              <p className="field-hint">
                {form.confirmPassword && !errors.confirmPassword ? "✓ Matches" : "\u00A0"}
              </p>
              <FieldError>{errors.confirmPassword}</FieldError>
            </div>
          </div>

          <button type="submit" className="btn btn--accent btn--block mt-2" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? "Creating your account…" : "Create account"}
          </button>

          <p className="mono text-center text-[0.62rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
            your data stays in your own stack
          </p>
        </form>
      </div>
    </AuthShell>
  );
};

export default Register;
