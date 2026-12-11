import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Workspace from "./components/Workspace.jsx";
import CreateWorkspace from "./components/CreateWorkspace.jsx";
import CreateNote from "./components/CreateNote.jsx";
import EditNote from "./components/EditNote.jsx";
import UploadDocument from "./components/UploadDocument.jsx";
import UserProfile from "./components/UserProfile.jsx";
import Mainlayout from "./components/Mainlayout.jsx";
import Chat from "./components/Chat.jsx";
import Discussion from "./components/Discussion.jsx";
import NotificationCenter from "./components/NotificationCenter.jsx";

const hasToken = () => {
  const token = localStorage.getItem("access");
  return Boolean(token) && token !== "undefined" && token !== "null";
};

const RequireAuth = ({ children }) => {
  if (!hasToken()) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          element={
            <RequireAuth>
              <Mainlayout />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/Userprofile" element={<UserProfile />} />
          <Route path="/notifications" element={<NotificationCenter />} />
          <Route path="/workspace/:workspaceId" element={<Workspace />} />
          <Route path="/Create-Workspace" element={<CreateWorkspace />} />
          <Route path="/workspace/:workspaceId/upload-document" element={<UploadDocument />} />
          <Route path="/workspace/:workspaceId/create-note" element={<CreateNote />} />
          <Route path="/Workspace/:workspaceId/note-update/:NoteId" element={<EditNote />} />
          <Route path="/workspace/:workspaceId/note-update/:NoteId" element={<EditNote />} />
          <Route
            path="/workspace/:workspaceId/document/:documentId/chat"
            element={<Chat />}
          />
          <Route path="/workspace/:workspaceId/chat" element={<Chat />} />
          <Route
            path="/workspace/:workspaceId/discussion"
            element={<Discussion />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
