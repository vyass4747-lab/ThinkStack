import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const Chat = () => {

    const navigate = useNavigate();

    const { workspaceId, documentId } = useParams();

    const [document, setDocument] = useState(null);

    const [messages, setMessages] = useState([
        {
            id: 1,
            role: "assistant",
            content:
                "Hi! 👋 I’m ready to answer questions about this document. Ask me anything about its content."
        }
    ]);

    const [question, setQuestion] = useState("");
    const [loading, setLoading] = useState(false);

    const messagesEndRef = useRef(null);


    // =========================
    // GET DOCUMENT DETAILS
    // =========================

    const GetDocument = async () => {

        try {

            const response = await api.get(
                `/documents/workspace/${workspaceId}/document/${documentId}/`
            );

            setDocument(response.data);

        } catch (error) {

            console.log("Document fetch error:", error);

        }

    };


    // =========================
    // AUTO SCROLL
    // =========================

    useEffect(() => {

        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });

    }, [messages, loading]);


    // =========================
    // LOAD DOCUMENT
    // =========================

    useEffect(() => {

        GetDocument();

    }, [workspaceId, documentId]);


    // =========================
    // SEND QUESTION
    // =========================

    const SendQuestion = async () => {

        const trimmedQuestion = question.trim();

        if (!trimmedQuestion || loading) {
            return;
        }


        // Add user message immediately

        const userMessage = {
            id: Date.now(),
            role: "user",
            content: trimmedQuestion
        };

        setMessages(prev => [
            ...prev,
            userMessage
        ]);

        setQuestion("");
        setLoading(true);


        try {

const response = await api.post(
    `/AI/workspace/${workspaceId}/chat/`,
    {
        question: trimmedQuestion,
        document_id: Number(documentId)
    }
);


            const assistantMessage = {
                id: Date.now() + 1,
                role: "assistant",
                content:
                    response.data.answer
            };


            setMessages(prev => [
                ...prev,
                assistantMessage
            ]);


        } catch (error) {

            console.log("Chat error:", error);


            const errorMessage = {
                id: Date.now() + 1,
                role: "assistant",
                content:
                    "Sorry, I couldn't process that question. Please try again."
            };


            setMessages(prev => [
                ...prev,
                errorMessage
            ]);

        } finally {

            setLoading(false);

        }

    };


    // =========================
    // ENTER TO SEND
    // =========================

    const HandleKeyDown = (event) => {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            SendQuestion();

        }

    };


    return (

        <div className="min-h-screen bg-slate-100 flex flex-col">

            {/* ================= HEADER ================= */}

            <div className="
                bg-white
                border-b
                border-slate-200
                px-6
                py-4
                flex
                items-center
                justify-between
                shadow-sm
            ">

                <div className="flex items-center gap-4">

                    {/* Back button */}

                    <button
                        onClick={() =>
                            navigate(
                                `/workspace/${workspaceId}`
                            )
                        }
                        className="
                            w-10
                            h-10
                            rounded-xl
                            border
                            border-slate-200
                            hover:bg-slate-100
                            flex
                            items-center
                            justify-center
                            text-lg
                            transition
                        "
                    >
                        ←
                    </button>


                    {/* Document icon */}

                    <div className="
                        w-11
                        h-11
                        rounded-xl
                        bg-blue-100
                        flex
                        items-center
                        justify-center
                        text-xl
                    ">
                        📄
                    </div>


                    {/* Document name */}

                    <div>

                        <h1 className="
                            font-bold
                            text-slate-800
                            text-lg
                        ">
                            {document?.title || "Document Chat"}
                        </h1>

                        <p className="
                            text-sm
                            text-slate-500
                        ">
                            Ask questions about this document
                        </p>

                    </div>

                </div>


                {/* AI status */}

                <div className="
                    hidden
                    sm:flex
                    items-center
                    gap-2
                    text-sm
                    text-slate-500
                ">

                    <span className="
                        w-2
                        h-2
                        bg-emerald-500
                        rounded-full
                    "></span>

                    AI Ready

                </div>

            </div>


            {/* ================= CHAT AREA ================= */}

            <div className="
                flex-1
                w-full
                max-w-5xl
                mx-auto
                px-4
                sm:px-6
                py-6
                flex
                flex-col
            ">

                {/* Messages */}

                <div className="
                    flex-1
                    space-y-6
                    overflow-y-auto
                    pb-6
                ">

                    {messages.map((message) => (

                        <div
                            key={message.id}
                            className={`
                                flex
                                ${
                                    message.role === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                }
                            `}
                        >

                            <div className={`
                                flex
                                gap-3
                                max-w-[85%]
                                sm:max-w-[75%]
                                ${
                                    message.role === "user"
                                        ? "flex-row-reverse"
                                        : "flex-row"
                                }
                            `}>

                                {/* Avatar */}

                                <div className={`
                                    shrink-0
                                    w-9
                                    h-9
                                    rounded-full
                                    flex
                                    items-center
                                    justify-center
                                    text-sm
                                    ${
                                        message.role === "user"
                                            ? "bg-slate-800 text-white"
                                            : "bg-blue-600 text-white"
                                    }
                                `}>

                                    {message.role === "user"
                                        ? "You"
                                        : "AI"
                                    }

                                </div>


                                {/* Message */}

                                <div className={`
                                    px-4
                                    py-3
                                    rounded-2xl
                                    whitespace-pre-wrap
                                    leading-relaxed
                                    text-sm
                                    ${
                                        message.role === "user"
                                            ? `
                                                bg-slate-800
                                                text-white
                                                rounded-tr-md
                                            `
                                            : `
                                                bg-white
                                                text-slate-700
                                                border
                                                border-slate-200
                                                shadow-sm
                                                rounded-tl-md
                                            `
                                    }
                                `}>

                                    {message.content}

                                </div>

                            </div>

                        </div>

                    ))}


                    {/* ================= THINKING ================= */}

                    {loading && (

                        <div className="flex justify-start">

                            <div className="
                                flex
                                gap-3
                                items-center
                            ">

                                <div className="
                                    w-9
                                    h-9
                                    rounded-full
                                    bg-blue-600
                                    text-white
                                    flex
                                    items-center
                                    justify-center
                                    text-sm
                                ">
                                    AI
                                </div>


                                <div className="
                                    bg-white
                                    border
                                    border-slate-200
                                    shadow-sm
                                    px-5
                                    py-4
                                    rounded-2xl
                                    rounded-tl-md
                                    flex
                                    gap-1
                                    items-center
                                ">

                                    <span className="
                                        w-2
                                        h-2
                                        bg-slate-400
                                        rounded-full
                                        animate-bounce
                                    "></span>

                                    <span className="
                                        w-2
                                        h-2
                                        bg-slate-400
                                        rounded-full
                                        animate-bounce
                                        [animation-delay:150ms]
                                    "></span>

                                    <span className="
                                        w-2
                                        h-2
                                        bg-slate-400
                                        rounded-full
                                        animate-bounce
                                        [animation-delay:300ms]
                                    "></span>

                                </div>

                            </div>

                        </div>

                    )}


                    <div ref={messagesEndRef} />

                </div>


                {/* ================= INPUT ================= */}

                <div className="
                    bg-white
                    border
                    border-slate-200
                    rounded-2xl
                    shadow-lg
                    p-3
                ">

                    <div className="flex items-end gap-3">

                        <textarea
                            value={question}
                            onChange={(event) =>
                                setQuestion(event.target.value)
                            }
                            onKeyDown={HandleKeyDown}
                            disabled={loading}
                            rows={1}
                            placeholder="Ask anything about this document..."
                            className="
                                flex-1
                                resize-none
                                outline-none
                                px-3
                                py-3
                                text-slate-700
                                placeholder:text-slate-400
                                disabled:bg-slate-50
                            "
                        />


                        <button
                            onClick={SendQuestion}
                            disabled={
                                loading ||
                                !question.trim()
                            }
                            className="
                                w-11
                                h-11
                                rounded-xl
                                bg-blue-600
                                hover:bg-blue-700
                                disabled:bg-slate-300
                                disabled:cursor-not-allowed
                                text-white
                                flex
                                items-center
                                justify-center
                                transition
                                shrink-0
                            "
                        >
                            ➤
                        </button>

                    </div>


                    <p className="
                        text-xs
                        text-slate-400
                        px-3
                        pt-2
                    ">
                        Press Enter to send · Shift + Enter for a new line
                    </p>

                </div>

            </div>

        </div>

    );

};

export default Chat;