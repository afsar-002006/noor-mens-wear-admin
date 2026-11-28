import React, { useEffect, useState, useRef } from 'react'
import { Plus, Edit2, Trash2, Eye, Image as Img, Star } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import Button from '../components/common/Button'
import ConfirmDialog from '../components/common/ConfirmDialog'
import SearchBar from '../components/common/SearchBar'
import Modal from '../components/common/Modal'
import Loading from '../components/common/Loading'
import ProductTable from '../components/products/ProductTable'
import ProductFilters from '../components/products/ProductFilters'

const Products = () => {
  const [products, setProducts]       = useState([])
  const [categories, setCategories]   = useState([])
  const [loading, setLoading]         = useState(true)
  const [search, setSearch]           = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterCat, setFilterCat]     = useState('')
  const [confirmDel, setConfirmDel]   = useState({ open: false, id: null })
  const [delLoading, setDelLoading]   = useState(false)
  const [viewModal, setViewModal]     = useState({ open: false, product: null })
  const navigate = useNavigate()

  useEffect(() => { fetchProducts(); fetchCategories() }, [])

  const fetchProducts = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name), product_images(url, is_primary)')
      .order('created_at', { ascending: false })
    if (error) toast.error('Failed to load products')
    setProducts(data||[])
    setLoading(false)
  }

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('id, name').eq('is_active', true).order('name')
    setCategories(data||[])
  }

  const handleToggleFeatured = async (product) => {
    const { error } = await supabase
      .from('products')
      .update({ is_featured: !product.is_featured })
      .eq('id', product.id)
    if (error) toast.error('Failed to update New Arrival status')
    else {
      toast.success(!product.is_featured ? 'Marked as New Arrival' : 'Removed from New Arrivals')
      fetchProducts()
    }
  }

  const handleToggleStatus = async (product) => {
    const nextStatus = product.status === 'active' ? 'inactive' : 'active'
    const { error } = await supabase
      .from('products')
      .update({ status: nextStatus })
      .eq('id', product.id)
    if (error) toast.error('Failed to update visibility')
    else {
      toast.success(nextStatus === 'active' ? 'Product is now Active' : 'Product Hidden from store')
      fetchProducts()
    }
  }

  const handleDelete = async () => {
    setDelLoading(true)
    try {
      const { data: imgs } = await supabase.from('product_images').select('url').eq('product_id', confirmDel.id)
      if (imgs?.length) {
        const paths = imgs.map(i => i.url?.split('/product-images/')[1]).filter(Boolean)
        if (paths.length) await supabase.storage.from('product-images').remove(paths)
      }
      await supabase.from('product_images').delete().eq('product_id', confirmDel.id)
      await supabase.from('products').delete().eq('id', confirmDel.id)
      toast.success('Product deleted')
      setConfirmDel({ open: false, id: null })
      fetchProducts()
    } catch (err) { toast.error('Failed to delete product') }
    finally { setDelLoading(false) }
  }

  const filtered = products.filter(p => {
    const q = search.toLowerCase()
    return (!q || p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q))
      && (!filterStatus || p.status === filterStatus)
      && (!filterCat || p.category_id === filterCat)
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="page-title">Products</h2>
          <p className="page-subtitle">{products.length} total products</p>
        </div>
        <Button icon={Plus} onClick={() => navigate('/products/new')}>Add Product</Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar value={search} onChange={setSearch} placeholder="Search by name or SKU..." className="flex-1 max-w-sm"/>
        <ProductFilters
          filterStatus={filterStatus} setFilterStatus={setFilterStatus}
          filterCat={filterCat} setFilterCat={setFilterCat}
          categories={categories}
        />
      </div>

      {loading
        ? <Loading message="Loading products..."/>
        : <ProductTable
            products={filtered}
            onEdit={p => navigate(`/products/${p.id}/edit`)}
            onView={p => setViewModal({ open: true, product: p })}
            onDelete={id => setConfirmDel({ open: true, id })}
            onToggleFeatured={handleToggleFeatured}
            onToggleStatus={handleToggleStatus}
          />
      }

      {/* View Modal */}
      <Modal isOpen={viewModal.open} onClose={() => setViewModal({ open: false, product: null })} title="Product Details" size="md">
        {viewModal.product && (
          <div className="space-y-4">
            {viewModal.product.product_images?.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {viewModal.product.product_images.map((img, i) => (
                  <img key={i} src={img.url} alt="" className="h-28 w-20 object-cover border border-gray-100 flex-shrink-0"/>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Name', viewModal.product.name],
                ['SKU', viewModal.product.sku],
                ['Category', viewModal.product.categories?.name],
                ['Price', `₹${Number(viewModal.product.price||0).toLocaleString('en-IN')}`],
                ['Discount Price', viewModal.product.discount_price ? `₹${Number(viewModal.product.discount_price).toLocaleString('en-IN')}` : '—'],
                ['Stock', viewModal.product.stock_quantity],
                ['Status', viewModal.product.status],
                ['Featured', viewModal.product.is_featured ? 'Yes' : 'No'],
                ['Sizes', (viewModal.product.sizes||[]).join(', ')||'—'],
                ['Colors', (viewModal.product.colors||[]).join(', ')||'—'],
              ].map(([label, val]) => (
                <div key={label}>
                  <span className="label">{label}</span>
                  <span className="font-medium text-charcoal capitalize">{val||'—'}</span>
                </div>
              ))}
            </div>
            {viewModal.product.description && (
              <div>
                <span className="label">Description</span>
                <p className="text-sm text-charcoal">{viewModal.product.description}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmDel.open}
        onClose={() => setConfirmDel({ open: false, id: null })}
        onConfirm={handleDelete}
        title="Delete Product"
        message="This will permanently delete this product and all its images. Cannot be undone."
        confirmLabel="Delete"
        loading={delLoading}
      />
    </div>
  )
}

export default Products
