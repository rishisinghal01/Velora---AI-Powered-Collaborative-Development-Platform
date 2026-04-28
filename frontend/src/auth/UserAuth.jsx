import React, { useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UserContext } from '../context/user.context'

const UserAuth = ({ children }) => {
    const { user } = useContext(UserContext)
    const token = localStorage.getItem('token')
    const navigate = useNavigate()

    useEffect(() => {
        if (!token || !user) {
            navigate('/login')
        }
    }, [token, user, navigate])

    if (!token || !user) {
        return null;
    }

    return (
        <>{children}</>
    )
}

export default UserAuth