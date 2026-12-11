import { useId } from "react";

const ICON_PATHS = {
  overview: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9 21v-7h6v7" /></>,
  workspace: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18" /><path d="M8 4v5" /></>,
  document: <><path d="M6 2h8l4 4v16H6Z" /><path d="M14 2v5h5" /><path d="M9 13h6M9 17h6" /></>,
  note: <><path d="M5 3h14v18H5Z" /><path d="M8 7h8M8 11h8M8 15h5" /></>,
  spark: <><path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4Z" /><path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" /></>,
  team: <><circle cx="9" cy="8" r="3" /><path d="M3 20c.4-4 2.4-6 6-6s5.6 2 6 6" /><circle cx="17" cy="9" r="2.5" /><path d="M15.5 14.5c3.2.2 4.8 2 5.2 5" /></>,
  discussion: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3v-6a4 4 0 0 1-1-2.7V7a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4Z" /><path d="M7 8h10M7 12h7" /></>,
  notification: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.07a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3v-4h.07A1.7 1.7 0 0 0 4.63 8.94a1.7 1.7 0 0 0-.34-1.88L4.23 7 7.06 4.17l.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 10.03 3H10V3h4v.07a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06L19.8 7l-.06.06a1.7 1.7 0 0 0-.34 1.88A1.7 1.7 0 0 0 20.96 10H21v4h-.07A1.7 1.7 0 0 0 19.4 15Z" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.5-4.2 3.2-6.5 8-6.5s7.5 2.3 8 6.5" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" /></>,
  moon: <path d="M21 14.8A9 9 0 1 1 9.2 3 7 7 0 0 0 21 14.8Z" />,
  logout: <><path d="M10 4H5v16h5" /><path d="m14 8 4 4-4 4M18 12H9" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
};

export const Icon = ({ name, size = 18, className = "", ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    {ICON_PATHS[name] || ICON_PATHS.overview}
  </svg>
);

export const Avatar = ({ name = "", src, size = "md", className = "" }) => {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

  return (
    <span className={`ui-avatar ui-avatar--${size} ${className}`} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initials}
    </span>
  );
};

export const Badge = ({ children, tone = "neutral", className = "" }) => (
  <span className={`ui-badge ui-badge--${tone} ${className}`}>{children}</span>
);

export const Button = ({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) => (
  <button
    className={`ui-button ui-button--${variant} ui-button--${size} ${className}`}
    {...props}
  >
    {children}
  </button>
);

export const Skeleton = ({ className = "" }) => (
  <span className={`ui-skeleton ${className}`} aria-hidden="true" />
);

export const EmptyState = ({ icon = "document", title, description, action }) => {
  const titleId = useId();
  return (
    <div className="ui-empty" role="status" aria-labelledby={titleId}>
      <span className="ui-empty__icon"><Icon name={icon} size={22} /></span>
      <p id={titleId} className="ui-empty__title">{title}</p>
      {description ? <p className="ui-empty__description">{description}</p> : null}
      {action}
    </div>
  );
};
