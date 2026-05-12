import React, { useState, useContext, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "../config/axios";
import { UserContext } from "../context/user.context";
import { ethers } from "ethers";
import { motion } from "framer-motion";
import metamaskIcon from '../assets/metamask.svg';
import { useGoogleLogin } from '@react-oauth/google';

const Register = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [successMsg, setSuccessMsg] = useState(null);
  const [error, setError] = useState(null);
  const { setUser } = useContext(UserContext);
  const navigate = useNavigate();

  useEffect(() => {
      // Check if we just returned from Google OAuth Redirect
      const hash = window.location.hash;
      if (hash && hash.includes("access_token=")) {
          const params = new URLSearchParams(hash.substring(1));
          const accessToken = params.get("access_token");
          if (accessToken) {
              // Clear the hash from the URL
              window.history.replaceState(null, null, window.location.pathname);
              // Do the login
              processGoogleAccessToken(accessToken);
          }
      }
  }, []);

  const processGoogleAccessToken = async (accessToken) => {
      try {
          const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${accessToken}` }
          });
          const userInfo = await res.json();
          const email = userInfo.email;
          
          if (!email) {
              setError("Could not get email from Google.");
              return;
          }

          axios.post("/users/google-login", { email })
              .then((res) => {
                  localStorage.setItem("token", res.data.token);
                  localStorage.setItem("user", JSON.stringify(res.data.user));
                  setUser(res.data.user);
                  setSuccessMsg("Successfully authenticated with Google! Redirecting...");
                  setTimeout(() => {
                      window.location.href = "/dashboard";
                  }, 1500);
              })
              .catch((err) => {
                  setError("Google authentication failed.");
                  console.log(err.response?.data || err.message);
              });
      } catch (err) {
          console.error(err);
          setError("Failed to fetch Google user info.");
      }
  };

  const connectGoogle = useGoogleLogin({
      flow: 'implicit',
      ux_mode: 'redirect'
  });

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
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md p-8 bg-[#111113] border border-white/10 rounded-2xl shadow-2xl z-10 backdrop-blur-md"
      >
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

        <div className="flex flex-col gap-3">
            <button
                onClick={() => connectGoogle()}
                type="button"
                className="flex items-center justify-center w-full gap-3 py-3.5 text-sm font-bold text-white transition-all duration-300 border border-white/10 rounded-xl hover:bg-white/5 active:scale-[0.98]"
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
            </button>

            <button
                onClick={connectMetaMask}
                type="button"
                className="flex items-center justify-center w-full gap-3 py-3.5 text-sm font-bold text-white transition-all duration-300 border border-white/10 rounded-xl hover:bg-white/5 active:scale-[0.98]"
            >
                <img src={metamaskIcon} alt="MetaMask" className="w-6 h-6" />
                Connect MetaMask
            </button>
        </div>

        <p className="mt-8 text-sm text-center text-gray-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-white transition duration-200 hover:text-[#a3e635] underline underline-offset-4"
          >
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
