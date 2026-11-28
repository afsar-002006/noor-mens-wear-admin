import React from 'react'
import { formatCurrency, formatDate, getStatusClass } from '../../utils/formatters'

const RecentOrders = ({ orders = [] }) => (
  <div className="card">
    <h3 className="font-display font-semibold text-black mb-4">Recent Orders</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {['Order', 'Customer', 'Amount', 'Status', 'Date'].map(h => (
              <th key={h} className="table-header px-2 py-2">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.length === 0
            ? <tr><td colSpan={5} className="text-center py-10 text-gray-400 text-xs tracking-wider uppercase">No recent orders</td></tr>
            : orders.map(o => (
              <tr key={o.id} className="hover:bg-cream/50">
                <td className="table-cell px-2 py-3 font-mono text-xs text-gray-500">#{o.id.slice(0,8)}</td>
                <td className="table-cell px-2 py-3">
                  <p className="font-medium text-xs">{o.profiles?.full_name || 'Guest'}</p>
                  <p className="text-gray-400 text-xs">{o.profiles?.email}</p>
                </td>
                <td className="table-cell px-2 py-3 font-semibold">{formatCurrency(o.total_amount)}</td>
                <td className="table-cell px-2 py-3">
                  <span className={getStatusClass(o.status)}>{o.status}</span>
                </td>
                <td className="table-cell px-2 py-3 text-gray-400 text-xs">{formatDate(o.created_at)}</td>
              </tr>
            ))
          }
        </tbody>
      </table>
    </div>
  </div>
)

export default RecentOrders
