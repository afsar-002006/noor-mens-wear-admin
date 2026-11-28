import React from 'react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 p-3 shadow-md text-xs">
      <p className="text-gray-500 tracking-wider uppercase mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.name === 'Revenue' ? `₹${Number(p.value).toLocaleString('en-IN')}` : p.value}
        </p>
      ))}
    </div>
  )
}

const SalesChart = ({ data = [] }) => (
  <div className="card">
    <h3 className="font-display font-semibold text-black mb-1">Monthly Revenue</h3>
    <p className="text-xs text-gray-400 tracking-wider uppercase mb-4">Last 6 months performance</p>
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Area chart */}
      <div className="xl:col-span-2">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#C6A66B" stopOpacity={0.15}/>
                <stop offset="95%" stopColor="#C6A66B" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
              tickFormatter={v => v >= 1000 ? `₹${(v/1000).toFixed(0)}k` : `₹${v}`}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Area type="monotone" dataKey="Revenue" stroke="#C6A66B" strokeWidth={2} fill="url(#revGrad)"/>
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {/* Bar chart */}
      <div>
        <p className="text-xs text-gray-400 tracking-wider uppercase mb-2">Orders</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} barSize={14}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0"/>
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Bar dataKey="Orders" fill="#111111" radius={[2,2,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  </div>
)

export default SalesChart
