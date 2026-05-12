import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserContext } from '../context/user.context'

const UserAuth = ({ children }) => {
    const { user } = useContext(UserContext)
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