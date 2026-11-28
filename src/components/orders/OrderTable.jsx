import React from 'react'
import { formatCurrency, formatDate, getStatusClass } from '../../utils/formatters'
import { Eye } from 'lucide-react'

const OrderTable = ({ orders = [], onView }) => (
  <div>
    {/* Mobile Card View (No Horizontal Swiping) */}
    <div className="md:hidden space-y-3">
      {orders.length === 0 ? (
        <div className="bg-white border border-gray-100 py-14 text-center text-sm text-gray-400 tracking-wider">
          No orders found
        </div>
      ) : (
        orders.map(o => (
          <div key={o.id} className="bg-white border border-gray-100 p-4 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-gray-400">#{o.id.slice(0, 8)}</p>
                <p className="text-sm font-semibold text-charcoal mt-0.5">{o.profiles?.full_name || 'Guest'}</p>
                {o.profiles?.email && <p className="text-xs text-gray-400">{o.profiles.email}</p>}
              </div>
              <p className="text-base font-bold text-black">{formatCurrency(o.total_amount)}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <span className={o.payment_status === 'paid' ? 'badge-active' : 'badge-pending'}>
                  {o.payment_status || 'pending'}
                </span>
                <span className={getStatusClass(o.status)}>{o.status}</span>
              </div>
              <span className="text-xs text-gray-400">{formatDate(o.created_at)}</span>
            </div>
            <button
              onClick={() => onView(o)}
              className="w-full py-2.5 bg-cream hover:bg-gray-100 text-xs font-semibold uppercase tracking-wider text-charcoal flex items-center justify-center gap-1.5 rounded transition-colors"
            >
              <Eye size={14}/> View & Manage Order
            </button>
          </div>
        ))
      )}
    </div>

    {/* Desktop Table View */}
    <div className="hidden md:block bg-white border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px]">
          <thead>
            <tr>{['Order','Customer','Amount','Payment','Status','Date',''].map(h=><th key={h} className="table-header">{h}</th>)}</tr>
          </thead>
          <tbody>
            {orders.length===0
              ? <tr><td colSpan={7} className="text-center py-16 text-sm text-gray-400 tracking-wider">No orders found</td></tr>
              : orders.map(o => (
                <tr key={o.id} className="hover:bg-cream/50">
                  <td className="table-cell font-mono text-xs text-gray-500">#{o.id.slice(0,8)}</td>
                  <td className="table-cell">
                    <p className="text-sm font-medium">{o.profiles?.full_name||'Guest'}</p>
                    <p className="text-xs text-gray-400">{o.profiles?.email}</p>
                  </td>
                  <td className="table-cell font-semibold">{formatCurrency(o.total_amount)}</td>
                  <td className="table-cell"><span className={o.payment_status==='paid'?'badge-active':'badge-pending'}>{o.payment_status||'pending'}</span></td>
                  <td className="table-cell"><span className={getStatusClass(o.status)}>{o.status}</span></td>
                  <td className="table-cell text-xs">{formatDate(o.created_at)}</td>
                  <td className="table-cell">
                    <button onClick={() => onView(o)} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B] transition-colors">
                      <Eye size={14}/>
                    </button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  </div>
)

export default OrderTable
