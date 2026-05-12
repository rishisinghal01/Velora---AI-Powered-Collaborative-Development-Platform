import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from '../config/axios';
import { UserContext } from '../context/user.context';
import { motion, AnimatePresence } from 'framer-motion';

const Landing = () => {
  const { user } = useContext(UserContext);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const features = [
    { icon: 'ri-robot-2-fill', color: 'bg-green-500', title: 'AI PAIR PROGRAMMING', desc: "Chat with an advanced AI that understands your entire codebase. It's like having a senior engineer 24/7." },
    { icon: 'ri-terminal-box-fill', color: 'bg-yellow-500', title: 'INSTANT WEBCONTAINERS', desc: "Spin up full Node.js environments right in your browser. No local setup required." },
    { icon: 'ri-group-fill', color: 'bg-pink-500', title: 'REAL-TIME COLLABORATION', desc: "Code alongside your teammates with zero latency. See their cursors and changes instantly." },
    { icon: 'ri-eye-fill', color: 'bg-orange-500', title: 'LIVE PREVIEWS', desc: "See your fullstack app update instantly as you code. Complete with a live URL to share." },
    { icon: 'ri-code-box-fill', color: 'bg-emerald-500', title: 'C++ PRACTICE ARENA', desc: "Sharpen your algorithmic skills with 294 curated LeetCode problems and an AI-powered execution engine." },
    { icon: 'ri-magic-line', color: 'bg-cyan-500', title: 'AI BUG FIXER', desc: "Hit a roadblock? Let our AI instantly diagnose and fix compilation or runtime errors with one click." },
    { icon: 'ri-flashlight-fill', color: 'bg-blue-500', title: 'AUTO-DEPENDENCIES', desc: "Never run npm install manually again. The IDE detects and installs packages on the fly." },
    { icon: 'ri-trophy-fill', color: 'bg-purple-500', title: 'BUILT FOR HACKATHONS', desc: "Go from idea to deployed prototype in record time. Focus on the logic, not the boilerplate." }
  ];

  const steps = [
    { num: '01', color: 'bg-[#a3e635]', text: 'text-black', title: 'CREATE A WORKSPACE', desc: 'Get a fresh, isolated Node.js environment in seconds! No local dev setup, no fuss.', icon: 'ri-link' },
    { num: '02', color: 'bg-green-500', text: 'text-white', title: 'INVITE COLLABORATORS', desc: 'Share a link and build together. Real-time cursors and shared terminal sessions.', icon: 'ri-group-line' },
    { num: '03', color: 'bg-yellow-500', text: 'text-black', title: 'PROMPT THE AI', desc: 'Tell the AI what you want to build, and watch it generate boilerplate and logic instantly.', icon: 'ri-robot-line' },
    { num: '04', color: 'bg-blue-500', text: 'text-white', title: 'REFINE & CODE', desc: 'Use the built-in IDE to tweak the generated code. Complete with syntax highlighting.', icon: 'ri-code-box-line' },
    { num: '05', color: 'bg-pink-500', text: 'text-white', title: 'DEPLOY INSTANTLY', desc: 'Preview your working full-stack app live and share it with judges or the world!', icon: 'ri-rocket-line' },
  ];

  const journey = [
    { level: 'BEGINNER', title: 'Hello World!', desc: 'Master basic components, UI, and simple routes.', progress: '25% Complete', xp: '100 XP', active: false, icon: 'ri-hand-coin-line' },
    { level: 'INTERMEDIATE', title: 'API Architect', desc: 'Build robust backends and connect databases seamlessly.', progress: '50% Complete', xp: '500 XP', active: false, icon: 'ri-sword-line' },
    { level: 'ADVANCED', title: 'Fullstack Ninja', desc: 'Seamlessly integrate React with complex Node.js logic.', progress: '85% Complete', xp: '1.5k XP', active: false, icon: 'ri-compass-3-line' },
    { level: 'MASTER', title: '10x Engineer', desc: 'Deploy production-ready, AI-integrated applications.', progress: '100% Complete', xp: '5k XP', active: true, icon: 'ri-vip-crown-line' },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-white font-sans selection:bg-[#a3e635] selection:text-black flex flex-col">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 md:px-12 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-[#a3e635] flex items-center justify-center text-black font-extrabold text-lg">
            V
          </div>
          <span className="text-xl font-bold tracking-wide">Velora</span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#workflow" className="hover:text-white transition-colors">How it Works</a>
          <a href="#journey" className="hover:text-white transition-colors">The Journey</a>
          <Link to="/leaderboard" className="hover:text-white transition-colors flex items-center gap-1">
            <i className="ri-trophy-fill text-yellow-500"></i> Leaderboard
          </Link>
          <Link to="/practice" className="text-[#a3e635] hover:text-[#bbf7d0] transition-colors flex items-center gap-1 font-bold">
            <i className="ri-code-box-fill"></i> Practice
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="hidden sm:block text-sm font-semibold text-gray-300 hover:text-white transition-colors">
            Log in
          </Link>
          <Link to="/register" className="px-5 py-2 text-sm font-bold text-black bg-[#a3e635] rounded-full hover:bg-[#bbf7d0] transition-all hover:shadow-[0_0_15px_rgba(163,230,53,0.3)]">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative flex-grow flex items-center pt-12 pb-24 overflow-hidden">
        {/* Background Ambient Glows */}
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }} 
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#a3e635]/15 rounded-full blur-[120px] pointer-events-none"
        ></motion.div>
        <motion.div 
          animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.7, 0.4] }} 
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute top-1/2 right-1/4 translate-x-1/4 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] pointer-events-none"
        ></motion.div>

        <div className="max-w-7xl mx-auto px-6 md:px-12 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-8 items-center relative z-10">
          
          {/* Left Content */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col gap-6 lg:max-w-xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 w-fit mb-4">
              <span className="w-2 h-2 rounded-full bg-[#a3e635] animate-pulse"></span>
              <span className="text-xs font-semibold tracking-wide text-gray-300 uppercase">Velora v1.0 is live</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight">
              BUILD <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-200 to-gray-500">FULLSTACK APPS</span> WITH <span className="text-[#a3e635]">COLLABORATIVE AI!</span>
            </h1>

            <p className="text-lg text-gray-400 leading-relaxed mt-2">
              Revolutionary platform combining <span className="text-white font-semibold">AI-powered scaffolding</span> with real-time collaboration. Spin up Node.js environments instantly.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-4">
              <Link to="/register" className="flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-black uppercase bg-[#a3e635] rounded-full hover:bg-[#bbf7d0] transition-all hover:shadow-[0_0_20px_rgba(163,230,53,0.4)]">
                <i className="ri-flashlight-fill text-lg"></i>
                Start Building Now
              </Link>
              <button onClick={() => setIsVideoModalOpen(true)} className="flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-white uppercase border border-white/20 rounded-full hover:bg-white/5 transition-colors">
                <i className="ri-play-circle-fill text-lg"></i>
                Watch Demo
              </button>
            </div>

            <div className="flex items-center gap-4 mt-8 pt-6 border-t border-white/5">
              <div className="flex -space-x-3">
                <div className="w-10 h-10 rounded-full border-2 border-[#09090b] bg-gray-800"></div>
                <div className="w-10 h-10 rounded-full border-2 border-[#09090b] bg-gray-700"></div>
                <div className="w-10 h-10 rounded-full border-2 border-[#09090b] bg-gray-600"></div>
              </div>
              <p className="text-sm text-gray-400">
                Join <span className="text-white font-bold">2,500+</span> developers building faster.
              </p>
            </div>
          </motion.div>

          {/* Right Graphic / Mockup */}
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            className="relative w-full max-w-lg mx-auto lg:max-w-none lg:ml-auto perspective-1000"
          >
            <motion.div 
              whileHover={{ scale: 1.02, rotateY: 0, rotateX: 0 }}
              className="relative bg-[#111113] rounded-2xl border border-white/10 shadow-2xl overflow-hidden transform lg:rotate-y-[-5deg] lg:rotate-x-[5deg] transition-all duration-700 ease-out"
            >
              
              {/* Window Header */}
              <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-[#09090b]/50">
                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                <div className="ml-4 text-xs font-mono text-gray-500">server.js - Velora IDE</div>
              </div>

              {/* Window Body */}
              <div className="p-6 font-mono text-sm leading-relaxed overflow-hidden bg-[#0a0a0c]">
                <div className="flex gap-4">
                  {/* Line Numbers */}
                  <div className="text-gray-600 select-none text-right flex flex-col gap-1">
                    <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span>
                  </div>
                  {/* Code */}
                  <div className="text-gray-300 flex flex-col gap-1">
                    <p><span className="text-purple-400">import</span> express <span className="text-purple-400">from</span> <span className="text-green-300">'express'</span>;</p>
                    <p><span className="text-purple-400">const</span> app = <span className="text-blue-300">express</span>();</p>
                    <p className="h-5"></p>
                    <p>app.<span className="text-blue-300">get</span>(<span className="text-green-300">'/api/health'</span>, (req, res) <span className="text-purple-400">=&gt;</span> {'{'}</p>
                    <p className="pl-4">res.<span className="text-blue-300">json</span>({'{'} <span className="text-gray-400">status</span>: <span className="text-green-300">'ok'</span> {'}'});</p>
                    <p>{'}'});</p>
                    <p className="h-5"></p>
                  </div>
                </div>
              </div>
              
              {/* Floating UI Element */}
              <div className="absolute bottom-6 right-6 p-4 bg-[#18181b] border border-white/10 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-4 transform hover:-translate-y-1 transition-transform">
                <div className="w-10 h-10 rounded-full bg-[#a3e635]/10 flex items-center justify-center text-[#a3e635]">
                  <i className="ri-rocket-2-fill text-xl"></i>
                </div>
                <div>
                  <p className="text-xs font-bold text-white uppercase tracking-wider mb-0.5">Deployed</p>
                  <p className="text-[10px] text-gray-400">Ready in 0.4s</p>
                </div>
              </div>

            </motion.div>
          </motion.div>

        </div>
      </main>

      {/* Features Section */}
      <section id="features" className="py-24 border-t border-white/5 bg-[#09090b] relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-[#a3e635]/30 to-transparent"></div>
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center mb-16 text-center"
          >
            <div className="inline-block px-4 py-1 mb-6 border rounded-full bg-[#a3e635]/10 border-[#a3e635]/20 text-[#a3e635] text-xs font-bold tracking-widest uppercase">
              Revolutionary Features
            </div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
              WHY <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#a3e635] to-green-400">VELORA</span> RULES!
            </h2>
            <p className="max-w-2xl text-gray-400 text-lg">
              Our platform combines cutting-edge AI with real-time collaboration to create an IDE experience that's actually FAST and FUN!
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, idx) => (
              <motion.div 
                key={idx} 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-[#111113] p-8 rounded-2xl border border-white/5 hover:border-white/20 hover:shadow-[0_0_30px_rgba(163,230,53,0.1)] transition-all group"
              >
                <div className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center mb-6 shadow-lg transform group-hover:scale-110 transition-transform`}>
                  <i className={`${feature.icon} text-white text-2xl`}></i>
                </div>
                <h3 className="text-sm font-bold tracking-wider text-white uppercase mb-3">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-24 border-t border-white/5 bg-[#0a0a0c] relative">
        <div className="max-w-4xl mx-auto px-6 md:px-12">
          <div className="flex flex-col gap-6">
            {steps.map((step, idx) => (
              <motion.div 
                key={idx} 
                initial={{ opacity: 0, x: idx % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="flex flex-col sm:flex-row items-stretch gap-6 group"
              >
                {/* Number Box */}
                <div className={`${step.color} ${step.text} w-full sm:w-32 rounded-2xl flex sm:flex-col items-center justify-center p-6 shadow-lg shrink-0 transform group-hover:scale-[1.05] transition-transform`}>
                  <span className="text-xs font-bold tracking-widest uppercase opacity-80 sm:mb-1 mr-2 sm:mr-0">STEP</span>
                  <span className="text-4xl font-black leading-none">{step.num}</span>
                </div>
                
                {/* Content Box */}
                <div className="bg-[#111113] border border-white/5 rounded-2xl p-6 sm:p-8 flex-grow flex items-center justify-between hover:border-[#a3e635]/30 hover:shadow-[0_0_20px_rgba(163,230,53,0.05)] transition-all">
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-wide mb-2 uppercase">{step.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
                  </div>
                  <i className={`${step.icon} text-3xl text-gray-700 hidden sm:block group-hover:text-[#a3e635] transition-colors`}></i>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Journey Section */}
      <section id="journey" className="py-32 border-t border-white/5 bg-[#09090b] relative overflow-hidden">
        {/* Glow */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-[800px] h-[800px] bg-[#a3e635]/5 rounded-full blur-[150px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-6 md:px-12 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
              YOUR PATH TO <span className="text-[#a3e635]">FULLSTACK</span>
            </h2>
            <p className="max-w-2xl mx-auto text-gray-400 text-lg mb-20">
              Watch your development skills evolve from beginner to master with our interactive workspace progression!
            </p>
          </motion.div>

          {/* Timeline Wrapper */}
          <div className="relative">
            {/* SVG Line connecting dots */}
            <div className="hidden md:block absolute top-6 left-1/2 -translate-x-1/2 w-3/4 h-1 border-t-2 border-dashed border-[#a3e635]/30"></div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {journey.map((item, idx) => (
                <motion.div 
                  key={idx} 
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.2 }}
                  className="flex flex-col items-center text-left"
                >
                  {/* Dot */}
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm mb-12 relative z-10 ${
                    item.active ? 'bg-[#a3e635] text-black shadow-[0_0_20px_rgba(163,230,53,0.5)]' : 'bg-[#18181b] text-gray-400 border border-white/10'
                  }`}>
                    {idx + 1}
                  </div>

                  {/* Card */}
                  <motion.div 
                    whileHover={!item.active ? { y: -5, opacity: 1 } : { scale: 1.05 }}
                    className={`w-full bg-[#111113] p-6 rounded-2xl border transition-colors ${
                    item.active ? 'border-[#a3e635] shadow-[0_0_30px_rgba(163,230,53,0.1)] scale-105 transform' : 'border-white/5 opacity-70'
                  }`}>
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                      <div className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase ${
                        item.active ? 'bg-[#a3e635] text-black' : 'bg-[#18181b] text-gray-400 border border-white/5'
                      }`}>
                        {item.level}
                      </div>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        item.active ? 'border-2 border-[#a3e635] text-[#a3e635]' : 'bg-[#18181b] text-gray-500'
                      }`}>
                        <i className={`${item.icon} text-xl`}></i>
                      </div>
                    </div>

                    <h3 className={`text-xl font-bold mb-2 ${item.active ? 'text-white' : 'text-gray-300'}`}>{item.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed mb-6">{item.desc}</p>

                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                      <span className="text-gray-500">{item.progress}</span>
                      <span className={item.active ? 'text-[#a3e635]' : 'text-gray-500'}>{item.xp}</span>
                    </div>
                  </motion.div>
                </motion.div>
              ))}
            </div>
            
            {/* Legend marker */}
            <div className="mt-16 text-center text-xs font-bold text-gray-500 tracking-widest uppercase">
              <span className="inline-block w-2 h-2 rounded-full bg-[#a3e635] mr-2 animate-pulse"></span>
              Currently showing: MASTER
            </div>
          </div>

        </div>
      </section>

      {/* Video Modal */}
      <AnimatePresence>
        {isVideoModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 md:p-12"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl aspect-video bg-[#09090b] rounded-2xl overflow-hidden border border-[#a3e635]/20 shadow-[0_0_50px_rgba(163,230,53,0.15)] group"
            >
              <button 
                onClick={() => setIsVideoModalOpen(false)}
                className="absolute top-6 right-6 z-20 w-12 h-12 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/80 text-white transition-all border border-white/10 opacity-0 group-hover:opacity-100 shadow-xl"
              >
                <i className="ri-close-line text-2xl"></i>
              </button>
              
              <video 
                className="w-full h-full object-contain"
                controls
                autoPlay
                playsInline
                src="/project-recording.mov"
              >
                Your browser does not support the video tag.
              </video>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Landing;
