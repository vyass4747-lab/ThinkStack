import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";

const Dashboard = () => {
   const { deleteId } = useParams();

    const {workspaceId}  = useParams();

    const navigate = useNavigate()

    const [data, setData] = useState([]);




    const getallworkspace = async () => {

        try {

            const response = await api.get("workspace/");
            setData(response.data);

        } catch (error) {

            console.log(error);

        }

    };





    useEffect(() => {

        getallworkspace();

    }, []);



    const DeleteWorkspace = async (id) => {

    try {

        await api.delete(
            `workspace/${id}/`
        );


        setData(
            data.filter(
                workspace => workspace.id !== id
            )
        );

    } catch (error) {

        console.log(error);

    }

    };




    return (


<div className="min-h-screen bg-slate-100 p-8">

  {/* Workspace Grid */}
  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

    {data.map((workspace) => (

      <div
        key={workspace.id}
        className="
          bg-white
          rounded-2xl
          p-6
          shadow-sm
          border
          border-slate-200
          hover:shadow-lg
          hover:-translate-y-1
          transition
        "
      >

        <div
          onClick={() =>
            navigate(`/workspace/${workspace.id}`)
          }
          className="cursor-pointer"
        >

          <h2 className="text-xl font-bold text-slate-800">
            {workspace.title}
          </h2>

          <p className="text-slate-500 mt-2">
            Open workspace →
          </p>

        </div>

        <div className="mt-6 flex justify-end">

          <button
            onClick={() =>
              DeleteWorkspace(workspace.id)
            }
            className="
              bg-red-500
              hover:bg-red-600
              text-white
              px-4
              py-2
              rounded-lg
              transition
            "
          >
            Delete
          </button>

        </div>

      </div>

    ))}

  </div>

   {/* if there will be no workspace */}
  {data.length === 0 && (

    <div
      className="
        mt-20
        bg-white
        rounded-3xl
        p-10
        text-center
        shadow-sm
      "
    >

      <h2 className="text-2xl font-semibold">
        No Workspaces Yet 🚀
      </h2>

      <p className="text-slate-500 mt-2">
        Create your first workspace to get started.
      </p>

      <button
        onClick={() =>
          navigate("/Create-Workspace")
        }
        className="
          mt-5
          bg-blue-600
          text-white
          px-6
          py-3
          rounded-xl
        "
      >
        Create Workspace
      </button>



    </div>

  )}

</div>

    );
};

export default Dashboard;
