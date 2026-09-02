import { useState } from "react";
import api from "../api/axios";
import { Navigate } from "react-router-dom";
import { useNavigate } from "react-router-dom";
function Login() {

    const navigate = useNavigate()

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async (e) => {
        console.log("button clicked !!")

        e.preventDefault();

        try {

            const response = await api.post(
                "account/login/",
                {
                    email,
                    password,
                }
            );

            localStorage.setItem(
                "access",
                response.data.access
            );

            localStorage.setItem(
                "refresh",
                response.data.refresh
            );
            console.log(response.data)

            // alert("Login Successful");
            navigate('/dashboard')


        }

        catch (error) {

            console.log(error.response.data);

            alert("Invalid Credentials");

        }

    };

    return (

        <div className="min-h-screen flex items-center justify-center bg-gray-100">

            <div className="bg-white p-8 rounded-xl shadow-md w-[400px]">

                <h1 className="text-3xl font-bold text-center mb-6">
                    ThinkStack Login
                </h1>

                <form
                    onSubmit={handleLogin}
                    className="flex flex-col gap-4"
                >

                    <input
                        type="email"
                        placeholder="Enter Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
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
                        Login
                    </button>
                    <p
                    className="text-sm ml-15 text-gray-500"
                    
                    >
                        don't have an account ?
                        <a
                        onClick={()=>{
                            navigate('/register')
                        }}
                        >
                            register
                        </a>
                    </p>

                </form>

            </div>

        </div>

    );

}

export default Login;