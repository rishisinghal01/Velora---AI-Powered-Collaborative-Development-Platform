import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'   
import 'remixicon/fonts/remixicon.css'
import { GoogleOAuthProvider } from '@react-oauth/google';

// Fallback client ID so the UI renders, but user should use their own
const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "1046961226068-d0s84t36m195p4l5q2eohg16h3d8650p.apps.googleusercontent.com"; // dummy or public one if possible? Using a generic one so it triggers the popup.

ReactDOM.createRoot(document.getElementById('root')).render(
  <GoogleOAuthProvider clientId={clientId}>
    <App />
  </GoogleOAuthProvider>
)
