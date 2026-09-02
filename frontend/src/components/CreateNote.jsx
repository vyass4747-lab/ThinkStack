import React from 'react'
import api from "../api/axios";

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';



const CreateNote = () => {
    const {workspaceId} = useParams();


    const navigate = useNavigate();
    const [data , setData] = useState([]);

    const [title, setTitle] = useState("");
    const [content , setContent] = useState("")
    
    const handleCreateNote = async ()=>{
        try{

            const response = await api.post("/notes/",
                {
                    workspace : workspaceId,
                    title,
                    content
                }
               
            );
            console.log(response)
            setData(prev => [...prev , response.data]);
            setTitle("");
            setContent("");


        }
        catch(error){
            console.log(error)

        }

    }



  return (
    <div>
            <div className="p-8">
            <div className="flex flex-col gap-3 mb-8">

                <input
                    required
                    type="text"
                    placeholder="Note Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="border p-3 rounded-lg"
                />

                <textarea
                    placeholder="Note content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="border p-3 rounded-lg"
                    rows="4"
                />

                <button
                    onClick={async ()=>{
                       await handleCreateNote();
                        navigate(`/workspace/${workspaceId}`)
                        
                    }}
                    

                    className="bg-blue-500 text-white p-3 rounded-lg"
                >
                    Create Note
                </button>

            </div>
        </div>

    </div>
  )
}

export default CreateNote
