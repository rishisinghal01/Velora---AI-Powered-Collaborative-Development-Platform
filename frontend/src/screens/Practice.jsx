import React, { useState, useContext } from 'react';
import Editor from '@monaco-editor/react';
import { UserContext } from '../context/user.context';
import { Link } from 'react-router-dom';
import axios from '../config/axios';
import Markdown from 'markdown-to-jsx';
import problemsData from '../data/problems.json';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import metamaskIcon from '../assets/metamask.svg';
import { playSuccessSound, playErrorSound, playClickSound } from '../utils/sounds';

const topics = ["All Topics", ...new Set(problemsData.map(p => p.topic))];
const difficulties = ["All Difficulties", "Easy", "Medium", "Hard"];

const Practice = () => {
  const { user } = useContext(UserContext);

  const [activeProblem, setActiveProblem] = useState(problemsData[0]);
  const [code, setCode] = useState(activeProblem?.starterCode?.cpp || "");
  
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [activeTab, setActiveTab] = useState('testcases');
  
  const [isAiFixing, setIsAiFixing] = useState(false);
  const [aiFeedback, setAiFeedback] = useState("");
  const [xpNotification, setXpNotification] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterTopic, setFilterTopic] = useState("All Topics");
  const [filterDiff, setFilterDiff] = useState("All Difficulties");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProblems = problemsData.filter(p => {
     const matchTopic = filterTopic === "All Topics" || p.topic === filterTopic;
     const matchDiff = filterDiff === "All Difficulties" || p.difficulty === filterDiff;
     const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
     return matchTopic && matchDiff && matchSearch;
  });

  const handleRunCode = async () => {
    if (!activeProblem) return;

    if (!user || !user.email || !user.email.endsWith('@velora.web3')) {
        alert("Web3 Access Required: Please connect your MetaMask wallet to run and submit code in the Practice Arena.");
        return;
    }

    setIsRunning(true);
    setActiveTab('result');
    setAiFeedback("");
    
    try {
      let results = [];
      let passedAll = true;

      for (let i = 0; i < activeProblem.testCases.length; i++) {
        const tc = activeProblem.testCases[i];
        
        const res = await axios.post("/projects/execute", {
          language: 'cpp',
          code: code,
          input: tc.input,
          isPractice: true,
          problemTitle: activeProblem.title,
          testcase: tc,
          expected: tc.expected
        });

        const output = (res.data.output || "").trim();
        const error = res.data.error || res.data.stderr;
        const expectedTrimmed = tc.expected.trim();

        const passed = typeof res.data.passed === "boolean"
          ? res.data.passed && !error
          : !error && output === expectedTrimmed;
        if (!passed) passedAll = false;

        results.push({
          caseIndex: i + 1,
          input: tc.input,
          expected: expectedTrimmed,
          actual: error ? error.trim() : output,
          passed
        });
      }

      setTestResults({
        passedAll,
        details: results
      });

      if (passedAll) {
          playSuccessSound();
      } else {
          playErrorSound();
      }

      if (passedAll && user) {
          try {
              const xpRes = await axios.post("/users/award-xp", {
                  problemTitle: activeProblem.title,
                  difficulty: activeProblem.difficulty
              });
              if (xpRes.data.xpAdded) {
                  setXpNotification(`+${xpRes.data.xpAdded} XP EARNED!`);
                  setTimeout(() => setXpNotification(null), 4000);
              }
          } catch(e) {
              console.error("XP Error", e);
          }
      }

    } catch (err) {
      playErrorSound();
      setTestResults({
        passedAll: false,
        error: err.response?.data?.error || err.message
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleAiFix = async () => {
    if (!testResults || testResults.passedAll) return;
    setIsAiFixing(true);
    setAiFeedback("Analyzing C++ code and test case failures...");
    
    const prompt = `
You are an expert C++ AI coding tutor. The user is solving the problem "${activeProblem.title}".
Problem Description:
${activeProblem.description}

Here is the user's C++ code:
\`\`\`cpp
${code}
\`\`\`

The code failed the following test cases:
${testResults.details.filter(r => !r.passed).map(r => `Input:\n${r.input}\nExpected:\n${r.expected}\nActual:\n${r.actual}`).join("\n---\n")}

Please provide a short explanation of what went wrong, and then provide the full corrected C++ code wrapped in a JSON format exactly like this:
\`\`\`json
{
  "explanation": "Brief explanation of the bug",
  "code": "The corrected C++ code"
}
\`\`\`
Return ONLY the JSON.
    `;

    try {
      const res = await axios.post("/projects/ai-fix", {
        prompt: prompt
      });
      
      const aiResponse = res.data.message;
      let cleanMsg = aiResponse.toString().replace(/^```json\s*/, "").replace(/\s*```$/, "");
      try {
        const parsed = JSON.parse(cleanMsg);
        setAiFeedback(parsed.explanation);
        setCode(parsed.code);
        setActiveTab('testcases');
        setTestResults(null); 
      } catch {
        setAiFeedback(aiResponse); 
      }
    } catch (err) {
      setAiFeedback(err.response?.data?.error || "AI failed to analyze the code. Try again.");
    } finally {
      setIsAiFixing(false);
    }
  };

  if (!activeProblem) return <div className="p-8 text-white">Loading problems...</div>;

  const isWeb3User = user && user.email && user.email.endsWith('@velora.web3');

  if (!isWeb3User) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#09090b] text-white p-6">
            <Motion.div 
               initial={{ opacity: 0, scale: 0.8 }}
               animate={{ opacity: 1, scale: 1 }}
               transition={{ duration: 0.5 }}
               className="w-24 h-24 bg-yellow-500/10 rounded-full flex items-center justify-center mb-6"
            >
                <i className="ri-lock-2-fill text-5xl text-yellow-500 drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]"></i>
            </Motion.div>
            <Motion.h1 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.5, delay: 0.1 }}
               className="text-4xl font-black mb-4"
            >
               Web3 Access Required
            </Motion.h1>
            <Motion.p 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.5, delay: 0.2 }}
               className="text-gray-400 max-w-lg text-center mb-8"
            >
                The Practice Arena is exclusively for Web3 developers. You must connect your MetaMask wallet to participate, run code, and earn XP.
            </Motion.p>
            <Motion.div 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.5, delay: 0.3 }}
               className="flex gap-4"
            >
                <Link to="/" className="px-6 py-3 border border-white/10 rounded-xl hover:bg-white/5 transition-colors font-bold text-sm">
                    Back to Home
                </Link>
                <Link to="/login" className="px-6 py-3 bg-[#a3e635] text-black rounded-xl hover:bg-[#bbf7d0] transition-colors font-bold text-sm shadow-[0_0_15px_rgba(163,230,53,0.3)] flex items-center gap-2">
                    <img src={metamaskIcon} alt="MetaMask" className="w-4 h-4" />
                    Connect MetaMask
                </Link>
            </Motion.div>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-[#09090b] text-white font-sans selection:bg-[#a3e635] selection:text-black overflow-hidden relative">
      
      {/* XP Notification */}
      {xpNotification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-[#111113]/90 backdrop-blur-sm border border-[#a3e635]/50 rounded-full px-8 py-3 shadow-[0_0_40px_rgba(163,230,53,0.3)] animate-bounce text-[#a3e635] font-black tracking-widest text-lg flex items-center gap-3">
            <i className="ri-vip-crown-fill text-2xl"></i>
            {xpNotification}
        </div>
      )}

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-[#111113] border-b border-white/5 shrink-0">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-gray-400 hover:text-white transition-colors">
            <i className="ri-arrow-left-line text-xl"></i>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#a3e635] flex items-center justify-center text-black font-extrabold text-sm">V</div>
            <span className="font-bold tracking-wide">Practice Arena <span className="text-[#a3e635] uppercase text-[10px] ml-2 px-2 py-0.5 border border-[#a3e635] rounded-full">C++ Edition · AI Evaluated</span></span>
          </div>
        </div>
        <div className="flex items-center gap-4">
           <button 
              onClick={() => { playClickSound(); setIsModalOpen(true); }}
              className="px-4 py-1.5 text-sm font-bold text-white uppercase transition-all rounded bg-[#18181b] border border-white/10 hover:bg-white/5 flex items-center gap-2"
           >
             <i className="ri-list-check"></i> Browse Problems
           </button>
           <button 
              onClick={() => { playClickSound(); handleRunCode(); }}
              disabled={isRunning}
              className="px-5 py-1.5 text-sm font-bold text-black uppercase transition-all rounded bg-white hover:bg-gray-200 disabled:opacity-50"
           >
             {isRunning ? 'Running...' : 'Run Code'}
           </button>
           <button 
              onClick={() => { playClickSound(); handleRunCode(); }}
              disabled={isRunning}
              className="px-5 py-1.5 text-sm font-bold text-black uppercase transition-all rounded bg-[#a3e635] hover:bg-[#bbf7d0] hover:shadow-[0_0_10px_rgba(163,230,53,0.3)] disabled:opacity-50"
           >
             Submit
           </button>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="flex flex-1 min-h-0 w-full">
        
        {/* Left Pane: Problem Description & Filters */}
        <div className="w-1/2 flex flex-col bg-[#09090b] border-r border-white/5 overflow-hidden">
          
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0">
            <div className="flex items-center justify-between mb-4">
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="text-[#a3e635] hover:text-white transition-colors text-sm font-bold flex items-center gap-1 uppercase tracking-wider"
                >
                    <i className="ri-arrow-left-s-line"></i> Back to List
                </button>
            </div>
            <div className="flex items-center gap-3 mb-6">
               <h1 className="text-3xl font-extrabold tracking-tight">{activeProblem.title}</h1>
               <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold tracking-widest uppercase ${
                  activeProblem.difficulty === 'Easy' ? 'bg-[#a3e635]/10 border-[#a3e635]/20 text-[#a3e635]' :
                  activeProblem.difficulty === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500' :
                  'bg-red-500/10 border-red-500/20 text-red-500'
               }`}>
                  {activeProblem.difficulty}
               </span>
            </div>

            <div className="prose prose-invert prose-p:text-gray-400 prose-pre:bg-[#18181b] prose-pre:border prose-pre:border-white/5 max-w-none">
               <Markdown>{activeProblem.description}</Markdown>
            </div>

            <h3 className="mt-8 mb-4 text-sm font-bold tracking-widest text-white uppercase">Examples</h3>
            <div className="space-y-4">
               {activeProblem.examples.map((ex, i) => (
                 <div key={i} className="p-4 rounded-xl bg-[#111113] border border-white/5 font-mono text-sm">
                    <p className="mb-2 text-gray-500">Example {i + 1}:</p>
                    <p className="mb-1"><strong className="text-gray-300">Input:</strong> <span className="text-[#a3e635] whitespace-pre-wrap block p-2 bg-[#18181b] rounded mt-1">{ex.input}</span></p>
                    <p><strong className="text-gray-300">Output:</strong> <span className="text-white block p-2 bg-[#18181b] rounded mt-1">{ex.output}</span></p>
                 </div>
               ))}
            </div>
            
            {aiFeedback && (
               <div className="mt-8 p-5 border border-[#a3e635]/30 bg-[#a3e635]/5 rounded-xl relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#a3e635]"></div>
                  <h3 className="text-[#a3e635] font-bold text-sm tracking-wider uppercase mb-2 flex items-center gap-2">
                     <i className="ri-robot-2-fill"></i> AI Feedback
                  </h3>
                  <p className="text-sm text-gray-300 leading-relaxed">{aiFeedback}</p>
               </div>
            )}
          </div>
        </div>

        {/* Right Pane: Editor & Output */}
        <div className="w-1/2 flex flex-col bg-[#09090b]">
          
          {/* Editor Area */}
          <div className="flex-1 flex flex-col min-h-0 border-b border-white/5 relative">
             <div className="flex items-center justify-between px-4 py-2 bg-[#18181b] border-b border-white/5">
                <div className="flex items-center gap-2">
                   <div className="w-4 h-4 rounded bg-[#00599C] text-[8px] flex items-center justify-center font-bold text-white">C++</div>
                   <span className="text-xs font-semibold text-gray-400">C++ 17</span>
                </div>
                <button className="text-gray-500 hover:text-white transition-colors" title="Reset Code" onClick={() => setCode(activeProblem.starterCode.cpp)}>
                   <i className="ri-refresh-line"></i>
                </button>
             </div>
             <div className="flex-1 pt-2">
               <Editor
                 height="100%"
                 language="cpp"
                 theme="vs-dark"
                 value={code}
                 onChange={(value) => setCode(value)}
                 options={{
                   minimap: { enabled: false },
                   fontSize: 14,
                   wordWrap: 'off',
                   padding: { top: 10 }
                 }}
               />
             </div>
             
             {/* Floating AI Fix Button */}
             {testResults && !testResults.passedAll && (
               <div className="absolute bottom-4 right-4 z-10">
                  <button 
                     onClick={() => { playClickSound(); handleAiFix(); }}
                     disabled={isAiFixing}
                     className="px-4 py-2 bg-[#111113] border border-[#a3e635] text-[#a3e635] rounded-full text-sm font-bold flex items-center gap-2 hover:bg-[#a3e635]/10 transition-colors shadow-lg"
                  >
                     <i className={`ri-magic-line ${isAiFixing ? 'animate-spin' : ''}`}></i>
                     {isAiFixing ? 'Fixing Code...' : 'AI Fix My C++ Code'}
                  </button>
               </div>
             )}
          </div>

          {/* Testcases & Output Pane */}
          <div className="h-64 flex flex-col bg-[#111113] shrink-0">
             <div className="flex items-center gap-6 px-6 pt-3 border-b border-white/5">
                <button 
                   className={`pb-3 text-sm font-bold uppercase tracking-widest transition-colors ${activeTab === 'testcases' ? 'text-white border-b-2 border-[#a3e635]' : 'text-gray-500 hover:text-gray-300'}`}
                   onClick={() => setActiveTab('testcases')}
                >
                   Testcases
                </button>
                <button 
                   className={`pb-3 text-sm font-bold uppercase tracking-widest transition-colors flex items-center gap-2 ${activeTab === 'result' ? 'text-white border-b-2 border-[#a3e635]' : 'text-gray-500 hover:text-gray-300'}`}
                   onClick={() => setActiveTab('result')}
                >
                   Test Result
                   {testResults && (
                      testResults.passedAll 
                        ? <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        : <span className="w-2 h-2 rounded-full bg-red-500"></span>
                   )}
                </button>
             </div>
             
             <div className="flex-1 overflow-auto p-6 font-mono text-sm">
                {activeTab === 'testcases' && (
                   <div className="flex gap-4">
                      {activeProblem.testCases.map((tc, idx) => (
                         <div key={idx} className="p-4 bg-[#18181b] border border-white/5 rounded-xl cursor-pointer hover:border-white/20 transition-colors">
                            <span className="text-gray-500 block mb-2 font-sans font-bold text-xs uppercase">Case {idx + 1}</span>
                            <pre className="text-gray-300 whitespace-pre-wrap font-mono m-0">{tc.input}</pre>
                         </div>
                      ))}
                   </div>
                )}
                
                {activeTab === 'result' && (
                   <div>
                      {!testResults && !isRunning && <p className="text-gray-500">Run code to see results.</p>}
                      {isRunning && <p className="text-[#a3e635] animate-pulse">Compiling and running C++ code...</p>}
                      {testResults && testResults.error && (
                         <div className="text-red-400 p-4 bg-red-500/10 rounded-xl border border-red-500/20 whitespace-pre-wrap">
                            {testResults.error}
                         </div>
                      )}
                      {testResults && testResults.details && (
                         <div className="space-y-6">
                            {testResults.passedAll ? (
                               <h3 className="text-2xl font-bold text-green-500 mb-4">Accepted</h3>
                            ) : (
                               <h3 className="text-2xl font-bold text-red-500 mb-4">Wrong Answer</h3>
                            )}
                            
                            {testResults.details.map((res, i) => (
                               <div key={i} className="mb-6">
                                  <div className="flex items-center gap-3 mb-3">
                                     <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${res.passed ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                        {res.passed ? 'Passed' : 'Failed'}
                                     </span>
                                     <span className="text-gray-400">Test Case {res.caseIndex}</span>
                                  </div>
                                  
                                  <div className="space-y-2 text-sm">
                                     <div>
                                        <span className="text-gray-500 text-xs">Input (stdin)</span>
                                        <div className="p-2 bg-[#18181b] border border-white/5 rounded mt-1 text-gray-300 whitespace-pre-wrap">{res.input}</div>
                                     </div>
                                     <div>
                                        <span className="text-gray-500 text-xs">Expected Output</span>
                                        <div className="p-2 bg-[#18181b] border border-white/5 rounded mt-1 text-green-400 whitespace-pre-wrap">{res.expected}</div>
                                     </div>
                                     <div>
                                        <span className="text-gray-500 text-xs">Actual Output (stdout)</span>
                                        <div className={`p-2 bg-[#18181b] border border-white/5 rounded mt-1 whitespace-pre-wrap ${res.passed ? 'text-green-400' : 'text-red-400'}`}>
                                           {res.actual || "No output"}
                                        </div>
                                     </div>
                                  </div>
                               </div>
                            ))}
                         </div>
                      )}
                   </div>
                )}
             </div>
          </div>
        </div>
      </div>

      {/* Problem Selection Modal */}
      <AnimatePresence>
      {isModalOpen && (
        <Motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
        >
            <Motion.div 
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 20 }}
                transition={{ duration: 0.2 }}
                className="bg-[#111113] border border-white/10 shadow-2xl rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden"
            >
                <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#18181b]">
                    <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                        <i className="ri-list-check text-[#a3e635]"></i> Problem Database
                    </h2>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                        <i className="ri-close-line text-2xl"></i>
                    </button>
                </div>
                
                <div className="p-6 border-b border-white/5 flex gap-4 bg-[#0a0a0c]">
                    <div className="flex-1 flex items-center bg-[#111113] border border-white/10 rounded-xl px-4 py-2">
                        <i className="ri-search-line text-gray-500 mr-2"></i>
                        <input 
                            type="text" 
                            placeholder="Search problems..."
                            className="bg-transparent border-none outline-none text-white w-full text-sm"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <select 
                        className="bg-[#111113] border border-white/10 rounded-xl px-4 py-2 text-sm font-semibold outline-none text-white"
                        value={filterTopic}
                        onChange={e => setFilterTopic(e.target.value)}
                    >
                        {topics.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select 
                        className="bg-[#111113] border border-white/10 rounded-xl px-4 py-2 text-sm font-semibold outline-none text-white"
                        value={filterDiff}
                        onChange={e => setFilterDiff(e.target.value)}
                    >
                        {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 min-h-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredProblems.map(p => (
                            <button 
                                key={p.id}
                                onClick={() => {
                                    setActiveProblem(p);
                                    setCode(p.starterCode.cpp);
                                    setTestResults(null);
                                    setAiFeedback("");
                                    setIsModalOpen(false);
                                }}
                                className="flex flex-col text-left p-5 bg-[#18181b] border border-white/5 hover:border-[#a3e635]/50 transition-colors rounded-xl group relative overflow-hidden"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{p.topic}</span>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-widest ${
                                        p.difficulty === 'Easy' ? 'border-[#a3e635]/30 text-[#a3e635]' :
                                        p.difficulty === 'Medium' ? 'border-yellow-500/30 text-yellow-500' :
                                        'border-red-500/30 text-red-500'
                                    }`}>
                                        {p.difficulty}
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold text-white group-hover:text-[#a3e635] transition-colors">{p.id}. {p.title}</h3>
                            </button>
                        ))}
                    </div>
                    {filteredProblems.length === 0 && (
                        <div className="text-center py-20 text-gray-500">
                            <i className="ri-ghost-line text-4xl mb-4 block"></i>
                            <p>No problems found matching your filters.</p>
                        </div>
                    )}
                </div>
            </Motion.div>
        </Motion.div>
      )}
      </AnimatePresence>

    </div>
  );
};

export default Practice;
