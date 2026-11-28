import React, { useContext, useState, useEffect } from 'react'
import { UserContext } from '../context/user.context'
import axios from "../config/axios"
import { useNavigate, Link } from 'react-router-dom'

const Home = () => {
    const { user } = useContext(UserContext)
    const [ isModalOpen, setIsModalOpen ] = useState(false)
    const [ confirmModal, setConfirmModal ] = useState({ isOpen: false, projectId: null })
    const [ projectName, setProjectName ] = useState(null)
    const [ project, setProject ] = useState([])

    const navigate = useNavigate()

    function fetchProjects() {
        axios.get('/projects/all')
            .then((res) => setProject(res.data.projects))
            .catch(err => console.log(err))
    }

    function deleteProject(e, projectId) {
        e.stopPropagation();
        setConfirmModal({ isOpen: true, projectId });
    }

    function handleConfirmDelete() {
        if (!confirmModal.projectId) return;
        axios.delete(`/projects/delete/${confirmModal.projectId}`)
            .then(() => {
                fetchProjects();
                setConfirmModal({ isOpen: false, projectId: null });
            })
            .catch((err) => console.log(err));
    }

    function createProject(e) {
        e.preventDefault()
        axios.post('/projects/create', { name: projectName })
            .then(() => {
                setIsModalOpen(false);
                setProjectName('');
                fetchProjects();
            })
            .catch((error) => console.log(error))
    }

    useEffect(() => {
        if (user && user.email && user.email.endsWith('@velora.web3')) {
            navigate('/practice');
            return;
        }
        fetchProjects();
    }, [user, navigate])

    return (
        <main className='min-h-screen p-8 font-sans text-white bg-[#09090b] selection:bg-[#a3e635] selection:text-black'>
            {/* Header */}
            <header className="flex items-center justify-between mb-12 border-b border-white/5 pb-6">
                <div className="flex items-center gap-3">
                    <h1 className='text-3xl font-extrabold tracking-tight text-white drop-shadow-sm'>
                        Velora
                    </h1>
                    <span className="px-2 py-1 text-[10px] font-bold text-black uppercase bg-[#a3e635] rounded-sm tracking-wider">Dashboard</span>
                </div>
                
                <div className="flex items-center gap-6">
                    <div className="flex items-center justify-center w-10 h-10 text-sm font-bold text-[#a3e635] bg-[#a3e635]/10 border border-[#a3e635]/30 rounded-full shadow-[0_0_10px_rgba(163,230,53,0.1)]">
                        {user ? user.email[0].toUpperCase() : 'U'}
                    </div>
                    <button
                        onClick={async () => {
                            try {
                                await axios.get('/users/logout');
                            } catch {
                                // Best-effort server token invalidation
                            }
                            localStorage.removeItem('token');
                            localStorage.removeItem('user');
                            navigate('/login');
                        }}
                        className="text-sm font-semibold text-gray-400 transition-colors hover:text-white"
                    >
                        Logout
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

                {/* New Project Card */}
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex flex-col items-center justify-center h-40 transition-all duration-300 border-2 border-dashed rounded-xl bg-[#111113] border-white/10 hover:border-[#a3e635] hover:bg-[#a3e635]/5 group"
                >
                    <div className="flex items-center justify-center w-10 h-10 mb-3 transition-colors duration-300 rounded-full bg-white/5 group-hover:bg-[#a3e635]">
                        <i className="text-lg text-gray-400 transition-colors duration-300 ri-add-line group-hover:text-black"></i>
                    </div>
                    <span className="text-sm font-semibold text-gray-400 transition-colors duration-300 group-hover:text-[#a3e635]">New Project</span>
                </button>

                {/* Project Cards */}
                {project.map((proj) => (
                    <div
                        key={proj._id}
                        onClick={() => navigate(`/project`, { state: { project: proj } })}
                        className="relative h-40 p-5 bg-[#111113] border border-white/5 rounded-xl cursor-pointer flex flex-col justify-between transition-all duration-300 hover:border-[#a3e635]/50 hover:shadow-[0_0_20px_rgba(163,230,53,0.1)] group"
                    >
                        <div className="flex items-start justify-between">
                            <h2 className='text-lg font-bold tracking-tight truncate w-[85%] text-white group-hover:text-[#a3e635] transition-colors'>{proj.name}</h2>
                            <button 
                                onClick={(e) => deleteProject(e, proj._id)}
                                className="text-gray-500 transition-colors opacity-0 hover:text-red-500 group-hover:opacity-100"
                                title="Delete Project"
                            >
                                <i className="ri-delete-bin-line"></i>
                            </button>
                        </div>
                        <div className="flex items-center gap-2 mt-auto">
                            <div className="flex items-center justify-center w-6 h-6 text-xs text-black bg-white rounded-full">
                                <i className="ri-group-line"></i>
                            </div>
                            <p className='text-xs font-medium text-gray-500 uppercase tracking-wider'>
                                {proj.users.length} Member{proj.users.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-md p-8 bg-[#111113] border border-white/10 shadow-2xl rounded-2xl transform transition-all">
                        <h2 className="mb-6 text-2xl font-bold tracking-tight text-white">Create Workspace</h2>
                        <form onSubmit={createProject} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Project Name</label>
                                <input
                                    onChange={(e) => setProjectName(e.target.value)}
                                    value={projectName || ''}
                                    type="text"
                                    placeholder="e.g. e-commerce-api"
                                    className="w-full p-3.5 text-white placeholder-gray-600 transition-all duration-200 bg-[#18181b] border border-white/5 rounded-xl focus:outline-none focus:border-[#a3e635]/50 focus:ring-1 focus:ring-[#a3e635]/50"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    className="flex-1 py-3 text-sm font-semibold text-white transition-colors border rounded-xl border-white/10 hover:bg-white/5"
                                    onClick={() => setIsModalOpen(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 text-sm font-bold text-black transition-all bg-[#a3e635] rounded-xl hover:bg-[#bbf7d0] hover:shadow-[0_0_15px_rgba(163,230,53,0.3)]"
                                >
                                    Create
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            {confirmModal.isOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <div className="relative p-6 bg-[#111113] border border-white/10 rounded-2xl w-[400px] shadow-2xl text-center">
                  <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                     <i className="ri-error-warning-fill"></i>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-white mb-2">Are you sure?</h2>
                  <p className="text-gray-400 text-sm mb-6">Are you sure you want to delete this project? This action cannot be undone.</p>
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => setConfirmModal({ isOpen: false, projectId: null })}
                      className="px-6 py-2 text-sm font-semibold text-gray-400 transition-colors rounded-xl hover:text-white hover:bg-white/5"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleConfirmDelete}
                      className="px-6 py-2 text-sm font-bold text-white transition-all bg-red-500 rounded-xl hover:bg-red-600 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                    >
                      Yes, delete
                    </button>
                  </div>
                </div>
              </div>
            )}

        </main>
    )
}

export default Home
