import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../config/axios";
import { UserContext } from "../context/user.context";
import { ethers } from "ethers";

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [successMsg, setSuccessMsg] = useState(null);
  const [error, setError] = useState(null);
  const { setUser } = useContext(UserContext);
  const navigate = useNavigate();

  function submitHandler(e) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    axios
      .post("/users/register", { email, password })
      .then((res) => {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        setUser(res.data.user);
        setSuccessMsg("Successfully registered! Redirecting...");
        setTimeout(() => {
            navigate("/login");
        }, 1500);
      })
      .catch((err) => {
        const errorData = err.response?.data;
        let errMsg = "Registration failed";
        if (errorData) {
            if (errorData.errors && errorData.errors.length > 0) {
                errMsg = errorData.errors[0].msg;
            } else if (errorData.error) {
                errMsg = errorData.error;
            } else if (errorData.message) {
                errMsg = errorData.message;
            }
        } else if (err.message) {
            errMsg = err.message;
        }
        setError(errMsg);
        console.log(errorData || err.message);
      });
  }

  async function connectMetaMask() {
    setError(null);
    if (typeof window.ethereum === 'undefined') {
        setError("MetaMask is not installed. Please install it to use this feature.");
        return;
    }

    try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();

        const message = "Sign in to Velora IDE";
        const signature = await signer.signMessage(message);

        axios.post("/users/metamask-login", { address, signature })
            .then((res) => {
                localStorage.setItem("token", res.data.token);
                localStorage.setItem("user", JSON.stringify(res.data.user));
                setUser(res.data.user);
                setSuccessMsg("Successfully registered with MetaMask! Redirecting...");
                setTimeout(() => {
                    navigate("/practice");
                }, 1500);
            })
            .catch((err) => {
                setError("MetaMask authentication failed.");
                console.log(err.response?.data || err.message);
            });

    } catch (err) {
        console.error(err);
        setError("Failed to connect with MetaMask. User rejected the request.");
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-[#09090b] relative overflow-hidden text-white font-sans">
      
      {/* Background Glow Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#a3e635]/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header/Logo */}
      <div className="mb-10 text-center z-10">
        <h1 className="text-5xl font-extrabold tracking-tight text-white drop-shadow-md">
          Velora
        </h1>
        <p className="mt-2 text-[#a3e635] font-medium tracking-wide text-sm uppercase">Collaborative AI IDE</p>
      </div>

      {/* Register Card */}
      <div className="w-full max-w-md p-8 bg-[#111113] border border-white/10 rounded-2xl shadow-2xl z-10 backdrop-blur-md">
        <h2 className="mb-2 text-2xl font-bold tracking-tight text-white">
          Create Account
        </h2>
        <p className="mb-6 text-sm text-gray-400">
          Join us and start building projects instantly.
        </p>

        {successMsg && (
          <div className="p-3 mb-6 text-sm font-semibold text-center text-[#a3e635] bg-[#a3e635]/10 border border-[#a3e635]/20 rounded-xl">
            {successMsg}
          </div>
        )}
        {error && (
          <div className="p-3 mb-6 text-sm font-semibold text-center text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={submitHandler} className="space-y-6">
          {/* Email */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Email</label>
            <input
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="name@example.com"
              className="w-full p-3.5 text-white placeholder-gray-600 transition-all duration-200 bg-[#18181b] border border-white/5 rounded-xl focus:outline-none focus:border-[#a3e635]/50 focus:ring-1 focus:ring-[#a3e635]/50"
              required
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
            <input
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="••••••••"
              className="w-full p-3.5 text-white placeholder-gray-600 transition-all duration-200 bg-[#18181b] border border-white/5 rounded-xl focus:outline-none focus:border-[#a3e635]/50 focus:ring-1 focus:ring-[#a3e635]/50"
              required
            />
          </div>

          {/* Button */}
          <button
            type="submit"
            className="w-full py-3.5 mt-2 text-sm font-bold text-black transition-all duration-300 bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] hover:shadow-[0_0_20px_rgba(163,230,53,0.3)] active:scale-[0.98]"
          >
            REGISTER
          </button>
        </form>

        <div className="relative flex items-center justify-center my-6">
            <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative px-4 text-xs font-semibold tracking-widest text-gray-500 uppercase bg-[#111113]">
                Or
            </div>
        </div>

        <button
            onClick={connectMetaMask}
            type="button"
            className="flex items-center justify-center w-full gap-3 py-3.5 text-sm font-bold text-white transition-all duration-300 border border-white/10 rounded-xl hover:bg-white/5 active:scale-[0.98]"
        >
            <img src="https://raw.githubusercontent.com/MetaMask/brand-resources/master/SVG/metamask-fox.svg" alt="MetaMask" className="w-6 h-6" />
            Connect MetaMask
        </button>

        <p className="mt-8 text-sm text-center text-gray-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-white transition duration-200 hover:text-[#a3e635] underline underline-offset-4"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
