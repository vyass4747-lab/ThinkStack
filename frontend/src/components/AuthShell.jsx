import { Link } from "react-router-dom";

const NOTES = [
  {
    tag: "note",
    title: "Q3 research digest",
    body: "Paste a link, keep the thread — every source stays attached to the question.",
    style: { top: "6px", left: "2%", "--tilt": "-3deg", animationDelay: "0s" },
  },
  {
    tag: "doc",
    title: "contract-v4.pdf",
    body: "Ask the document directly. Answers cite the page they came from.",
    style: { top: "58px", left: "38%", "--tilt": "2.5deg", animationDelay: "1.1s" },
  },
  {
    tag: "ai",
    title: "What changed?",
    body: "Three clauses changed between v3 and v4. Here they are, side by side.",
    style: { top: "118px", left: "12%", "--tilt": "-1.5deg", animationDelay: "0.6s" },
  },
];

const TICKER = [
  "notes that stay",
  "documents that answer",
  "one workspace per idea",
  "no tab graveyard",
];

const AuthShell = ({ eyebrow, title, highlight, copy, children }) => {
  return (
    <div className="auth-shell">
      <section className="ink-panel auth-board rise">
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <Link to="/" className="brand-mark" aria-label="ThinkStack home">
              T
            </Link>
            <div>
              <p className="serif text-lg leading-none">ThinkStack</p>
              <p className="mono mt-1 text-[0.6rem] uppercase tracking-[0.22em] text-[#b6a996]">
                workspace for thinkers
              </p>
            </div>
          </div>

          <p className="eyebrow eyebrow-on-ink mt-8">{eyebrow}</p>
          <h1 className="auth-board__title">
            {title} <em>{highlight}</em>
          </h1>
          <p className="auth-board__copy">{copy}</p>

          <div className="floating-stack" aria-hidden="true">
            {NOTES.map((note) => (
              <article key={note.title} className="float-note" style={note.style}>
                <span className="mono text-[0.58rem] uppercase tracking-[0.2em] text-[#b8451f]">
                  {note.tag}
                </span>
                <h3 className="float-note__title">{note.title}</h3>
                <p className="float-note__body">{note.body}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="ticker relative z-10 -mx-8 mt-2">
          <div className="ticker__track">
            {[...TICKER, ...TICKER].map((item, index) => (
              <span className="ticker__item" key={`${item}-${index}`}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="auth-panel pop">{children}</section>
    </div>
  );
};

export default AuthShell;
