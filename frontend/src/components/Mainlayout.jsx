import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

const Mainlayout = () => {
  return (
    <div className="app-shell">
      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <p className="footer-note">ThinkStack · notes, documents, answers — in one stack</p>
    </div>
  );
};

export default Mainlayout;
