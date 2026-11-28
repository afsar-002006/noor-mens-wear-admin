import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Save, Shield } from 'lucide-react'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'

const Settings = () => {
  const { profile, fetchProfile, user } = useAuth()
  const [pf, setPf] = useState({ full_name: profile?.full_name||'', phone: profile?.phone||'' })
  const [pfLoading, setPfLoading] = useState(false)
  const [pwd, setPwd] = useState({ new:'', confirm:'' })
  const [pwdLoading, setPwdLoading] = useState(false)
  const [show, setShow] = useState({ new:false, confirm:false })

  const handleProfile = async (e) => {
    e.preventDefault()
    if (!pf.full_name.trim()) return toast.error('Name is required')
    setPfLoading(true)
    try {
      const { error } = await supabase.from('profiles').update({ full_name:pf.full_name.trim(), phone:pf.phone.trim()||null, updated_at:new Date().toISOString() }).eq('id', user.id)
      if (error) throw error
      await fetchProfile(user.id)
      toast.success('Profile updated')
    } catch (err) { toast.error(err.message||'Failed') }
    finally { setPfLoading(false) }
  }

  const handlePassword = async (e) => {
    e.preventDefault()
    if (!pwd.new) return toast.error('New password required')
    if (pwd.new.length < 8) return toast.error('Minimum 8 characters')
    if (pwd.new !== pwd.confirm) return toast.error('Passwords do not match')
    setPwdLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: pwd.new })
      if (error) throw error
      toast.success('Password updated')
      setPwd({ new:'', confirm:'' })
    } catch (err) { toast.error(err.message||'Failed') }
    finally { setPwdLoading(false) }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card">
        <h3 className="font-display font-semibold text-black mb-4">Profile Information</h3>
        <form onSubmit={handleProfile} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input value={user?.email||''} disabled className="input-field bg-cream text-gray-400 cursor-not-allowed"/>
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed here</p>
          </div>
          <div>
            <label className="label">Full Name</label>
            <input value={pf.full_name} onChange={e=>setPf(f=>({...f,full_name:e.target.value}))} className="input-field" placeholder="Your name"/>
          </div>
          <div>
            <label className="label">Phone</label>
            <input value={pf.phone} onChange={e=>setPf(f=>({...f,phone:e.target.value}))} className="input-field" placeholder="+91 9876543210"/>
          </div>
          <Button type="submit" icon={Save} loading={pfLoading}>Save Profile</Button>
        </form>
      </div>

      <div className="card">
        <h3 className="font-display font-semibold text-black mb-1 flex items-center gap-2">
          <Shield size={15} className="text-[#C6A66B]"/> Change Password
        </h3>
        <p className="text-xs text-gray-400 mb-4">Minimum 8 characters</p>
        <form onSubmit={handlePassword} className="space-y-4">
          {(['new','confirm']).map(field => (
            <div key={field}>
              <label className="label">{field==='new' ? 'New Password' : 'Confirm Password'}</label>
              <div className="relative">
                <input type={show[field] ? 'text' : 'password'} value={pwd[field]} onChange={e=>setPwd(p=>({...p,[field]:e.target.value}))}
                  className="input-field pr-9" placeholder="••••••••"/>
                <button type="button" onClick={() => setShow(s=>({...s,[field]:!s[field]}))} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {show[field] ? <EyeOff size={14}/> : <Eye size={14}/>}
                </button>
              </div>
            </div>
          ))}
          <Button type="submit" icon={Shield} loading={pwdLoading}>Update Password</Button>
        </form>
      </div>

      <div className="card border-[#C6A66B]/20 bg-[#C6A66B]/5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded bg-[#C6A66B]/20 flex items-center justify-center flex-shrink-0">
            <Shield size={15} className="text-[#C6A66B]"/>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-black mb-1">Security Notice</h4>
            <p className="text-xs text-gray-500 leading-relaxed">
              This admin portal has exclusive access to manage the NOOR Menswear store. 
              Never share your credentials. All actions are logged and monitored.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings
