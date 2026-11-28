import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const UserAuth = ({ children }) => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    const navigate = useNavigate()

    useEffect(() => {
        if (!storedToken || !storedUser) {
            navigate('/login')
        }
    }, [storedToken, storedUser, navigate])

    if (!storedToken || !storedUser) {
        return null;
    }

    return (
        <>{children}</>
    )
}

export default UserAuth
