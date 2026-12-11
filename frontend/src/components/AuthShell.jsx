import { Link } from "react-router-dom";
import { Icon } from "./ui";

const FEATURES = [
  { icon: "workspace", label: "Organize project workspaces" },
  { icon: "document", label: "Search technical documents" },
  { icon: "note", label: "Write shared team notes" },
  { icon: "spark", label: "Retrieve knowledge with AI" },
];

const AuthShell = ({ eyebrow, title, highlight, copy, children }) => {
  return (
    <div className="auth-shell">
      <section className="auth-board">
        <div>
          <Link to="/" className="auth-brand" aria-label="ThinkStack home">
            <span>T</span>
            <strong>ThinkStack</strong>
          </Link>
          <p className="auth-board__eyebrow">{eyebrow}</p>
          <h1 className="auth-board__title">
            {title} <em>{highlight}</em>
          </h1>
          <p className="auth-board__copy">{copy}</p>
        </div>

        <div className="auth-board__features">
          {FEATURES.map((feature) => (
            <div key={feature.label}>
              <Icon name={feature.icon} size={17} />
              <span>{feature.label}</span>
            </div>
          ))}
        </div>

        <p className="auth-board__foot">Developer collaboration workspace</p>
      </section>

      <section className="auth-panel">{children}</section>
    </div>
  );
};

export default AuthShell;
