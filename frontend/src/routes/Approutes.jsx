import React from 'react'
import { Route,BrowserRouter,Routes } from 'react-router-dom'
import Login from '../screens/Login'
import Register from '../screens/Register'
import Home from '../screens/Home'
import Project from '../screens/Project'
import Landing from '../screens/Landing'
import UserAuth from '../auth/UserAuth'
import GuestAuth from '../auth/GuestAuth'
import Practice from '../screens/Practice'
import Leaderboard from '../screens/Leaderboard'

const Approutes = () => {
  return (
  <BrowserRouter>
  <Routes>
    <Route path='/' element={<GuestAuth><Landing/></GuestAuth>}></Route>
    <Route path='/dashboard' element={<UserAuth><Home/></UserAuth>}></Route>
    <Route path='/login' element={<GuestAuth><Login/></GuestAuth>}></Route>
    <Route path='/register' element={<GuestAuth><Register/></GuestAuth>}></Route>
    <Route path='/project' element={<UserAuth><Project/></UserAuth>}></Route>
    <Route path='/practice' element={<UserAuth><Practice/></UserAuth>}></Route>
    <Route path='/leaderboard' element={<UserAuth><Leaderboard/></UserAuth>}></Route>
  </Routes>
  </BrowserRouter>
  )
}

export default Approutes
