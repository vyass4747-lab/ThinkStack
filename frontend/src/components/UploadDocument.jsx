import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const UploadDocument = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [title , setTitle] = useState("");
  const token = localStorage.getItem("access");


  const uploadDocument = async () => {
        if (!file) {
          alert("Please select a file first");
          return;
        }

        const formData = new FormData();

        formData.append("workspace", workspaceId);
        formData.append("file", file);
        formData.append("title",title)

        try {
          

          await api.post(
            "/documents/",
            formData,
          );

          alert("Document uploaded successfully!");

          navigate(`/workspace/${workspaceId}`);

        } 
        catch (error) {
          console.error(error);
          console.log(error.response.data)
          alert("Failed to upload document");
        }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-6">

      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl p-8">

        <div className="text-center mb-8">

          <h1 className="text-4xl font-bold text-gray-800">
            📄 Upload Document
          </h1>

          <p className="text-gray-500 mt-2">
            Upload PDF, DOCX or TXT files to your workspace
          </p>

        </div>
        <label
          className="
            block
            border-2
            border-dashed
            border-blue-300
            rounded-3xl
            p-12
            text-center
            cursor-pointer
            hover:border-blue-500
            hover:bg-blue-50
            transition-all
          "
        >
          <div className="text-6xl mb-4">
            ☁️
          </div>

          <h2 className="text-xl font-semibold text-gray-700">
            Click to Select File
          </h2>

          <p className="text-gray-500 mt-2">
            Supported formats: PDF, DOCX, TXT
          </p>

          <input
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0])}
          />
        </label>
        <div className="mt-6">
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Document Title
  </label>

  <input
    type="text"
    value={title}
    onChange={(e) => setTitle(e.target.value)}
    placeholder="Enter document title"
    className="
      w-full
      border
      border-gray-300
      rounded-xl
      px-4
      py-3
      focus:outline-none
      focus:ring-2
      focus:ring-blue-500
    "
  />
</div>
        {file && (
          <div className="mt-6 bg-green-50 border border-green-200 rounded-2xl p-4">

            <h3 className="font-semibold text-green-700">
              Selected File
            </h3>

            <p className="mt-2 text-gray-700">
              📄 {file.name}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              {(file.size / 1024).toFixed(2)} KB
            </p>

          </div>
        )}
        <div className="flex gap-4 mt-8">

          <button
            onClick={() => navigate(-1)}
            className="
              flex-1
              py-3
              rounded-xl
              bg-gray-200
              hover:bg-gray-300
              font-medium
            "
          >
            Cancel
          </button>

          <button
            onClick={uploadDocument}
            className="
              flex-1
              py-3
              rounded-xl
              bg-blue-600
              hover:bg-blue-700
              text-white
              font-medium
              disabled:opacity-50
            "
          >
            upload
          </button>

        </div>

      </div>

    </div>
  );
};

export default UploadDocument;