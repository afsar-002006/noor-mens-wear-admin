import React from 'react'

const ORDER_STATUSES = ['pending','confirmed','processing','shipped','delivered','cancelled']

const OrderStatus = ({ currentStatus, onUpdate, loading }) => (
  <div>
    <p className="label mb-2">Update Status</p>
    <div className="flex flex-wrap gap-2">
      {ORDER_STATUSES.map(s => (
        <button
          key={s}
          onClick={() => onUpdate(s)}
          disabled={currentStatus === s || loading}
          className={`px-4 py-1.5 text-xs font-medium border tracking-wider uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed capitalize
            ${currentStatus === s ? 'bg-black text-white border-black' : 'border-gray-200 text-charcoal hover:border-black hover:text-black'}`}
        >
          {loading && currentStatus !== s ? '...' : s}
        </button>
      ))}
    </div>
  </div>
)

export default OrderStatus
