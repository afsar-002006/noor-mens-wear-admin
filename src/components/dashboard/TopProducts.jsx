import React from 'react'
import { formatCurrency } from '../../utils/formatters'
import { AlertTriangle } from 'lucide-react'

const TopProducts = ({ products = [], lowStock = [] }) => (
  <div className="space-y-6">
    {/* Top selling */}
    <div className="card">
      <h3 className="font-display font-semibold text-black mb-4">Best Selling</h3>
      {products.length === 0
        ? <p className="text-xs text-gray-400 text-center py-4 tracking-wider">No sales data yet</p>
        : products.map((p, i) => (
          <div key={p.name} className="flex items-center gap-3 mb-3 last:mb-0">
            <span className="text-xs text-[#C6A66B] font-semibold w-5">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-charcoal truncate">{p.name}</p>
              <p className="text-xs text-gray-400">{p.units} units sold</p>
            </div>
            <span className="text-xs font-semibold text-black">{formatCurrency(p.revenue)}</span>
          </div>
        ))
      }
    </div>

    {/* Low stock */}
    <div className="card">
      <h3 className="font-display font-semibold text-black mb-4 flex items-center gap-2">
        <AlertTriangle size={15} className="text-red-500"/> Low Stock
      </h3>
      {lowStock.length === 0
        ? <p className="text-xs text-gray-400 text-center py-4 tracking-wider">All products well-stocked</p>
        : lowStock.map(p => (
          <div key={p.id} className="flex items-center justify-between mb-3 last:mb-0">
            <p className="text-sm text-charcoal truncate flex-1">{p.name}</p>
            <span className={`text-xs font-semibold ml-2 ${p.stock_quantity === 0 ? 'text-red-600' : 'text-orange-500'}`}>
              {p.stock_quantity === 0 ? 'Out of stock' : `${p.stock_quantity} left`}
            </span>
          </div>
        ))
      }
    </div>
  </div>
)

export default TopProducts
