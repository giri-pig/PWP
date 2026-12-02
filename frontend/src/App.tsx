import { useState } from 'react'
import Login from './login/Login'
import Signup from './signup/Signup'
import './App.css'

function App() {
  const [page, setPage] =
    useState<'login' | 'signup'>('login')

  return (
    <div className="app-container">

      {page === 'login' && (
        <Login
          onSignup={() => setPage('signup')}
        />
      )}

      {page === 'signup' && (
        <Signup
          onBack={() => setPage('login')}
        />
      )}

    </div>
  )
}

export default App