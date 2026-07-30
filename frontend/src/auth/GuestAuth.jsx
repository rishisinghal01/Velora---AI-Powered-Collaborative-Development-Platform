import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const GuestAuth = ({ children }) => {
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')
    const navigate = useNavigate()

    useEffect(() => {
        // If user is already logged in, redirect them to dashboard
        if (storedToken && storedUser) {
            navigate('/dashboard')
        }
    }, [storedToken, storedUser, navigate])

    // If logged in, don't render the login/register pages
    if (storedToken && storedUser) {
        return null;
    }

    return (
        <>{children}</>
    )
}

export default GuestAuth
