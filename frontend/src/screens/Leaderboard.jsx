import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from '../config/axios';
import { UserContext } from '../context/user.context';
import { initializeSocket, receiveMessage } from '../config/socket';
import { motion as Motion } from 'framer-motion';

const Leaderboard = () => {
    const [leaderboard, setLeaderboard] = useState([]);
    const { user } = useContext(UserContext);

    const fetchLeaderboard = () => {
        axios.get('/users/leaderboard')
            .then(res => setLeaderboard(res.data.leaderboard))
            .catch(err => console.log(err));
    };

    useEffect(() => {
        fetchLeaderboard();

        // Connect to global socket (no projectId required)
        const socket = initializeSocket();

        receiveMessage('leaderboard-update', () => {
            console.log("Leaderboard updated via socket!");
            fetchLeaderboard();
        });

        // Set up a 10-second polling fallback just in case socket misses
        const interval = setInterval(fetchLeaderboard, 10000);
        return () => {
            clearInterval(interval);
            socket?.disconnect();
        };
    }, []);

    return (
        <div className="min-h-screen bg-[#09090b] text-white font-sans flex flex-col">
            {/* Header */}
            <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#111113]">
                <div className="flex items-center gap-4">
                    <Link to="/" className="text-gray-400 hover:text-white transition-colors">
                        <i className="ri-arrow-left-line text-xl"></i>
                    </Link>
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-yellow-500 flex items-center justify-center text-black font-extrabold text-sm">
                            <i className="ri-trophy-fill text-xs"></i>
                        </div>
                        <span className="font-bold tracking-wide">Global Leaderboard</span>
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="flex-1 max-w-4xl w-full mx-auto p-8 mt-8">
                <Motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="text-center mb-12"
                >
                    <h1 className="text-4xl font-black mb-4">
                        TOP <span className="text-yellow-500">10</span> HACKERS
                    </h1>
                    <p className="text-gray-400">Solve problems in the Practice Arena with your Web3 wallet to earn XP and climb the ranks.</p>
                </Motion.div>

                <Motion.div 
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="bg-[#111113] border border-white/5 rounded-2xl overflow-hidden shadow-2xl"
                >
                    <div className="grid grid-cols-12 gap-4 p-6 bg-[#18181b] border-b border-white/5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                        <div className="col-span-2 text-center">Rank</div>
                        <div className="col-span-6">Developer Address</div>
                        <div className="col-span-2 text-center">Solved</div>
                        <div className="col-span-2 text-right pr-4">Total XP</div>
                    </div>
                    
                    {leaderboard.length === 0 ? (
                        <div className="p-12 text-center text-gray-500 font-medium">No hackers on the board yet. Be the first!</div>
                    ) : (
                        leaderboard.map((player, index) => {
                            // Extract address if it's a web3 email, otherwise use normal email
                            const displayId = player.email.endsWith('@velora.web3') 
                                ? player.email.replace('@velora.web3', '') 
                                : player.email.split('@')[0];
                                
                            const isCurrentUser = user && user.email === player.email;

                            return (
                                <Motion.div 
                                    key={index}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.4, delay: 0.1 * index }}
                                    className={`grid grid-cols-12 gap-4 p-6 items-center border-b border-white/5 hover:bg-white/5 transition-colors ${isCurrentUser ? 'bg-[#a3e635]/10' : ''}`}
                                >
                                    <div className="col-span-2 text-center font-bold text-xl">
                                        {index === 0 ? <i className="ri-medal-fill text-yellow-500 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]"></i> : 
                                         index === 1 ? <i className="ri-medal-fill text-gray-400 drop-shadow-[0_0_10px_rgba(156,163,175,0.5)]"></i> : 
                                         index === 2 ? <i className="ri-medal-fill text-amber-600 drop-shadow-[0_0_10px_rgba(217,119,6,0.5)]"></i> : 
                                         <span className="text-gray-500">{index + 1}</span>}
                                    </div>
                                    <div className="col-span-6 flex items-center gap-4">
                                        <div className="flex items-center justify-center w-10 h-10 text-sm font-bold text-black bg-[#a3e635] rounded-full shadow-[0_0_15px_rgba(163,230,53,0.3)]">
                                            {displayId[0].toUpperCase()}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className={`font-mono truncate w-48 ${isCurrentUser ? 'text-[#a3e635] font-bold' : 'text-gray-200'}`}>
                                                {player.email.endsWith('@velora.web3') ? `${displayId.substring(0,6)}...${displayId.substring(displayId.length - 4)}` : displayId}
                                            </span>
                                            {isCurrentUser && <span className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5">You</span>}
                                        </div>
                                    </div>
                                    <div className="col-span-2 text-center text-gray-400 font-mono text-base">
                                        {player.solvedProblems?.length || 0}
                                    </div>
                                    <div className="col-span-2 text-right pr-4 text-[#a3e635] font-black font-mono text-xl">
                                        {player.xp || 0}
                                    </div>
                                </Motion.div>
                            )
                        })
                    )}
                </Motion.div>
            </main>
        </div>
    );
};

export default Leaderboard;
