import React, { useEffect, useState } from 'react'
import { Eye } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import SearchBar from '../components/common/SearchBar'
import DataTable from '../components/common/DataTable'
import Modal from '../components/common/Modal'
import Loading from '../components/common/Loading'
import { formatCurrency, formatDate } from '../utils/formatters'

const Customers = () => {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [viewModal, setViewModal] = useState({ open: false, customer: null })
  const [page, setPage]           = useState(1)
  const PER_PAGE = 15

  useEffect(() => { fetchCustomers() }, [])

  const fetchCustomers = async () => {
    setLoading(true)
    try {
      const { data } = await supabase.from('profiles').select('*').eq('role','customer').order('created_at', { ascending: false })
      const ids = (data||[]).map(c=>c.id)
      const { data: orders } = await supabase.from('orders').select('customer_id, total_amount, status').in('customer_id', ids)
      const enriched = (data||[]).map(c => {
        const co = (orders||[]).filter(o=>o.customer_id===c.id)
        return { ...c, order_count: co.length, total_spent: co.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+(o.total_amount||0),0) }
      })
      setCustomers(enriched)
    } catch { toast.error('Failed to load customers') }
    finally { setLoading(false) }
  }

  const filtered = customers.filter(c => {
    const q = search.toLowerCase()
    return !q || c.full_name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.phone?.includes(q)
  })

  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE)
  const total = filtered.length

  const columns = [
    { key:'full_name', label:'Customer', render:(v,row) => (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-cream border border-gray-100 flex items-center justify-center text-xs font-semibold text-[#C6A66B] flex-shrink-0">
          {v?.[0]?.toUpperCase()||'?'}
        </div>
        <div>
          <p className="text-sm font-medium">{v||'No Name'}</p>
          <p className="text-xs text-gray-400">{row.email}</p>
        </div>
      </div>
    )},
    { key:'phone', label:'Phone', render: v => v||'—' },
    { key:'order_count', label:'Orders', render: v => <span className="font-semibold">{v}</span> },
    { key:'total_spent', label:'Total Spent', render: v => <span className="font-semibold">{formatCurrency(v)}</span> },
    { key:'created_at', label:'Joined', render: v => <span className="text-xs">{formatDate(v)}</span> },
    { key:'id', label:'', render:(_,row) => (
      <button onClick={() => setViewModal({ open:true, customer:row })} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B] transition-colors">
        <Eye size={15}/>
      </button>
    )},
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="page-title">Customers</h2>
        <p className="page-subtitle">{customers.length} total customers</p>
      </div>
      <div className="max-w-sm">
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1)}} placeholder="Search by name, email, phone..."/>
      </div>
      <DataTable
        columns={columns} data={paginated} loading={loading} emptyMessage="No customers found"
        pagination={{ page, totalPages: Math.max(1,Math.ceil(total/PER_PAGE)), total, from: total===0?0:(page-1)*PER_PAGE+1, to: Math.min(page*PER_PAGE,total) }}
        onPageChange={setPage}
      />
      <Modal isOpen={viewModal.open} onClose={() => setViewModal({ open:false, customer:null })} title="Customer Profile">
        {viewModal.customer && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
              <div className="w-14 h-14 rounded-full bg-cream border border-gray-200 flex items-center justify-center text-xl font-semibold text-[#C6A66B]">
                {viewModal.customer.full_name?.[0]?.toUpperCase()||'?'}
              </div>
              <div>
                <h3 className="font-semibold text-black text-lg">{viewModal.customer.full_name||'No Name'}</h3>
                <p className="text-sm text-gray-400">{viewModal.customer.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Phone', viewModal.customer.phone||'—'],
                ['Joined', formatDate(viewModal.customer.created_at)],
                ['Total Orders', viewModal.customer.order_count],
                ['Total Spent', formatCurrency(viewModal.customer.total_spent)],
              ].map(([label, val]) => (
                <div key={label}>
                  <span className="label">{label}</span>
                  <span className="text-sm font-medium text-charcoal">{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Customers
