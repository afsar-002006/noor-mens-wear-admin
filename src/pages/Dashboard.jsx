import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import DashboardOverview from '../components/dashboard/DashboardOverview'
import Loading from '../components/common/Loading'
import toast from 'react-hot-toast'

const Dashboard = () => {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ revenue: 0, orders: 0, products: 0, customers: 0, pending: 0, lowStock: 0 })
  const [monthlyData, setMonthlyData] = useState([])
  const [recentOrders, setRecentOrders] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [lowStockItems, setLowStockItems] = useState([])

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [
        { count: orderCount },
        { count: productCount },
        { count: customerCount },
        { data: orders },
        { data: lowProds },
        { data: recent },
        { data: items },
      ] = await Promise.all([
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
        supabase.from('orders').select('total_amount, status, created_at'),
        supabase.from('products').select('id, name, stock_quantity').lt('stock_quantity', 10).order('stock_quantity').limit(6),
        supabase.from('orders').select('id, total_amount, status, created_at, profiles:customer_id(full_name, email)').order('created_at', { ascending: false }).limit(6),
        supabase.from('order_items').select('quantity, unit_price, products(name)').limit(200),
      ])

      const revenue = (orders||[]).filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(o.total_amount||0),0)
      const pending = (orders||[]).filter(o=>o.status==='pending').length

      // 6-month data
      const months = [...Array(6)].map((_,i) => {
        const d = subMonths(new Date(), 5 - i)
        const start = startOfMonth(d), end = endOfMonth(d)
        const mo = (orders||[]).filter(o => { const dt=new Date(o.created_at); return dt>=start && dt<=end })
        return {
          month: format(d, 'MMM'),
          Revenue: mo.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(o.total_amount||0),0),
          Orders: mo.length,
        }
      })

      // Top products
      const pm = {}
      ;(items||[]).forEach(item => {
        const n = item.products?.name||'Unknown'
        if (!pm[n]) pm[n] = { name: n, units: 0, revenue: 0 }
        pm[n].units += item.quantity||0
        pm[n].revenue += (item.quantity||0)*(item.unit_price||0)
      })
      const top = Object.values(pm).sort((a,b)=>b.units-a.units).slice(0,5)

      setStats({ revenue, orders: orderCount||0, products: productCount||0, customers: customerCount||0, pending, lowStock: lowProds?.length||0 })
      setMonthlyData(months)
      setRecentOrders(recent||[])
      setTopProducts(top)
      setLowStockItems(lowProds||[])
    } catch (err) {
      toast.error('Failed to load dashboard data')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Loading message="Loading dashboard..."/>

  return (
    <DashboardOverview
      stats={stats}
      monthlyData={monthlyData}
      recentOrders={recentOrders}
      topProducts={topProducts}
      lowStockItems={lowStockItems}
    />
  )
}

export default Dashboard
