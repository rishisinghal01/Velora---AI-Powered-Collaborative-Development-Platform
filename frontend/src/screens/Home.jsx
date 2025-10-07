import React, { useContext, useState, useEffect } from 'react'
import { UserContext } from '../context/user.context'
import axios from "../config/axios"
import { useNavigate } from 'react-router-dom'

const Home = () => {
    const { user } = useContext(UserContext)
    const [ isModalOpen, setIsModalOpen ] = useState(false)
    const [ projectName, setProjectName ] = useState(null)
    const [ project, setProject ] = useState([])

    const navigate = useNavigate()

    function createProject(e) {
        e.preventDefault()
        axios.post('/projects/create', { name: projectName })
            .then(() => setIsModalOpen(false))
            .catch((error) => console.log(error))
    }

    useEffect(() => {
        axios.get('/projects/all')
            .then((res) => setProject(res.data.projects))
            .catch(err => console.log(err))
    }, [])

    return (
        <main className='min-h-screen p-6 font-sans text-white bg-black'>
            <h1 className='mb-6 text-3xl font-extrabold tracking-wide text-white'>Your Projects</h1>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">

                {/* New Project Card */}
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center justify-center h-28 bg-gray-900 border border-gray-700 rounded-lg cursor-pointer hover:bg-gray-800 hover:border-blue-500 transition transform hover:scale-[1.03]"
                >
                    <span className="text-lg font-semibold text-white">+ New Project</span>
                </button>

                {/* Project Cards */}
                {project.map((proj) => (
                    <div
                        key={proj._id}
                        onClick={() => navigate(`/project`, { state: { project: proj } })}
                        className="h-28 p-4 bg-gray-900 border border-gray-700 rounded-lg cursor-pointer flex flex-col justify-between transition transform hover:bg-gray-800 hover:border-pink-500 hover:scale-[1.03]"
                    >
                        <h2 className='font-semibold truncate text-md'>{proj.name}</h2>
                        <p className='flex items-center gap-1 text-sm text-gray-400'>
                            <i className="ri-user-line"></i> {proj.users.length} Collaborators
                        </p>
                    </div>
                ))}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
                    <div className="w-full max-w-md p-6 bg-gray-900 border border-gray-700 shadow-lg rounded-xl">
                        <h2 className="mb-6 text-2xl font-bold text-center text-white">Create New Project</h2>
                        <form onSubmit={createProject} className="space-y-4">
                            <div>
                                <label className="block mb-2 text-sm font-medium text-gray-400">Project Name</label>
                                <input
                                    onChange={(e) => setProjectName(e.target.value)}
                                    value={projectName}
                                    type="text"
                                    className="block w-full p-3 text-white placeholder-gray-500 bg-black border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-3 mt-4">
                                <button
                                    type="button"
                                    className="px-4 py-2 text-black transition-colors bg-gray-300 rounded-lg hover:bg-gray-400"
                                    onClick={() => setIsModalOpen(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 text-white transition-colors bg-blue-600 rounded-lg hover:bg-blue-700"
                                >
                                    Create
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    )
}

export default Home
