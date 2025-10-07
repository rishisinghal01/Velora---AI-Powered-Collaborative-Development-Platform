import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../config/axios";
import { UserContext } from "../context/user.context";
import loginImage from "../assets/venom.jpeg"; // same image as Login

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { setUser } = useContext(UserContext);
  const navigate = useNavigate();

  function submitHandler(e) {
    e.preventDefault();

    axios
      .post("/users/register", { email, password })
      .then((res) => {
        localStorage.setItem("token", res.data.token);
        setUser(res.data.user);
        navigate("/login"); // after registration, redirect to login
      })
      .catch((err) => {
        console.log(err.response?.data || err.message);
      });
  }

  return (
    <div className="flex items-center justify-center min-h-screen px-4 bg-black">
      {/* Outer Card */}
      <div className="flex w-full max-w-5xl shadow-2xl rounded-xl overflow-hidden transform transition duration-500 hover:scale-[1.02]">
        
        {/* Left Side - Image with Overlay */}
        <div
          className="relative hidden w-1/2 bg-center bg-cover md:flex"
          style={{ backgroundImage: `url(${loginImage})` }}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"></div>
          <h1 className="absolute text-5xl font-extrabold tracking-wide text-white transform -translate-x-1/2 top-28 left-1/2 drop-shadow-lg animate-pulse">
            Devin
          </h1>
        </div>

        {/* Right Side - Register Form */}
        <div className="flex flex-col justify-center w-full p-10 bg-black md:w-1/2">
          <h2 className="mb-6 text-2xl font-bold tracking-wide text-white">
            CREATE ACCOUNT
          </h2>
          <p className="mb-6 text-gray-400">
            Please enter your email and password to create an account
          </p>

          <form onSubmit={submitHandler} className="space-y-8">
            {/* Email */}
            <div className="relative">
              <input
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="Email"
                className="w-full p-4 text-white placeholder-gray-400 transition-all duration-300 bg-transparent border-b-2 border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <input
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="Password"
                className="w-full p-4 text-white placeholder-gray-400 transition-all duration-300 bg-transparent border-b-2 border-gray-700 focus:outline-none focus:border-pink-500"
              />
            </div>

            {/* Button */}
            <button
              type="submit"
              className="w-full py-3 font-semibold text-black transition-all duration-300 transform bg-white rounded-lg hover:scale-105 hover:bg-black hover:text-white hover:shadow-lg"
            >
              REGISTER
            </button>
          </form>

          <p className="mt-8 text-center text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-400 transition duration-300 hover:underline hover:tracking-wide"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
