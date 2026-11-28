import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertTriangle } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'
import toast from 'react-hot-toast'

const Login = () => {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const { signIn } = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()
  const from       = location.state?.from?.pathname || '/dashboard'

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim())  return toast.error('Email is required')
    if (!password)      return toast.error('Password is required')
    setLoading(true)
    try {
      await signIn(email.trim(), password)
      toast.success('Welcome back!')
      navigate(from, { replace: true })
    } catch (err) {
      toast.error(err.message?.includes('Invalid') ? 'Invalid email or password' : err.message || 'Sign in failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>

          {/* Brand */}
          <div className="text-center mb-10">
            <h1 className="font-display text-5xl font-semibold tracking-[0.4em] text-black mb-2">NOOR</h1>
            <p className="text-xs tracking-[0.3em] uppercase text-[#C6A66B] font-medium">Admin Portal</p>
            <div className="mt-4 w-16 h-px bg-[#C6A66B] mx-auto"/>
          </div>

          {/* ⚠️ Supabase not configured banner */}
          {!isSupabaseConfigured && (
            <div className="mb-5 flex gap-3 p-4 bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-500" />
              <div>
                <p className="font-semibold mb-1">Supabase not configured</p>
                <p className="text-xs leading-relaxed">
                  Open <code className="bg-amber-100 px-1 rounded">.env</code> at the project root and replace
                  the placeholder values with your real Supabase URL and anon key, then save.
                  The page will auto-reload.
                </p>
              </div>
            </div>
          )}

          {/* Card */}
          <div className="bg-white p-8 shadow-sm border border-gray-100">
            <h2 className="font-display text-xl font-semibold text-black mb-1">Sign In</h2>
            <p className="text-sm text-gray-400 mb-6">Access the administration panel</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="input-field pl-9" autoComplete="email" required/>
                </div>
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                  <input type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-9 pr-9" autoComplete="current-password" required/>
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-charcoal">
                    {showPwd ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading || !isSupabaseConfigured}
                className="w-full btn-primary mt-6 justify-center">
                {loading
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                  : <><span>Sign In</span><ArrowRight size={15}/></>
                }
              </button>

              {!isSupabaseConfigured && (
                <p className="text-center text-xs text-amber-600 mt-2">
                  Configure Supabase credentials to enable login
                </p>
              )}
            </form>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6 tracking-wider">
            NOOR Menswear © {new Date().getFullYear()} — Secure Admin Access
          </p>
        </motion.div>
      </div>
    </div>
  )
}

export default Login
