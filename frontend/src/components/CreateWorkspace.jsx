import React from 'react'
import api from "../api/axios";

import  { useState } from "react";
import { useNavigate } from "react-router-dom";




const CreateWorkspace = () => {
    const navigate = useNavigate()
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [data, setData] = useState([]);


        const handleCreateWorkspace = async () => {

        if (!title.trim()) {

            alert("Workspace title is required");
            return;

        }

        try {

            const response = await api.post(
                "workspace/",
                {
                    title,
                    description
                }
            );

            setData(prev => [...prev, response.data]);

            setTitle("");
            setDescription("");

        } catch (error) {

            console.log(error);

        }

    };



  return (
    <div>
              <div className="p-8">
            <div className="flex flex-col gap-3 mb-8">

                <input
                    required
                    type="text"
                    placeholder="Workspace Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="border p-3 rounded-lg"
                />

                <textarea
                    placeholder="Workspace Description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="border p-3 rounded-lg"
                    rows="4"
                />

                <button
                    onClick={async ()=>{
                       await handleCreateWorkspace();
                        navigate('/dashboard')
                        
                    }}
                    

                    className="bg-blue-500 text-white p-3 rounded-lg"
                >
                    Create Workspace
                </button>

            </div>
        </div>

    </div>
  )
}

export default CreateWorkspace
