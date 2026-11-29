import React, { useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Upload, X } from 'lucide-react'
import Button from '../common/Button'
import toast from 'react-hot-toast'

const SIZES  = ['XS','S','M','L','XL','XXL','3XL','28','30','32','34','36','38','40','42']
const COLORS = ['Black','White','Navy','Grey','Brown','Beige','Olive','Burgundy','Charcoal','Camel']
const STATUSES = ['active','inactive','draft']

const ProductForm = ({ product, categories = [], onSuccess }) => {
  const isEdit = !!product
  const fileRef = useRef()

  const [form, setForm] = useState({
    name:           product?.name||'',
    description:    product?.description||'',
    sku:            product?.sku||'',
    category_id:    product?.category_id||'',
    price:          product?.price||'',
    discount_price: product?.discount_price||'',
    stock_quantity: product?.stock_quantity??0,
    status:         product?.status||'active',
    is_featured:    product?.is_featured||false,
    sizes:          product?.sizes||[],
    colors:         product?.colors||[],
  })
  const [images,         setImages]         = useState([])
  const [existingImages, setExistingImages] = useState(product?.product_images||[])
  const [delImages,      setDelImages]      = useState([])
  const [loading,        setLoading]        = useState(false)
  const [errors,         setErrors]         = useState({})

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.price || isNaN(form.price) || Number(form.price)<=0) e.price = 'Valid price required'
    if (!form.category_id) e.category_id = 'Category required'
    setErrors(e); return Object.keys(e).length===0
  }

  const handleFiles = (e) => {
    const files = Array.from(e.target.files)
    const valid = files.filter(f => f.type.startsWith('image/') && f.size<5*1024*1024)
    if (valid.length !== files.length) toast.error('Some files skipped (non-image or >5MB)')
    setImages(prev => [...prev, ...valid.map(f=>({ file:f, preview:URL.createObjectURL(f) }))])
    fileRef.current.value = ''
  }

  const toggle = (field, val) => setForm(f => ({
    ...f,
    [field]: f[field].includes(val) ? f[field].filter(x=>x!==val) : [...f[field], val]
  }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const slugBase = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'
      const payload = {
        name:           form.name.trim(),
        slug:           isEdit ? (product?.slug || `${slugBase}-${Date.now().toString().slice(-4)}`) : `${slugBase}-${Date.now().toString().slice(-4)}`,
        description:    form.description.trim(),
        sku:            form.sku.trim()||null,
        category_id:    form.category_id||null,
        price:          parseFloat(form.price),
        discount_price: form.discount_price ? parseFloat(form.discount_price) : null,
        stock_quantity: parseInt(form.stock_quantity)||0,
        status:         form.status,
        is_featured:    form.is_featured,
        sizes:          form.sizes,
        colors:         form.colors,
        updated_at:     new Date().toISOString(),
      }

      let productId = product?.id
      if (isEdit) {
        const { error } = await supabase.from('products').update(payload).eq('id', productId)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('products').insert({ ...payload, created_at:new Date().toISOString() }).select().single()
        if (error) throw error
        productId = data.id
      }

      // Delete removed existing images
      for (const img of delImages) {
        const path = img.url?.split('/product-images/')[1]
        if (path) await supabase.storage.from('product-images').remove([path])
        await supabase.from('product_images').delete().eq('id', img.id)
      }

      // Upload new images
      for (let i=0; i<images.length; i++) {
        const { file } = images[i]
        const ext  = file.name.split('.').pop()
        const path = `${productId}/${Date.now()}-${i}.${ext}`
        const { error: upErr } = await supabase.storage.from('product-images').upload(path, file, { upsert: true })
        if (upErr) { toast.error(`Failed to upload image ${i+1}: ${upErr.message}`); continue }
        const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
        const { error: imgErr } = await supabase.from('product_images').insert({
          product_id: productId,
          url:        publicUrl,
          is_primary: !isEdit && i===0 && existingImages.length===0,
        })
        if (imgErr) toast.error(`Image saved to storage, but DB link failed: ${imgErr.message}`)
      }

      onSuccess()
    } catch (err) {
      toast.error(err.message||'Failed to save product')
    } finally {
      setLoading(false)
    }
  }

  const F = ({ label, error, children }) => (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <F label="Product Name *" error={errors.name}>
          <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className={`input-field ${errors.name?'border-red-400':''}`} placeholder="e.g. Classic Linen Suit"/>
        </F>
        <F label="SKU">
          <input value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})} className="input-field" placeholder="e.g. NOOR-001"/>
        </F>
      </div>

      <F label="Description">
        <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={3} className="input-field resize-none" placeholder="Product description..."/>
      </F>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <F label="Category *" error={errors.category_id}>
          <select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})} className={`input-field ${errors.category_id?'border-red-400':''}`}>
            <option value="">Select Category</option>
            {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </F>
        <F label="Price (₹) *" error={errors.price}>
          <input type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} className={`input-field ${errors.price?'border-red-400':''}`} placeholder="0.00"/>
        </F>
        <F label="Discount Price (₹)">
          <input type="number" min="0" step="0.01" value={form.discount_price} onChange={e=>setForm({...form,discount_price:e.target.value})} className="input-field" placeholder="0.00"/>
        </F>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <F label="Stock Quantity">
          <input type="number" min="0" value={form.stock_quantity} onChange={e=>setForm({...form,stock_quantity:e.target.value})} className="input-field"/>
        </F>
        <F label="Status">
          <select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} className="input-field capitalize">
            {STATUSES.map(s=><option key={s} value={s}>{s}</option>)}
          </select>
        </F>
        <div className="flex items-center gap-3 mt-6">
          <input type="checkbox" id="feat" checked={form.is_featured} onChange={e=>setForm({...form,is_featured:e.target.checked})} className="w-4 h-4 accent-[#C6A66B]"/>
          <label htmlFor="feat" className="text-sm font-medium text-charcoal">Featured Product</label>
        </div>
      </div>

      {/* Sizes */}
      <div>
        <label className="label">Available Sizes</label>
        <div className="flex flex-wrap gap-2">
          {SIZES.map(s=>(
            <button key={s} type="button" onClick={() => toggle('sizes',s)}
              className={`px-3 py-1 text-xs border transition-all ${form.sizes.includes(s)?'bg-black text-white border-black':'border-gray-200 text-charcoal hover:border-black'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Colors */}
      <div>
        <label className="label">Available Colors</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(c=>(
            <button key={c} type="button" onClick={() => toggle('colors',c)}
              className={`px-3 py-1 text-xs border transition-all ${form.colors.includes(c)?'bg-black text-white border-black':'border-gray-200 text-charcoal hover:border-black'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Images */}
      <div>
        <label className="label">Product Images</label>
        <div className="flex flex-wrap gap-3 mb-3">
          {existingImages.map(img=>(
            <div key={img.id} className="relative group">
              <img src={img.url} alt="" className="w-20 h-20 object-cover border border-gray-100"/>
              {img.is_primary && <span className="absolute top-0.5 left-0.5 text-[10px] bg-[#C6A66B] text-white px-1">Main</span>}
              <button type="button" onClick={() => { setExistingImages(p=>p.filter(i=>i.id!==img.id)); setDelImages(p=>[...p,img]) }}
                className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={9}/>
              </button>
            </div>
          ))}
          {images.map((img,i)=>(
            <div key={i} className="relative group">
              <img src={img.preview} alt="" className="w-20 h-20 object-cover border border-gray-100"/>
              <button type="button" onClick={() => setImages(p=>p.filter((_,j)=>j!==i))}
                className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={9}/>
              </button>
            </div>
          ))}
          <button type="button" onClick={() => fileRef.current.click()}
            className="w-20 h-20 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-[#C6A66B] hover:text-[#C6A66B] transition-colors">
            <Upload size={15}/>
            <span className="text-xs mt-1">Add</span>
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden"/>
        <p className="text-xs text-gray-400">Max 5MB per image. First image becomes primary.</p>
      </div>

      <Button type="submit" loading={loading} className="w-full">
        {isEdit ? 'Update Product' : 'Add Product'}
      </Button>
    </form>
  )
}

export default ProductForm
