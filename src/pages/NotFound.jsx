import React from 'react'
import { Link } from 'react-router-dom'

const NotFound = () => (
  <div className="min-h-screen bg-cream flex items-center justify-center">
    <div className="text-center">
      <h1 className="font-display text-8xl font-semibold text-black mb-3">404</h1>
      <p className="text-[#C6A66B] tracking-[0.3em] uppercase text-sm mb-2">Page Not Found</p>
      <p className="text-gray-400 text-sm mb-8">The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="btn-primary">Return to Dashboard</Link>
    </div>
  </div>
)

export default NotFound
