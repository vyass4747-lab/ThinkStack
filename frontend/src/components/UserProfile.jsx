import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { clearSession } from "../api/axios";

const InfoTile = ({ label, value, accent }) => (
  <div className="paper-card paper-card--lift p-5">
    <p className="field-label">{label}</p>
    <p className="serif mt-2 break-words text-[1.05rem]" style={accent ? { color: accent } : undefined}>
      {value}
    </p>
  </div>
);

const UserProfile = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [workspaceCount, setWorkspaceCount] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const getProfile = async () => {
      try {
        const [profile, workspaces] = await Promise.all([
          api.get("account/profile/"),
          api.get("workspace/"),
        ]);

        setUser(profile.data.data);
        setWorkspaceCount(Array.isArray(workspaces.data) ? workspaces.data.length : 0);
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          clearSession();
          navigate("/");
          return;
        }
        setError("Could not load your profile right now.");
      }
    };

    getProfile();
  }, [navigate]);

  if (error) {
    return (
      <div className="page">
        <div className="alert" role="alert">
          <span aria-hidden="true">▲</span>
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page">
        <div className="paper-card p-10">
          <p className="mono text-[0.66rem] uppercase tracking-[0.2em] text-[color:var(--muted)]">
            loading profile…
          </p>
        </div>
      </div>
    );
  }

  const initials =
    [user.first_name?.[0], user.last_name?.[0]].filter(Boolean).join("").toUpperCase() ||
    user.username?.[0]?.toUpperCase();

  const joined = new Date(user.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const updated = new Date(user.updated_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="page">
      <section className="ink-panel rise p-6 sm:p-9">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div
            className="grid h-24 w-24 flex-none place-items-center rounded-full border-2 border-[#f7f1e6] bg-[color:var(--gold)] text-3xl font-bold text-[#1b1714]"
            aria-hidden="true"
          >
            {initials}
          </div>

          <div className="min-w-0">
            <p className="eyebrow eyebrow-on-ink">Your card</p>
            <h1 className="mt-1.5 text-[2rem] leading-tight text-[#fdf7ec]">
              {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.username}
            </h1>
            <p className="mono mt-1 text-[0.68rem] uppercase tracking-[0.18em] text-[#b6a996]">
              @{user.username} · joined {joined}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {user.is_verified ? (
                <span className="chip border-[#126e59] text-[#c8e8de]">verified</span>
              ) : (
                <span className="chip border-[#e0a324] text-[#f4d79a]">email not verified</span>
              )}
              <span className="chip border-[rgba(247,241,230,0.28)] text-[#d8cdbd]">
                {workspaceCount === null ? "counting desks" : `${workspaceCount} workspaces`}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="section-head">
        <div>
          <p className="eyebrow">Account</p>
          <h2 className="mt-1">The details on file</h2>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => navigate("/dashboard")}>
          ← Back to dashboard
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
        <InfoTile label="Username" value={user.username} />
        <InfoTile label="Email" value={user.email} accent="var(--clay)" />
        <InfoTile label="Full name" value={[user.first_name, user.last_name].filter(Boolean).join(" ") || "—"} />
        <InfoTile label="Account created" value={joined} />
        <InfoTile label="Last updated" value={updated} />
        <InfoTile label="Workspaces" value={workspaceCount === null ? "—" : workspaceCount} accent="var(--jade)" />
      </div>

      <div className="stitched mt-8 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <p className="text-xs leading-relaxed text-[color:var(--ink-soft)]">
          Profiles are read-only for now — email and name changes land in a later version.
        </p>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => {
            clearSession();
            navigate("/");
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
};

export default UserProfile;
