import React from 'react'
import api from '../api/axios';
import { useState , useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {

     const navigate = useNavigate()
    
        const [User , setUser] = useState([]);

        const getUser = async ()=>{
            const response = await api.get('/account/profile/')
            setUser(response.data.data)
    
            }


            
                useEffect(() => {
            
                    getUser();
            
                }, []);





  return (

<nav
  className="
    sticky
    top-0
    z-50
    mx-3 md:mx-6
    mt-4
    bg-white/80
    backdrop-blur-lg
    border
    border-slate-200
    rounded-3xl
    shadow-sm
  "
>
  <div
    className="
      flex
      flex-col
      md:flex-row
      md:justify-between
      md:items-center
      gap-4
      px-4
      md:px-8
      py-4
    "
  >

    {/* Logo */}

    <div className="flex items-center gap-3">

      <div
        className="
          w-12
          h-12
          rounded-2xl
          bg-gradient-to-r
          from-blue-600
          to-purple-600
          flex
          items-center
          justify-center
          text-white
          text-xl
          font-bold
          shadow-md
          shrink-0
        "
      >
        T
      </div>

      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-800">
          ThinkStack
        </h1>

        <p className="text-xs md:text-sm text-slate-500">
          AI Workspace Platform
        </p>
      </div>

    </div>

    {/* Right Side */}

    <div
      className="
        flex
        flex-col
        sm:flex-row
        items-stretch
        sm:items-center
        gap-3
      "
    >

      <button
        onClick={() => navigate("/Create-Workspace")}
        className="
          bg-gradient-to-r
          from-blue-600
          to-purple-600
          hover:opacity-90
          text-white
          px-5
          py-3
          rounded-2xl
          font-medium
          shadow-md
          transition
          w-full
          sm:w-auto
        "
      >
        + Workspace
      </button>

      <div
        onClick={() => navigate("dashboard/Userprofile")}
        className="
          flex
          items-center
          gap-3
          bg-slate-50
          px-3
          py-2
          rounded-2xl
          border
          border-slate-200
          cursor-pointer
          hover:bg-slate-100
          transition
        "
      >

        <div
          className="
            w-11
            h-11
            rounded-full
            bg-gradient-to-r
            from-blue-500
            to-purple-600
            flex
            items-center
            justify-center
            text-white
            font-bold
            shrink-0
          "
        >
          {User?.username?.[0]?.toUpperCase()}
        </div>

        <div className="min-w-0">

          <p
            className="
              font-semibold
              text-slate-800
              truncate
              max-w-[120px]
            "
          >
            {User?.username}
          </p>

          <p className="text-xs text-slate-500">
            Personal Workspace
          </p>

        </div>

      </div>

    </div>

  </div>
</nav>

  )
}

export default Navbar
