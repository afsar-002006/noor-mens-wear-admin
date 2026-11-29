import React from 'react'
import { formatCurrency, formatDate, formatDateTime, getStatusClass } from '../../utils/formatters'

const OrderDetails = ({ order }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 gap-4">
      <div>
        <p className="label">Order ID</p>
        <p className="font-mono text-sm text-gray-600">#{order.id}</p>
      </div>
      <div>
        <p className="label">Date</p>
        <p className="text-sm">{formatDateTime(order.created_at)}</p>
      </div>
      <div>
        <p className="label">Customer</p>
        <p className="text-sm font-medium">{order.shipping_name || order.profiles?.full_name || 'Guest'}</p>
        <p className="text-xs text-gray-400">{order.profiles?.email}</p>
        {(order.shipping_phone || order.profiles?.phone) && <p className="text-xs text-gray-400">{order.shipping_phone || order.profiles?.phone}</p>}
      </div>
      <div>
        <p className="label">Amount</p>
        <p className="text-xl font-semibold text-black">{formatCurrency(order.total_amount)}</p>
        <span className={order.payment_status==='paid'?'badge-active':'badge-pending'}>{order.payment_status||'pending'}</span>
      </div>
    </div>

    {order.delivery_address && (
      <div>
        <p className="label">Delivery Address</p>
        <div className="bg-cream p-3 border border-gray-100 text-sm text-charcoal">
          {typeof order.delivery_address === 'object'
            ? Object.values(order.delivery_address).filter(Boolean).join(', ')
            : order.delivery_address}
        </div>
      </div>
    )}

    <div>
      <p className="label mb-2">Order Items</p>
      <div className="border border-gray-100 divide-y divide-gray-50">
        {(order.order_items||[]).length === 0
          ? <p className="text-sm text-gray-400 text-center py-4">No items</p>
          : (order.order_items||[]).map((item, i) => {
            const img = item.products?.product_images?.find(x=>x.is_primary)?.url || item.products?.product_images?.[0]?.url
            return (
              <div key={i} className="flex items-center gap-3 p-3">
                <div className="w-12 h-12 bg-cream border border-gray-100 flex-shrink-0 overflow-hidden">
                  {img ? <img src={img} alt="" className="w-full h-full object-cover"/> : <div className="w-full h-full bg-gray-100"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.product_name || item.products?.name || 'Product'}</p>
                  <p className="text-xs text-gray-400">
                    {item.size && `Size: ${item.size}`}{item.color && ` · Color: ${item.color}`}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold">{formatCurrency(item.unit_price)}</p>
                  <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                </div>
              </div>
            )
          })
        }
      </div>
    </div>
  </div>
)

export default OrderDetails
