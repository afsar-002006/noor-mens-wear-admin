import React, { useEffect, useState } from 'react'
import { Eye, Plus, Receipt } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import SearchBar from '../components/common/SearchBar'
import DataTable from '../components/common/DataTable'
import Modal from '../components/common/Modal'
import Button from '../components/common/Button'
import OrderDetails from '../components/orders/OrderDetails'
import OrderStatus from '../components/orders/OrderStatus'
import InvoiceModal from '../components/orders/InvoiceModal'
import { formatCurrency, formatDate, getStatusClass } from '../utils/formatters'

const ORDER_STATUSES = ['pending','confirmed','processing','shipped','delivered','cancelled']

const Orders = () => {
  const [orders, setOrders]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [viewModal, setViewModal] = useState({ open: false, order: null })
  const [invoiceModal, setInvoiceModal] = useState({ open: false, order: null })
  const [updateLoading, setUpdateLoading] = useState(false)
  const [page, setPage]           = useState(1)
  const PER_PAGE = 15

  useEffect(() => { fetchOrders() }, [])

  const fetchOrders = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('orders')
      .select(`*, profiles:customer_id(full_name, email, phone), order_items(product_id, product_name, quantity, unit_price, size, color, products(name, sku, product_images(url, is_primary)))`)
      .order('created_at', { ascending: false })
    if (error) toast.error('Failed to load orders')
    setOrders(data||[])
    setLoading(false)
  }

  const handleStatusUpdate = async (orderId, status) => {
    setUpdateLoading(true)
    const { error } = await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId)
    if (error) toast.error('Failed to update status')
    else {
      toast.success(`Status updated to ${status}`)
      setViewModal(prev => prev.open ? { ...prev, order: { ...prev.order, status } } : prev)
      fetchOrders()
    }
    setUpdateLoading(false)
  }

  const filtered = orders.filter(o => {
    const q = search.toLowerCase()
    return (!q || o.id.toLowerCase().includes(q) || o.order_number?.toLowerCase().includes(q) || o.shipping_name?.toLowerCase().includes(q) || o.profiles?.email?.toLowerCase().includes(q) || o.profiles?.full_name?.toLowerCase().includes(q))
      && (!filterStatus || o.status === filterStatus)
  })

  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE)
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total/PER_PAGE))

  const columns = [
    { key:'id', label:'Order ID', render: (v, row) => <span className="font-mono text-xs text-gray-500">{row.order_number || `#${v.slice(0,8)}`}</span> },
    { key:'profiles', label:'Customer', render: (v, row) => <div><p className="text-sm font-medium">{row.shipping_name || v?.full_name || 'Guest'}</p><p className="text-xs text-gray-400">{row.shipping_phone || v?.email}</p></div> },
    { key:'total_amount', label:'Amount', render: v => <span className="font-semibold">{formatCurrency(v)}</span> },
    { key:'payment_status', label:'Payment', render: v => <span className={v==='paid' ? 'badge-active' : 'badge-pending'}>{v||'pending'}</span> },
    { key:'status', label:'Status', render: v => <span className={getStatusClass(v)}>{v}</span> },
    { key:'created_at', label:'Date', render: v => <span className="text-xs">{formatDate(v)}</span> },
    { key:'id', label:'', render: (_, row) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={() => setInvoiceModal({ open:true, order:row })} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B] transition-colors" title="Invoice / Bill">
          <Receipt size={15}/>
        </button>
        <button onClick={() => setViewModal({ open:true, order:row })} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-charcoal transition-colors" title="View Order">
          <Eye size={15}/>
        </button>
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title">Orders & Billing</h2>
          <p className="page-subtitle">{orders.length} total orders</p>
        </div>
        <Button icon={Plus} onClick={() => setInvoiceModal({ open: true, order: null })}>
          Create Bill / Invoice
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1)}} placeholder="Search by ID, customer..." className="flex-1 max-w-sm"/>
        <select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1)}} className="input-field w-auto capitalize">
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={paginated}
        loading={loading}
        emptyMessage="No orders found"
        pagination={{ page, totalPages, total, from: total===0?0:(page-1)*PER_PAGE+1, to: Math.min(page*PER_PAGE,total) }}
        onPageChange={setPage}
      />

      <Modal isOpen={viewModal.open} onClose={() => setViewModal({ open:false, order:null })} title="Order Details" size="lg">
        {viewModal.order && (
          <div className="space-y-5">
            <OrderDetails order={viewModal.order}/>
            <OrderStatus
              currentStatus={viewModal.order.status}
              onUpdate={status => handleStatusUpdate(viewModal.order.id, status)}
              loading={updateLoading}
            />
            <div className="pt-2 border-t border-gray-100">
              <Button
                icon={Receipt}
                variant="gold"
                onClick={() => {
                  const ord = viewModal.order
                  setViewModal({ open: false, order: null })
                  setInvoiceModal({ open: true, order: ord })
                }}
                className="w-full justify-center"
              >
                View / Print Invoice Bill
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal
        isOpen={invoiceModal.open}
        onClose={() => setInvoiceModal({ open: false, order: null })}
        initialOrder={invoiceModal.order}
        onOrderSaved={fetchOrders}
      />
    </div>
  )
}

export default Orders
