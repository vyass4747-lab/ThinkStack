import { useState } from 'react'
import './App.css'
import './components/Login.jsx'
import Login from './components/Login.jsx'
import {BrowserRouter, Routes, Route} from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Register from './components/Register.jsx'
import Dashboard from './components/Dashboard.jsx'
import Workspace from './components/Workspace.jsx'
import CreateWorkspace from './components/CreateWorkspace.jsx'
import CreateNote from './components/CreateNote.jsx'
import EditNote from './components/EditNote.jsx'
import UploadDocument from './components/UploadDocument.jsx'
import UserProfile from './components/UserProfile.jsx'
import Mainlayout from './components/Mainlayout.jsx'
import Chat from './components/Chat.jsx'
function App() {
  const [count, setCount] = useState(0)

  return (
    <>



    <BrowserRouter>

    <Routes>

      <Route path='/' element={<Login/>} />

      <Route path='/register' element={<Register/>}/>


      <Route path='dashboard/Userprofile' element={<UserProfile/>} />




      <Route element={<Mainlayout/>}>

     
      <Route path='/dashboard' element={<Dashboard/>} />
      <Route path='/workspace/:workspaceId' element={< Workspace/>} />
      <Route path='/Create-Workspace' element={<CreateWorkspace/>} />
      <Route path='/deleteworkspace' element={< Workspace/>} />
      <Route path='/workspace/:workspaceId/upload-document' element={<UploadDocument/>} />
      <Route path='/workspace/:workspaceId/create-note' element= {<CreateNote/>} />
      <Route path='Workspace/:workspaceId/note-update/:NoteId' element= {<EditNote/>} />
      <Route path="/workspace/:workspaceId/document/:documentId/chat" element={<Chat />}/>
       </Route>


    </Routes>
    </BrowserRouter>
    </>
  )
}

export default App
