import React, { useEffect, useState } from 'react'
import { Plus, History, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import SearchBar from '../components/common/SearchBar'
import Modal from '../components/common/Modal'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'

const Inventory = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState('all')
  const [adjustModal, setAdjustModal] = useState({ open: false, product: null })
  const [historyModal, setHistoryModal] = useState({ open: false, product: null, history: [] })
  const [adj, setAdj]           = useState({ type:'add', quantity:'', reason:'' })
  const [adjLoading, setAdjLoading] = useState(false)

  useEffect(() => { fetchInventory() }, [])

  const fetchInventory = async () => {
    setLoading(true)
    const { data } = await supabase.from('products').select('id, name, sku, stock_quantity, status, categories(name)').order('stock_quantity')
    setProducts(data||[])
    setLoading(false)
  }

  const handleAdjust = async (e) => {
    e.preventDefault()
    if (!adj.quantity || isNaN(adj.quantity) || Number(adj.quantity) <= 0) return toast.error('Enter a valid quantity')
    setAdjLoading(true)
    try {
      const qty     = parseInt(adj.quantity)
      const delta   = adj.type === 'add' ? qty : -qty
      const newQty  = Math.max(0, (adjustModal.product.stock_quantity||0) + delta)
      await supabase.from('products').update({ stock_quantity: newQty, updated_at: new Date().toISOString() }).eq('id', adjustModal.product.id)
      await supabase.from('inventory_history').insert({
        product_id: adjustModal.product.id,
        change_type: adj.type,
        quantity_change: delta,
        previous_stock: adjustModal.product.stock_quantity,
        new_stock: newQty,
        reason: adj.reason||null,
        created_at: new Date().toISOString(),
      })
      toast.success('Stock adjusted')
      setAdjustModal({ open:false, product:null })
      setAdj({ type:'add', quantity:'', reason:'' })
      fetchInventory()
    } catch (err) { toast.error(err.message||'Failed') }
    finally { setAdjLoading(false) }
  }

  const openHistory = async (product) => {
    const { data } = await supabase.from('inventory_history').select('*').eq('product_id', product.id).order('created_at', { ascending:false }).limit(20)
    setHistoryModal({ open:true, product, history: data||[] })
  }

  const filtered = products.filter(p => {
    const q = search.toLowerCase()
    const matchSearch = !q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q)
    const matchFilter = filter==='all' || (filter==='low' && p.stock_quantity>0 && p.stock_quantity<10) || (filter==='out' && p.stock_quantity===0)
    return matchSearch && matchFilter
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="page-title">Inventory</h2>
        <p className="page-subtitle">Track and manage product stock levels</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          ['Total Products', products.length, 'text-black'],
          ['Low Stock (<10)', products.filter(p=>p.stock_quantity>0&&p.stock_quantity<10).length, 'text-orange-500'],
          ['Out of Stock', products.filter(p=>p.stock_quantity===0).length, 'text-red-600'],
        ].map(([label,val,cls]) => (
          <div key={label} className="card">
            <p className="text-xs text-gray-400 tracking-widest uppercase">{label}</p>
            <p className={`text-3xl font-semibold mt-1 ${cls}`}>{val}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar value={search} onChange={setSearch} placeholder="Search products..." className="flex-1 max-w-sm"/>
        <div className="flex gap-2">
          {[['all','All'],['low','Low Stock'],['out','Out of Stock']].map(([v,l]) => (
            <button key={v} onClick={() => setFilter(v)}
              className={`px-4 py-2 text-xs font-medium border tracking-wider uppercase transition-all ${filter===v ? 'bg-black text-white border-black' : 'border-gray-200 text-charcoal hover:border-black'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Loading message="Loading inventory..."/> : (
        <div className="bg-white border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead><tr>{['Product','SKU','Category','Stock','Status','Actions'].map(h=><th key={h} className="table-header">{h}</th>)}</tr></thead>
              <tbody>
                {filtered.length===0
                  ? <tr><td colSpan={6} className="text-center py-16 text-sm text-gray-400 tracking-wider">No products found</td></tr>
                  : filtered.map(p => (
                    <tr key={p.id} className="hover:bg-cream/50">
                      <td className="table-cell font-medium">{p.name}</td>
                      <td className="table-cell font-mono text-xs text-gray-500">{p.sku||'—'}</td>
                      <td className="table-cell text-xs text-gray-500">{p.categories?.name||'—'}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          {p.stock_quantity===0 && <AlertTriangle size={13} className="text-red-500"/>}
                          <span className={`font-semibold ${p.stock_quantity===0?'text-red-600':p.stock_quantity<10?'text-orange-500':'text-green-600'}`}>{p.stock_quantity}</span>
                          {p.stock_quantity===0 && <span className="text-xs text-red-500">Out of stock</span>}
                          {p.stock_quantity>0&&p.stock_quantity<10 && <span className="text-xs text-orange-500">Low</span>}
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className={`${p.status==='active'?'badge-active':'badge-inactive'} capitalize`}>{p.status}</span>
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-2">
                          <button onClick={() => { setAdjustModal({ open:true, product:p }); setAdj({ type:'add', quantity:'', reason:'' }) }}
                            className="p-1.5 hover:bg-green-50 rounded text-gray-400 hover:text-green-600 transition-colors" title="Adjust Stock">
                            <Plus size={14}/>
                          </button>
                          <button onClick={() => openHistory(p)}
                            className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B] transition-colors" title="History">
                            <History size={14}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={adjustModal.open} onClose={() => setAdjustModal({ open:false, product:null })} title="Adjust Stock">
        {adjustModal.product && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <div className="bg-cream p-4 border border-gray-100">
              <p className="font-semibold text-charcoal">{adjustModal.product.name}</p>
              <p className="text-sm text-gray-500">Current Stock: <span className="font-semibold text-black">{adjustModal.product.stock_quantity}</span></p>
            </div>
            <div>
              <label className="label">Type</label>
              <div className="flex gap-3">
                {[['add','Add Stock'],['subtract','Remove Stock']].map(([v,l]) => (
                  <button key={v} type="button" onClick={() => setAdj(a=>({...a,type:v}))}
                    className={`flex-1 py-2.5 text-sm font-medium border transition-all ${adj.type===v ? 'bg-black text-white border-black' : 'border-gray-200 text-charcoal hover:border-black'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Quantity</label>
              <input type="number" min="1" value={adj.quantity} onChange={e=>setAdj(a=>({...a,quantity:e.target.value}))} className="input-field" placeholder="Enter quantity"/>
            </div>
            <div>
              <label className="label">Reason (Optional)</label>
              <input value={adj.reason} onChange={e=>setAdj(a=>({...a,reason:e.target.value}))} className="input-field" placeholder="e.g. Restock, Return..."/>
            </div>
            {adj.quantity && (
              <p className="text-sm text-gray-500">New stock: <span className="font-semibold text-black">{Math.max(0,(adjustModal.product.stock_quantity||0)+(adj.type==='add'?parseInt(adj.quantity)||0:-(parseInt(adj.quantity)||0)))}</span></p>
            )}
            <Button type="submit" loading={adjLoading} className="w-full">Confirm Adjustment</Button>
          </form>
        )}
      </Modal>

      <Modal isOpen={historyModal.open} onClose={() => setHistoryModal({ open:false, product:null, history:[] })} title="Stock History">
        {historyModal.product && <p className="text-sm font-medium text-charcoal mb-4">{historyModal.product.name}</p>}
        {historyModal.history.length===0
          ? <p className="text-sm text-gray-400 text-center py-8">No history available</p>
          : historyModal.history.map((h,i) => (
            <div key={i} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
              <div>
                <p className="text-sm font-medium">{h.quantity_change>0 ? `+ Added ${Math.abs(h.quantity_change)}` : `- Removed ${Math.abs(h.quantity_change)}`}</p>
                <p className="text-xs text-gray-400">{h.reason||'No reason'}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">{h.previous_stock} → {h.new_stock}</p>
                <p className="text-xs text-gray-400">{h.created_at ? format(new Date(h.created_at),'dd MMM, hh:mm a') : ''}</p>
              </div>
            </div>
          ))
        }
      </Modal>
    </div>
  )
}

export default Inventory
