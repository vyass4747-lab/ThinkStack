import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

const Mainlayout = () => {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("thinkstack-sidebar") === "collapsed"
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(
      "thinkstack-sidebar",
      collapsed ? "collapsed" : "expanded"
    );
  }, [collapsed]);

  return (
    <div className={`app-shell ${collapsed ? "app-shell--collapsed" : ""}`}>
      <Navbar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapsed={() => setCollapsed((current) => !current)}
        onOpenMobile={() => setMobileOpen(true)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
};

export default Mainlayout;
