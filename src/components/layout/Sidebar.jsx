import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, Tag, ShoppingBag, Users,
  Warehouse, Ticket, BarChart3, FileText, Settings, LogOut,
  ChevronLeft, ChevronRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const NAV = [
  { label: 'Dashboard',  path: '/dashboard',  icon: LayoutDashboard },
  { label: 'Products',   path: '/products',   icon: Package },
  { label: 'Categories', path: '/categories', icon: Tag },
  { label: 'Orders',     path: '/orders',     icon: ShoppingBag },
  { label: 'Invoices',   path: '/invoices',   icon: FileText },
  { label: 'Customers',  path: '/customers',  icon: Users },
  { label: 'Inventory',  path: '/inventory',  icon: Warehouse },
  { label: 'Coupons',    path: '/coupons',    icon: Ticket },
  { label: 'Reports',    path: '/reports',    icon: BarChart3 },
  { label: 'Settings',   path: '/settings',   icon: Settings },
]

const Sidebar = ({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) => {
  const { signOut, profile } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await signOut(); toast.success('Signed out'); navigate('/login') }
    catch { toast.error('Failed to sign out') }
  }

  const Content = () => (
    <div className="flex flex-col h-full bg-[#111111] text-white">
      {/* Logo */}
      <div className={`flex items-center px-6 py-6 border-b border-white/10 ${collapsed ? 'justify-center' : 'justify-between'}`}>
        {!collapsed && (
          <div>
            <span className="font-display text-xl font-semibold tracking-[0.3em]">NOOR</span>
            <p className="text-[10px] text-[#C6A66B] tracking-[0.25em] uppercase mt-0.5">Admin Portal</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex p-1.5 rounded hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
        >
          {collapsed ? <ChevronRight size={16}/> : <ChevronLeft size={16}/>}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-0.5">
        {NAV.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded transition-all duration-200 group
              ${collapsed ? 'justify-center' : ''}
              ${isActive ? 'bg-[#C6A66B] text-white' : 'text-gray-400 hover:bg-white/10 hover:text-white'}`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon size={18} className={isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'} />
                {!collapsed && <span className="text-sm font-medium tracking-wide">{item.label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Profile + Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        {!collapsed && profile && (
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-[#C6A66B] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {profile.full_name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{profile.full_name || 'Admin'}</p>
              <p className="text-[10px] text-[#C6A66B] tracking-wider">Administrator</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded text-gray-400 hover:bg-red-900/40 hover:text-red-400 transition-all ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut size={18}/>
          {!collapsed && <span className="text-sm font-medium">Logout</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 260 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="hidden lg:flex flex-col flex-shrink-0 h-screen sticky top-0 overflow-hidden"
        style={{ minWidth: collapsed ? 72 : 260 }}
      >
        <Content />
      </motion.aside>

      {/* Mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="fixed left-0 top-0 h-full w-[260px] z-50 lg:hidden"
            >
              <Content />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default Sidebar
