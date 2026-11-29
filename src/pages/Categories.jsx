
import React, { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, Image as Img } from 'lucide-react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import ConfirmDialog from '../components/common/ConfirmDialog'
import SearchBar from '../components/common/SearchBar'
import Loading from '../components/common/Loading'

const Categories = () => {
  const [cats, setCats]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [modal, setModal]         = useState({ open: false, cat: null })
  const [confirmDel, setConfirmDel] = useState({ open: false, id: null })
  const [delLoading, setDelLoading] = useState(false)
  const [form, setForm] = useState({ name:'', description:'', is_active:true, image_url:'' })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [formLoading, setFormLoading] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => { fetchCats() }, [])

  const fetchCats = async () => {
    setLoading(true)
    const { data } = await supabase.from('categories').select('*').order('name')
    setCats(data||[])
    setLoading(false)
  }

  const openModal = (cat=null) => {
    setErrors({})
    setImageFile(null)
    if (cat) { setForm({ name:cat.name, description:cat.description||'', is_active:cat.is_active ?? true, image_url:cat.image_url||'' }); setImagePreview(cat.image_url||'') }
    else { setForm({ name:'', description:'', is_active:true, image_url:'' }); setImagePreview('') }
    setModal({ open:true, cat })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setErrors({ name:'Name is required' })
    setFormLoading(true)
    try {
      let imageUrl = form.image_url
      if (imageFile) {
        const ext = imageFile.name.split('.').pop()
        const path = `categories/${Date.now()}.${ext}`
        const { error: upErr } = await supabase.storage.from('product-images').upload(path, imageFile, { upsert: true })
        if (upErr) throw new Error(`Image upload failed: ${upErr.message}`)
        const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
        imageUrl = publicUrl
      }
      const slug = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const payload = { name: form.name.trim(), slug, description: form.description.trim(), is_active: form.is_active, image_url: imageUrl||null }
      const { error } = modal.cat
        ? await supabase.from('categories').update(payload).eq('id', modal.cat.id)
        : await supabase.from('categories').insert(payload)
      if (error) throw error
      toast.success(modal.cat ? 'Category updated' : 'Category created')
      setModal({ open:false, cat:null })
      fetchCats()
    } catch (err) { toast.error(err.message||'Failed to save') }
    finally { setFormLoading(false) }
  }

  const handleDelete = async () => {
    setDelLoading(true)
    const { error } = await supabase.from('categories').delete().eq('id', confirmDel.id)
    if (error) toast.error('Failed to delete')
    else { toast.success('Category deleted'); setConfirmDel({ open:false, id:null }); fetchCats() }
    setDelLoading(false)
  }

  const filtered = cats.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title">Categories</h2>
          <p className="page-subtitle">{cats.length} categories</p>
        </div>
        <Button icon={Plus} onClick={() => openModal()}>Add Category</Button>
      </div>

      <div className="max-w-sm">
        <SearchBar value={search} onChange={setSearch} placeholder="Search categories..."/>
      </div>

      {loading ? <Loading message="Loading categories..."/> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.length === 0
            ? <p className="col-span-4 text-center py-16 text-sm text-gray-400 tracking-wider">No categories found</p>
            : filtered.map(cat => (
              <div key={cat.id} className="card hover:shadow-md transition-shadow group">
                <div className="relative h-32 bg-cream border border-gray-100 mb-4 overflow-hidden">
                  {cat.image_url
                    ? <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover"/>
                    : <div className="w-full h-full flex items-center justify-center"><Img size={28} className="text-gray-200"/></div>
                  }
                </div>
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-charcoal truncate">{cat.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{cat.description||'No description'}</p>
                    <span className={`inline-flex mt-2 px-2 py-0.5 text-xs font-medium rounded border ${cat.is_active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                      {cat.is_active ? 'active' : 'inactive'}
                    </span>
                  </div>
                  <div className="flex gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openModal(cat)} className="p-1.5 hover:bg-cream rounded text-gray-400 hover:text-[#C6A66B] transition-colors">
                      <Edit2 size={13}/>
                    </button>
                    <button onClick={() => setConfirmDel({ open:true, id:cat.id })} className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 transition-colors">
                      <Trash2 size={13}/>
                    </button>
                  </div>
                </div>
              </div>
            ))
          }
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open:false, cat:null })} title={modal.cat ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Name *</label>
            <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}
              className={`input-field ${errors.name ? 'border-red-400' : ''}`} placeholder="e.g. Suits"/>
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="label">Description</label>
            <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}
              rows={2} className="input-field resize-none" placeholder="Short description..."/>
          </div>
          <div>
            <label className="label">Status</label>
            <select value={form.is_active ? 'active' : 'inactive'} onChange={e=>setForm({...form,is_active:e.target.value==='active'})} className="input-field">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="label">Category Image</label>
            {imagePreview && <img src={imagePreview} alt="" className="h-24 w-32 object-cover border border-gray-100 mb-2 rounded"/>}
            <input type="file" accept="image/*" onChange={e => {
              const f = e.target.files[0]
              if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)) }
            }} className="text-sm text-gray-500 file:mr-3 file:py-1 file:px-3 file:border file:border-gray-200 file:text-xs file:bg-white hover:file:bg-cream"/>
          </div>
          <Button type="submit" loading={formLoading} className="w-full">
            {modal.cat ? 'Update Category' : 'Create Category'}
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDel.open}
        onClose={() => setConfirmDel({ open:false, id:null })}
        onConfirm={handleDelete}
        title="Delete Category"
        message="Deleting this category will unlink all associated products. Cannot be undone."
        confirmLabel="Delete"
        loading={delLoading}
      />
    </div>
  )
}

export default Categories
