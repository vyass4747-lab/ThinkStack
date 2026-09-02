import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";

const NoteEdit = () => {

  const {NoteId} = useParams()
  const {workspaceId} = useParams()

  const navigate = useNavigate()

  const [title , setTitle] = useState();
  const [content , setContent] = useState();



  const fetchNote = async ()=>{

    console.log("button clicked!!!")
    const response = await api.get(`notes/${NoteId}/`)
    console.log(response)
    setTitle(response.data.title)
    setContent(response.data.content)
  }

  useEffect( ()=>
    {
      fetchNote();
    },[]);



  const UpdateNote = async ()=>{

    await api.patch(`/notes/${NoteId}/` ,{
      title , 
      content,
    }
    );
    alert("note updated successfullyy")
    navigate(`/workspace/${workspaceId}`)


  }

  

  return (

<div className="min-h-screen bg-gradient-to-br from-violet-100 via-pink-50 to-blue-100 py-10 px-4">

  <div className="max-w-4xl mx-auto">

    {/* Top Bar */}
    <div className="bg-white/70 backdrop-blur-lg rounded-3xl shadow-lg border border-white/50 px-6 py-4 flex items-center justify-between mb-6">

      <div>
        <h2 className="font-semibold text-gray-800">
          ✨ My Notes
        </h2>
        <p className="text-sm text-gray-500">
          Last edited just now
        </p>
      </div>

      <button
        onClick={UpdateNote}
        className="
          px-5 py-2
          bg-gradient-to-r
          from-violet-500
          to-pink-500
          text-white
          rounded-xl
          shadow-md
          hover:scale-105
          transition-all
        "
      >
        Save ✨
      </button>

    </div>

    {/* Note Card */}
    <div
      className="
        bg-white/80
        backdrop-blur-lg
        rounded-[32px]
        shadow-2xl
        border
        border-white/50
        p-8
      "
    >

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="🌸 Untitled Note"
        className="
          w-full
          bg-transparent
          text-4xl
          font-bold
          outline-none
          placeholder:text-gray-400
          mb-6
        "
      />

      <div className="h-px bg-gradient-to-r from-pink-300 via-violet-300 to-blue-300 mb-6" />

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Start writing your thoughts here... 💭"
        className="
          w-full
          min-h-[70vh]
          resize-none
          bg-transparent
          outline-none
          text-gray-700
          text-lg
          leading-8
          placeholder:text-gray-400
        "
      />

    </div>

  </div>

</div>
  )

};

export default NoteEdit;


