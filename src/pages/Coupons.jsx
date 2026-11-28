import React, { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, Copy } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import SearchBar from '../components/common/SearchBar'
import Loading from '../components/common/Loading'

const Coupons = () => {
  const [coupons, setCoupons]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [modal, setModal]         = useState({ open: false, coupon: null })
  const [confirmDel, setConfirmDel] = useState({ open: false, id: null })
  const [delLoading, setDelLoading] = useState(false)
  const [form, setForm] = useState({ code:'', discount_type:'percentage', discount_value:'', min_order_amount:'', max_uses:'', expires_at:'', status:'active', description:'' })
  const [formLoading, setFormLoading] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => { fetchCoupons() }, [])

  const fetchCoupons = async () => {
    setLoading(true)
    const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false })
    setCoupons(data||[])
    setLoading(false)
  }

  const openModal = (coupon=null) => {
    setErrors({})
    if (coupon) setForm({ code:coupon.code, discount_type:coupon.discount_type, discount_value:coupon.discount_value, min_order_amount:coupon.min_order_amount||'', max_uses:coupon.max_uses||'', expires_at:coupon.expires_at?coupon.expires_at.split('T')[0]:'', status:coupon.status, description:coupon.description||'' })
    else setForm({ code:'', discount_type:'percentage', discount_value:'', min_order_amount:'', max_uses:'', expires_at:'', status:'active', description:'' })
    setModal({ open:true, coupon })
  }

  const validate = () => {
    const e = {}
    if (!form.code.trim() || form.code.length < 3) e.code = 'Code must be at least 3 characters'
    if (!form.discount_value || isNaN(form.discount_value) || Number(form.discount_value)<=0) e.discount_value = 'Valid discount required'
    if (form.discount_type==='percentage' && Number(form.discount_value)>100) e.discount_value = 'Max 100%'
    setErrors(e); return Object.keys(e).length===0
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setFormLoading(true)
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: parseFloat(form.discount_value),
        min_order_amount: form.min_order_amount ? parseFloat(form.min_order_amount) : null,
        max_uses: form.max_uses ? parseInt(form.max_uses) : null,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        status: form.status,
        description: form.description.trim()||null,
      }
      const { error } = modal.coupon
        ? await supabase.from('coupons').update(payload).eq('id', modal.coupon.id)
        : await supabase.from('coupons').insert({ ...payload, used_count:0, created_at:new Date().toISOString() })
      if (error) throw error
      toast.success(modal.coupon ? 'Coupon updated' : 'Coupon created')
      setModal({ open:false, coupon:null })
      fetchCoupons()
    } catch (err) {
      if (err.message?.includes('duplicate')) toast.error('Code already exists')
      else toast.error(err.message||'Failed to save')
    } finally { setFormLoading(false) }
  }

  const handleDelete = async () => {
    setDelLoading(true)
    const { error } = await supabase.from('coupons').delete().eq('id', confirmDel.id)
    if (error) toast.error('Failed to delete')
    else { toast.success('Coupon deleted'); setConfirmDel({ open:false, id:null }); fetchCoupons() }
    setDelLoading(false)
  }

  const isExpired = c => c.expires_at && new Date(c.expires_at) < new Date()
  const filtered  = coupons.filter(c => !search || c.code.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title">Coupons</h2>
          <p className="page-subtitle">{coupons.length} coupons</p>
        </div>
        <Button icon={Plus} onClick={() => openModal()}>Create Coupon</Button>
      </div>

      <div className="max-w-sm"><SearchBar value={search} onChange={setSearch} placeholder="Search coupons..."/></div>

      {loading ? <Loading message="Loading coupons..."/> : (
        <div className="bg-white border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead><tr>{['Code','Discount','Min Order','Usage','Expires','Status',''].map(h=><th key={h} className="table-header">{h}</th>)}</tr></thead>
              <tbody>
                {filtered.length===0
                  ? <tr><td colSpan={7} className="text-center py-16 text-sm text-gray-400 tracking-wider">No coupons found</td></tr>
                  : filtered.map(c => (
                    <tr key={c.id} className="hover:bg-cream/50">
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-black bg-cream px-2 py-0.5 border border-gray-200 text-sm">{c.code}</span>
                          <button onClick={() => { navigator.clipboard.writeText(c.code); toast.success('Copied!') }} className="text-gray-400 hover:text-[#C6A66B]"><Copy size={11}/></button>
                        </div>
                        {c.description && <p className="text-xs text-gray-400 mt-0.5">{c.description}</p>}
                      </td>
                      <td className="table-cell font-semibold">{c.discount_type==='percentage' ? `${c.discount_value}%` : `₹${c.discount_value}`}</td>
                      <td className="table-cell text-xs">{c.min_order_amount ? `₹${c.min_order_amount}` : '—'}</td>
                      <td className="table-cell text-xs">{c.used_count||0}{c.max_uses ? `/${c.max_uses}` : ''}</td>
                      <td className="table-cell text-xs">
                        {c.expires_at ? <span className={isExpired(c)?'text-red-500':''}>{format(new Date(c.expires_at),'dd MMM yyyy')}</span> : '—'}
                      </td>
                      <td className="table-cell">
                        {isExpired(c) ? <span className="badge-inactive">Expired</span> : <span className={c.status==='active'?'badge-active':'badge-inactive'}>{c.status}</span>}
                      </td>
                      <td className="table-cell">
                        <div className="flex gap-2">
                          <button onClick={() => openModal(c)} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B]"><Edit2 size={13}/></button>
                          <button onClick={() => setConfirmDel({ open:true, id:c.id })} className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-600"><Trash2 size={13}/></button>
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

      <Modal isOpen={modal.open} onClose={() => setModal({ open:false, coupon:null })} title={modal.coupon ? 'Edit Coupon' : 'Create Coupon'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Coupon Code *</label>
            <div className="flex gap-2">
              <input value={form.code} onChange={e=>setForm({...form,code:e.target.value.toUpperCase()})}
                className={`input-field flex-1 font-mono ${errors.code?'border-red-400':''}`} placeholder="e.g. NOOR20"/>
              <button type="button" onClick={() => { const c='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; setForm(f=>({...f,code:'NOOR'+Array.from({length:6},()=>c[Math.floor(Math.random()*c.length)]).join('')})) }}
                className="btn-secondary text-xs px-3">Generate</button>
            </div>
            {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code}</p>}
          </div>
          <div>
            <label className="label">Description</label>
            <input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="input-field" placeholder="e.g. 20% off on first order"/>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select value={form.discount_type} onChange={e=>setForm({...form,discount_type:e.target.value})} className="input-field">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
            </div>
            <div>
              <label className="label">Value *</label>
              <input type="number" min="0.01" step="0.01" value={form.discount_value} onChange={e=>setForm({...form,discount_value:e.target.value})}
                className={`input-field ${errors.discount_value?'border-red-400':''}`} placeholder="0"/>
              {errors.discount_value && <p className="text-red-500 text-xs mt-1">{errors.discount_value}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Min Order (₹)</label><input type="number" min="0" value={form.min_order_amount} onChange={e=>setForm({...form,min_order_amount:e.target.value})} className="input-field" placeholder="No minimum"/></div>
            <div><label className="label">Usage Limit</label><input type="number" min="1" value={form.max_uses} onChange={e=>setForm({...form,max_uses:e.target.value})} className="input-field" placeholder="Unlimited"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Expiry Date</label><input type="date" value={form.expires_at} onChange={e=>setForm({...form,expires_at:e.target.value})} className="input-field" min={new Date().toISOString().split('T')[0]}/></div>
            <div><label className="label">Status</label>
              <select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} className="input-field">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <Button type="submit" loading={formLoading} className="w-full">{modal.coupon ? 'Update Coupon' : 'Create Coupon'}</Button>
        </form>
      </Modal>

      <ConfirmDialog isOpen={confirmDel.open} onClose={() => setConfirmDel({ open:false, id:null })} onConfirm={handleDelete}
        title="Delete Coupon" message="This coupon will be permanently deleted." confirmLabel="Delete" loading={delLoading}/>
    </div>
  )
}

export default Coupons
