import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/AuthContext'
import AdminLayout from './components/layout/AdminLayout'
import Loading from './components/common/Loading'

// Pages
import Login      from './pages/Login'
import Dashboard  from './pages/Dashboard'
import Products   from './pages/Products'
import AddProduct from './pages/AddProduct'
import Categories from './pages/Categories'
import Orders     from './pages/Orders'
import Customers  from './pages/Customers'
import Inventory  from './pages/Inventory'
import Coupons    from './pages/Coupons'
import Reports    from './pages/Reports'
import Invoices   from './pages/Invoices'
import Settings   from './pages/Settings'
import NotFound   from './pages/NotFound'

const ProtectedRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth()
  if (loading) return <Loading fullScreen message="Verifying access..." />
  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) return (
    <div className="min-h-screen bg-cream flex items-center justify-center">
      <div className="text-center max-w-sm">
        <h1 className="font-display text-2xl font-semibold text-black mb-2">Access Denied</h1>
        <p className="text-gray-400 text-sm mb-6">You don't have admin access. Contact your administrator.</p>
        <button onClick={() => window.location.href = '/login'} className="btn-primary">Go to Login</button>
      </div>
    </div>
  )
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"  element={<Dashboard />} />
        <Route path="products"   element={<Products />} />
        <Route path="products/new" element={<AddProduct />} />
        <Route path="products/:id/edit" element={<AddProduct />} />
        <Route path="categories" element={<Categories />} />
        <Route path="orders"     element={<Orders />} />
        <Route path="customers"  element={<Customers />} />
        <Route path="inventory"  element={<Inventory />} />
        <Route path="coupons"    element={<Coupons />} />
        <Route path="reports"    element={<Reports />} />
        <Route path="invoices"   element={<Invoices />} />
        <Route path="settings"   element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#111111',
              color: '#fff',
              borderRadius: '0',
              fontSize: '13px',
              letterSpacing: '0.03em',
            },
            success: { iconTheme: { primary: '#C6A66B', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App
