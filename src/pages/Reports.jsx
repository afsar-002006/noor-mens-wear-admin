import React, { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval, eachMonthOfInterval } from 'date-fns'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Loading from '../components/common/Loading'
import { formatCurrency } from '../utils/formatters'
import toast from 'react-hot-toast'

const COLORS = ['#C6A66B','#111111','#D4B87A','#6b7280','#292929','#A88A52']

const Reports = () => {
  const [loading, setLoading]     = useState(true)
  const [period, setPeriod]       = useState('monthly')
  const [dateRange, setDateRange] = useState({ start: format(subDays(new Date(),30),'yyyy-MM-dd'), end: format(new Date(),'yyyy-MM-dd') })
  const [salesData, setSalesData]   = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [topProducts, setTopProducts]   = useState([])
  const [summary, setSummary]       = useState({ total:0, orders:0, avgOrder:0 })

  useEffect(() => { fetchReports() }, [period, dateRange])

  const fetchReports = async () => {
    setLoading(true)
    try {
      const startDt = new Date(dateRange.start + 'T00:00:00')
      const endDt   = new Date(dateRange.end + 'T23:59:59')

      const [{ data: orders }, { data: items }] = await Promise.all([
        supabase.from('orders').select('total_amount, status, created_at').gte('created_at', startDt.toISOString()).lte('created_at', endDt.toISOString()).neq('status','cancelled'),
        supabase.from('order_items').select('quantity, unit_price, created_at, products(name, categories(name))').gte('created_at', startDt.toISOString()).lte('created_at', endDt.toISOString()),
      ])

      let timeData = []
      if (period === 'daily') {
        timeData = eachDayOfInterval({ start: startDt, end: endDt }).map(d => {
          const mo = (orders||[]).filter(o => { const dt=new Date(o.created_at); return format(dt,'yyyy-MM-dd')===format(d,'yyyy-MM-dd') })
          return { label: format(d,'dd MMM'), Revenue: mo.reduce((s,o)=>s+(o.total_amount||0),0), Orders: mo.length }
        })
      } else {
        timeData = eachMonthOfInterval({ start: startDt, end: endDt }).map(d => {
          const mo = (orders||[]).filter(o => { const dt=new Date(o.created_at); return format(dt,'yyyy-MM')===format(d,'yyyy-MM') })
          return { label: format(d,'MMM yyyy'), Revenue: mo.reduce((s,o)=>s+(o.total_amount||0),0), Orders: mo.length }
        })
      }

      const catMap = {}
      ;(items||[]).forEach(item => {
        const cat = item.products?.categories?.name||'Other'
        catMap[cat] = (catMap[cat]||0) + (item.quantity||0)*(item.unit_price||0)
      })
      const catData = Object.entries(catMap).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)

      const pm = {}
      ;(items||[]).forEach(item => {
        const n = item.products?.name||'Unknown'
        if (!pm[n]) pm[n] = { name:n, units:0, revenue:0 }
        pm[n].units += item.quantity||0
        pm[n].revenue += (item.quantity||0)*(item.unit_price||0)
      })
      const top = Object.values(pm).sort((a,b)=>b.revenue-a.revenue).slice(0,10)

      const totalRev = (orders||[]).reduce((s,o)=>s+(o.total_amount||0),0)
      const orderCount = orders?.length||0

      setSalesData(timeData); setCategoryData(catData); setTopProducts(top)
      setSummary({ total:totalRev, orders:orderCount, avgOrder: orderCount>0?totalRev/orderCount:0 })
    } catch { toast.error('Failed to load reports') }
    finally { setLoading(false) }
  }

  const handleExport = () => {
    const rows = [['Product','Units','Revenue'],...topProducts.map(p=>[p.name,p.units,p.revenue])]
    const csv  = rows.map(r=>r.join(',')).join('\n')
    const url  = URL.createObjectURL(new Blob([csv], { type:'text/csv' }))
    const a    = document.createElement('a')
    a.href = url; a.download = `noor-report-${format(new Date(),'yyyy-MM-dd')}.csv`; a.click()
    URL.revokeObjectURL(url); toast.success('Report exported')
  }

  const Tooltip2 = ({ active, payload, label }) => {
    if (!active||!payload?.length) return null
    return (
      <div className="bg-white border border-gray-100 p-3 shadow-md text-xs">
        <p className="text-gray-500 tracking-wider uppercase mb-1">{label}</p>
        {payload.map(p => <p key={p.name} style={{color:p.color}} className="font-semibold">{p.name}: {p.name==='Revenue'?formatCurrency(p.value):p.value}</p>)}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title">Sales Reports</h2>
          <p className="page-subtitle">Analytics and performance insights</p>
        </div>
        <button onClick={handleExport} className="btn-secondary text-xs"><Download size={13}/>Export CSV</button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex gap-2">
          {[['daily','Daily'],['monthly','Monthly']].map(([v,l]) => (
            <button key={v} onClick={() => setPeriod(v)}
              className={`px-4 py-2 text-xs font-medium border tracking-wider uppercase transition-all ${period===v?'bg-black text-white border-black':'border-gray-200 text-charcoal hover:border-black'}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={dateRange.start} onChange={e=>setDateRange(r=>({...r,start:e.target.value}))} className="input-field w-auto text-xs"/>
          <span className="text-gray-400">to</span>
          <input type="date" value={dateRange.end}   onChange={e=>setDateRange(r=>({...r,end:e.target.value}))}   className="input-field w-auto text-xs"/>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[['Total Revenue',formatCurrency(summary.total)],['Total Orders',summary.orders],['Avg Order Value',formatCurrency(summary.avgOrder)]].map(([l,v])=>(
          <div key={l} className="card"><p className="text-xs text-gray-400 tracking-widest uppercase">{l}</p><p className="text-2xl font-semibold text-black mt-1">{v}</p></div>
        ))}
      </div>

      {loading ? <Loading message="Loading reports..."/> : (
        <>
          <div className="card">
            <h3 className="font-display font-semibold text-black mb-4">Revenue Over Time</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={salesData}>
                <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C6A66B" stopOpacity={0.15}/><stop offset="95%" stopColor="#C6A66B" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
                <XAxis dataKey="label" tick={{ fontSize:10, fill:'#9ca3af' }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fontSize:10, fill:'#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={v=>v>=1000?`₹${(v/1000).toFixed(0)}k`:`₹${v}`}/>
                <Tooltip content={<Tooltip2/>}/>
                <Area type="monotone" dataKey="Revenue" stroke="#C6A66B" strokeWidth={2} fill="url(#rg)"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="font-display font-semibold text-black mb-4">Sales by Category</h3>
              {categoryData.length===0 ? <p className="text-sm text-gray-400 text-center py-8">No data</p> : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                      {categoryData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                    </Pie>
                    <Tooltip formatter={v=>formatCurrency(v)}/>
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card">
              <h3 className="font-display font-semibold text-black mb-4">Best Selling Products</h3>
              {topProducts.length===0 ? <p className="text-sm text-gray-400 text-center py-8">No sales data</p> : (
                <div className="space-y-3">
                  {topProducts.map((p,i) => (
                    <div key={p.name} className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-[#C6A66B] w-5">{i+1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{p.name}</p>
                        <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#C6A66B] rounded-full" style={{ width:`${(p.revenue/(topProducts[0]?.revenue||1))*100}%` }}/>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs font-semibold">{formatCurrency(p.revenue)}</p>
                        <p className="text-xs text-gray-400">{p.units} units</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Reports
