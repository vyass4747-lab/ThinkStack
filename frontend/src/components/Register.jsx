import React from 'react'
import api from '../api/axios'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'


const Register = () => {

  const navigate = useNavigate()

  const [firstName , setFirstName] = useState("")
  const [lastName , setLastName] = useState("")
  const [email , setEmail] = useState("")
  const [username , setUsername] = useState("")
  const [password , setPassword] = useState("")


  const handleRegister = async (e)=>{

    e.preventDefault();
    
    const response = await api.post('account/register/',
      {
        email,
        firstName,
        lastName,
        username,
        password
      }
    );
    
        localStorage.setItem(
            "access",
            response.data.access
        )
        localStorage.setItem(
            "refresh",
            response.data.refresh
        );

    navigate('/')

  }
  return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">

            <div className="bg-white p-8 rounded-xl shadow-md w-[400px]">

                <h1 className="text-3xl font-bold text-center mb-6">
                    ThinkStack Register
                </h1>

                <form
                    onSubmit={handleRegister}
                    className="flex flex-col gap-4"
                >



                    <input
                        type="text"
                        placeholder="Enter firstname"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="border p-3 rounded-lg outline-none"
                    />

                    <input
                        type="text"
                        placeholder="Enter lastname"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="border p-3 rounded-lg outline-none"
                    />

                    <input
                        type="email"
                        placeholder="Enter Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="border p-3 rounded-lg outline-none"
                    />
                    <input
                        type="text"
                        placeholder="Enter Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="border p-3 rounded-lg outline-none"
                    />

                    <input
                        type="password"
                        placeholder="Enter Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="border p-3 rounded-lg outline-none"
                    />

                    <button
                        type="submit"
                        className="bg-black text-white p-3 rounded-lg"
                    >
                        register
                    </button>
                    <p
                    className="text-sm ml-15 text-gray-500"
                    
                    >
                        already have an account ?
                        <a
                        onClick={()=>{
                            navigate('/')
                        }}
                        >
                            login
                        </a>
                    </p>

                </form>

            </div>

        </div>


  )
}

export default Register
