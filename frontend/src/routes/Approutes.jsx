import React from 'react'
import { Route,BrowserRouter,Routes } from 'react-router-dom'
import Login from '../screens/Login'
import Register from '../screens/Register'
import Home from '../screens/Home'
import Project from '../screens/Project'
import Landing from '../screens/Landing'
import UserAuth from '../auth/UserAuth'
import Practice from '../screens/Practice'
import Leaderboard from '../screens/Leaderboard'

const Approutes = () => {
  return (
  <BrowserRouter>
  <Routes>
    <Route path='/' element={<Landing/>}></Route>
    <Route path='/dashboard' element={<UserAuth><Home/></UserAuth>}></Route>
    <Route path='/login' element={<Login/>}></Route>
    <Route path='/register' element={<Register/>}></Route>
    <Route path='/project' element={<UserAuth><Project/></UserAuth>}></Route>
    <Route path='/practice' element={<Practice/>}></Route>
    <Route path='/leaderboard' element={<Leaderboard/>}></Route>
  </Routes>
  </BrowserRouter>
  )
}

export default Approutes
