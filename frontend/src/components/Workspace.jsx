import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { useParams, useNavigate } from "react-router-dom";

const Workspace = () => {

    const navigate = useNavigate();

    const [Notes, setNotes] = useState();
    const [Documents, setDocuments] = useState();
    const [workspace, setWorkspace] = useState(null);

    const { workspaceId } = useParams();


    // Get workspace details
    const OneWorkspace = async () => {

        try {

            const response = await api.get(
                `workspace/${workspaceId}/`
            );

            setWorkspace(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    // Get all notes
    const GetAllNotes = async () => {

        try {

            const response = await api.get(
                `/notes/?workspace=${workspaceId}`
            );

            setNotes(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    // Get all documents
    const GetAllDocuments = async () => {

        try {

            const response = await api.get(
                `/documents/workspace/${workspaceId}/`
            );

            console.log(response);

            setDocuments(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    // Delete note
    const DeleteNote = async (id) => {

        const confirmed = window.confirm(
            "Are you sure you want to delete this Note?"
        );

        if (!confirmed) return;

        try {

            await api.delete(`/notes/${id}/`);

            setNotes(prev =>
                prev.filter(note => note.id !== id)
            );

        } catch (error) {

            console.log(error);

        }

    };


    // Delete document
    const DeleteDocument = async (id) => {

        console.log(id);
        console.log("button clicked");

        const confirmed = window.confirm(
            "Are you sure you want to delete this document?"
        );

        if (!confirmed) return;

        try {

            await api.delete(
                `/documents/workspace/${workspaceId}/document/${id}/delete/`
            );

            console.log("deleted");

            setDocuments(prev =>
                prev.filter(document => document.id !== id)
            );

        } catch (error) {

            console.log(error);

        }

    };


    // Open document chat
    const OpenDocumentChat = (documentId) => {

        navigate(
            `/workspace/${workspaceId}/document/${documentId}/chat`
        );

    };


    useEffect(() => {

        OneWorkspace();
        GetAllNotes();
        GetAllDocuments();

    }, [workspaceId]);


    if (!workspace) {

        return (
            <div className="p-10">
                Loading...
            </div>
        );

    }


    return (

        <div className="min-h-screen bg-slate-100 p-8">

            {/* ================= WORKSPACE HEADER ================= */}

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">

                <h1 className="text-4xl font-bold text-slate-800">
                    {workspace.title}
                </h1>

                <p className="text-slate-500 mt-3 max-w-2xl">
                    {workspace.description}
                </p>


                {/* Workspace actions */}

                <div className="flex gap-4 mt-6">

                    <button
                        onClick={() =>
                            navigate(
                                `/workspace/${workspaceId}/create-note`
                            )
                        }
                        className="
                            bg-blue-600
                            hover:bg-blue-700
                            text-white
                            px-5
                            py-3
                            rounded-xl
                            transition
                        "
                    >
                        ✍️ Create Note
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                `/workspace/${workspaceId}/upload-document`
                            )
                        }
                        className="
                            bg-emerald-600
                            hover:bg-emerald-700
                            text-white
                            px-5
                            py-3
                            rounded-xl
                            transition
                        "
                    >
                        📄 Upload Document
                    </button>

                </div>

            </div>


            {/* ================= NOTES + DOCUMENTS ================= */}

            <div className="grid lg:grid-cols-2 gap-8 mt-8">


                {/* ================= NOTES ================= */}

                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">

                    <h2 className="text-2xl font-bold mb-6">
                        📝 Notes
                    </h2>


                    <div className="space-y-4">

                        {Notes?.map((note) => (

                            <div
                                key={note.id}
                                className="
                                    p-4
                                    rounded-2xl
                                    border
                                    border-slate-200
                                    hover:border-blue-400
                                    hover:shadow-md
                                    transition
                                    flex
                                    justify-between
                                    items-center
                                "
                            >

                                <div>

                                    <h3
                                        onClick={() =>
                                            navigate(
                                                `note-update/${note.id}`
                                            )
                                        }
                                        className="
                                            text-lg
                                            font-semibold
                                            cursor-pointer
                                            hover:text-blue-600
                                        "
                                    >
                                        {note.title}
                                    </h3>

                                </div>


                                <button
                                    onClick={() =>
                                        DeleteNote(note.id)
                                    }
                                    className="
                                        bg-red-500
                                        hover:bg-red-600
                                        text-white
                                        px-4
                                        py-2
                                        rounded-lg
                                    "
                                >
                                    Delete
                                </button>

                            </div>

                        ))}

                    </div>

                </div>


                {/* ================= DOCUMENTS ================= */}

                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">

                    <h2 className="text-2xl font-bold mb-6">
                        📚 Documents
                    </h2>


                    <div className="space-y-4">

                        {Documents?.map((document) => (

                            <div
                                key={document.id}
                                className="
                                    p-4
                                    rounded-2xl
                                    border
                                    border-slate-200
                                    hover:border-emerald-400
                                    hover:shadow-md
                                    transition
                                    flex
                                    justify-between
                                    items-center
                                    gap-4
                                "
                            >

                                {/* Document information */}

                                <div className="min-w-0">

                                    <a
                                        href={document.file}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="
                                            text-lg
                                            font-semibold
                                            text-slate-800
                                            hover:text-emerald-600
                                            transition
                                        "
                                    >
                                        📄 {document.title}
                                    </a>

                                    <p className="
                                        text-sm
                                        text-slate-500
                                        mt-1
                                        break-words
                                    ">
                                        {document.file}
                                    </p>

                                </div>


                                {/* Document actions */}

                                <div className="flex gap-2 shrink-0">

                                    {/* CHAT BUTTON */}

                                    <button
                                        onClick={() =>
                                            OpenDocumentChat(
                                                document.id
                                            )
                                        }
                                        className="
                                            bg-blue-600
                                            hover:bg-blue-700
                                            text-white
                                            px-4
                                            py-2
                                            rounded-lg
                                            transition
                                        "
                                    >
                                        💬 Chat
                                    </button>


                                    {/* DELETE BUTTON */}

                                    <button
                                        onClick={() =>
                                            DeleteDocument(
                                                document.id
                                            )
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

                </div>

            </div>

        </div>

    );

};

export default Workspace;