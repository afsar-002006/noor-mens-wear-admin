import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ArrowLeft } from 'lucide-react'
import Button from '../components/common/Button'
import ProductForm from '../components/products/ProductForm'
import Loading from '../components/common/Loading'
import toast from 'react-hot-toast'

const AddProduct = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const [product, setProduct] = useState(null)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isEdit)

  useEffect(() => {
    fetchCategories()
    if (isEdit) fetchProduct()
  }, [id])

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('id, name').eq('is_active', true).order('name')
    setCategories(data||[])
  }

  const fetchProduct = async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*, product_images(id, url, is_primary)')
      .eq('id', id)
      .single()
    if (error) { toast.error('Product not found'); navigate('/products') }
    else { setProduct(data); setLoading(false) }
  }

  if (loading) return <Loading message="Loading product..."/>

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/products')} className="p-2 hover:bg-white rounded transition-colors text-gray-500 hover:text-charcoal">
          <ArrowLeft size={18}/>
        </button>
        <div>
          <h2 className="page-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
          <p className="page-subtitle">{isEdit ? 'Update product information' : 'Create a new product listing'}</p>
        </div>
      </div>

      <div className="card">
        <ProductForm
          product={product}
          categories={categories}
          onSuccess={() => { toast.success(isEdit ? 'Product updated!' : 'Product created!'); navigate('/products') }}
        />
      </div>
    </div>
  )
}

export default AddProduct
