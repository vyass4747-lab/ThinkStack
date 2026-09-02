import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

const Mainlayout = () => {
  return (
    <div className="min-h-screen bg-slate-100">

      <Navbar />

      <div className="pt-20 px-6">
        <Outlet />
      </div>

    </div>
  );
};

export default Mainlayout;