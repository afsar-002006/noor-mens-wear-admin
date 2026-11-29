import React from 'react'
import { Bell, Menu } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLocation } from 'react-router-dom'

const PAGE_NAMES = {
  '/dashboard': 'Dashboard', '/products': 'Products', '/products/new': 'Add Product',
  '/categories': 'Categories', '/orders': 'Orders', '/invoices': 'Invoices / Bills',
  '/customers': 'Customers', '/inventory': 'Inventory', '/coupons': 'Coupons',
  '/reports': 'Reports', '/settings': 'Settings',
}

const Navbar = ({ setMobileOpen }) => {
  const { profile } = useAuth()
  const { pathname } = useLocation()

  const pageTitle = PAGE_NAMES[pathname] ||
    (pathname.includes('/products/') ? 'Edit Product' : 'Admin')

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-100 px-4 md:px-6 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden p-2 rounded hover:bg-cream transition-colors"
        >
          <Menu size={20} className="text-charcoal" />
        </button>
        <div>
          <h1 className="text-lg font-display font-semibold text-black tracking-wide">{pageTitle}</h1>
          <p className="text-xs text-gray-400 tracking-wider hidden sm:block">
            {new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded hover:bg-cream transition-colors">
          <Bell size={18} className="text-gray-500"/>
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#C6A66B] rounded-full"/>
        </button>
        <div className="flex items-center gap-2 pl-3 border-l border-gray-100">
          <div className="w-8 h-8 rounded-full bg-[#111111] flex items-center justify-center text-white text-xs font-semibold">
            {profile?.full_name?.[0]?.toUpperCase() || 'A'}
          </div>
          <span className="text-sm font-medium text-charcoal hidden sm:block">
            {profile?.full_name || 'Admin'}
          </span>
        </div>
      </div>
    </header>
  )
}

export default Navbar
