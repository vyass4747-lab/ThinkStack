import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { clearSession } from "../api/axios";

const Navbar = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const getUser = async () => {
      try {
        const response = await api.get("account/profile/");
        setUser(response.data.data);
      } catch (error) {
        if (error.response?.status === 401) {
          navigate("/");
        }
      }
    };

    getUser();
  }, [navigate]);

  const logout = () => {
    clearSession();
    navigate("/");
  };

  const initials = [user?.first_name?.[0], user?.last_name?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || user?.username?.[0]?.toUpperCase() || "?";

  return (
    <nav className="topbar">
      <Link to="/dashboard" className="flex items-center gap-3 no-underline">
        <span className="brand-mark">T</span>
        <span className="leading-tight">
          <span className="serif block text-[1.05rem] font-semibold">ThinkStack</span>
          <span className="mono block text-[0.56rem] uppercase tracking-[0.2em] text-[color:var(--muted)]">
            workspace for thinkers
          </span>
        </span>
      </Link>

      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <Link to="/dashboard" className="nav-link">
          Dashboard
        </Link>
        <Link to="/Create-Workspace" className="nav-link">
          New workspace
        </Link>

        <button onClick={() => navigate("/dashboard/Userprofile")} className="user-chip">
          <span className="avatar">{initials}</span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[0.82rem] font-semibold">
              {user?.username || "loading…"}
            </span>
            <span className="mono block text-[0.56rem] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              profile
            </span>
          </span>
        </button>

        <button onClick={logout} className="btn btn--ghost btn--sm">
          Sign out
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
