import React from 'react'
import { Image as Img, Star } from 'lucide-react'

const ProductCard = ({ product, onEdit, onDelete, onView }) => {
  const img = product.product_images?.find(i=>i.is_primary)?.image_url || product.product_images?.[0]?.image_url
  return (
    <div className="card hover:shadow-md transition-shadow group">
      <div className="relative h-48 bg-cream border border-gray-100 mb-3 overflow-hidden">
        {img
          ? <img src={img} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"/>
          : <div className="w-full h-full flex items-center justify-center"><Img size={28} className="text-gray-200"/></div>
        }
        {product.is_featured && (
          <div className="absolute top-2 left-2 bg-[#C6A66B] text-white text-xs px-2 py-0.5 flex items-center gap-1">
            <Star size={9} fill="currentColor"/> Featured
          </div>
        )}
      </div>
      <h3 className="font-semibold text-sm text-charcoal truncate">{product.name}</h3>
      <p className="text-xs text-gray-400 mt-0.5">{product.categories?.name||'No category'}</p>
      <div className="flex items-center justify-between mt-2">
        <span className="font-semibold text-black">₹{Number(product.price||0).toLocaleString('en-IN')}</span>
        <span className={`text-xs font-medium ${product.stock_quantity===0?'text-red-600':product.stock_quantity<10?'text-orange-500':'text-green-600'}`}>
          {product.stock_quantity===0 ? 'Out of stock' : `${product.stock_quantity} in stock`}
        </span>
      </div>
    </div>
  )
}

export default ProductCard
