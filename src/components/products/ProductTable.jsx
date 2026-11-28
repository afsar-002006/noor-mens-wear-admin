import React from 'react'
import { Edit2, Trash2, Eye, EyeOff, Image as Img, Star } from 'lucide-react'

const statusBadge = {
  active:   'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100',
  inactive: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
  draft:    'bg-yellow-50 text-yellow-700 border border-yellow-200 hover:bg-yellow-100',
}

const ProductTable = ({ products = [], onEdit, onView, onDelete, onToggleFeatured, onToggleStatus }) => (
  <div className="space-y-3">
    {/* Mobile Card View (No Horizontal Swiping) */}
    <div className="md:hidden space-y-3">
      {products.length === 0 ? (
        <div className="bg-white border border-gray-100 py-14 text-center text-sm text-gray-400 tracking-wider uppercase">
          No products found
        </div>
      ) : (
        products.map(p => {
          const img = p.product_images?.find(i => i.is_primary)?.url || p.product_images?.[0]?.url
          return (
            <div key={p.id} className="bg-white border border-gray-100 p-4 space-y-3 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-16 h-20 bg-cream border border-gray-100 flex-shrink-0 overflow-hidden">
                  {img
                    ? <img src={img} alt={p.name} className="w-full h-full object-cover"/>
                    : <div className="w-full h-full flex items-center justify-center"><Img size={16} className="text-gray-300"/></div>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-charcoal leading-snug">{p.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{p.categories?.name || 'Uncategorized'}{p.sku ? ` · ${p.sku}` : ''}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-base font-bold text-black">₹{Number(p.price || 0).toLocaleString('en-IN')}</span>
                    <span className={`text-xs font-semibold ${p.stock_quantity === 0 ? 'text-red-600' : p.stock_quantity < 10 ? 'text-orange-500' : 'text-green-600'}`}>
                      Stock: {p.stock_quantity}
                    </span>
                  </div>
                </div>
              </div>

              {p.sizes?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {p.sizes.map(s => (
                    <span key={s} className="px-2 py-0.5 text-[11px] font-semibold bg-cream border border-gray-200 text-charcoal">{s}</span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => onToggleFeatured?.(p)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold uppercase tracking-wider rounded transition-colors ${
                    p.is_featured
                      ? 'bg-amber-50 text-[#A88A52] border border-[#C6A66B]/40'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <Star size={12} fill={p.is_featured ? 'currentColor' : 'none'}/>
                  {p.is_featured ? 'New Arrival' : 'Standard'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStatus?.(p)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold rounded capitalize transition-colors ${statusBadge[p.status] || statusBadge.inactive}`}
                >
                  {p.status === 'active' ? <Eye size={13}/> : <EyeOff size={13}/>}
                  {p.status === 'active' ? 'Active' : p.status === 'inactive' ? 'Hidden' : p.status}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => onView(p)} className="flex items-center justify-center gap-1.5 py-2 bg-cream text-xs font-medium text-charcoal rounded">
                  <Eye size={13}/> View
                </button>
                <button onClick={() => onEdit(p)} className="flex items-center justify-center gap-1.5 py-2 bg-cream text-xs font-medium text-[#A88A52] rounded">
                  <Edit2 size={13}/> Edit
                </button>
                <button onClick={() => onDelete(p.id)} className="flex items-center justify-center gap-1.5 py-2 bg-red-50 text-xs font-medium text-red-600 rounded">
                  <Trash2 size={13}/> Delete
                </button>
              </div>
            </div>
          )
        })
      )}
    </div>

    {/* Desktop Table View */}
    <div className="hidden md:block bg-white border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <thead>
            <tr>{['Product','Category','Price','Sizes','Stock','New Arrival','Status','Actions'].map(h=><th key={h} className="table-header">{h}</th>)}</tr>
          </thead>
          <tbody>
            {products.length===0
              ? <tr><td colSpan={8} className="text-center py-16 text-sm text-gray-400 tracking-wider uppercase">No products found</td></tr>
              : products.map(p => {
                const img = p.product_images?.find(i=>i.is_primary)?.url || p.product_images?.[0]?.url
                return (
                  <tr key={p.id} className="hover:bg-cream/50 transition-colors">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-cream border border-gray-100 flex-shrink-0 overflow-hidden">
                          {img ? <img src={img} alt={p.name} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center"><Img size={14} className="text-gray-300"/></div>}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-charcoal">{p.name}</p>
                          {p.sku && <p className="font-mono text-[11px] text-gray-400">{p.sku}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell text-xs text-gray-500">{p.categories?.name||'—'}</td>
                    <td className="table-cell">
                      <p className="text-sm font-semibold">₹{Number(p.price||0).toLocaleString('en-IN')}</p>
                      {p.discount_price && <p className="text-xs text-gray-400 line-through">₹{Number(p.discount_price).toLocaleString('en-IN')}</p>}
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1 max-w-[140px]">
                        {p.sizes?.length > 0
                          ? p.sizes.map(s => <span key={s} className="px-1.5 py-0.5 text-[10px] font-semibold bg-cream border border-gray-200 text-charcoal">{s}</span>)
                          : <span className="text-xs text-gray-400">—</span>
                        }
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`font-semibold text-sm ${p.stock_quantity===0?'text-red-600':p.stock_quantity<10?'text-orange-500':'text-green-600'}`}>
                        {p.stock_quantity}
                      </span>
                    </td>
                    <td className="table-cell">
                      <button
                        type="button"
                        onClick={() => onToggleFeatured?.(p)}
                        title="Toggle New Arrival"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded transition-colors ${
                          p.is_featured
                            ? 'bg-amber-50 text-[#A88A52] border border-[#C6A66B]/40 hover:bg-amber-100'
                            : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                        }`}
                      >
                        <Star size={10} fill={p.is_featured ? 'currentColor' : 'none'}/>
                        {p.is_featured ? 'Yes' : 'No'}
                      </button>
                    </td>
                    <td className="table-cell">
                      <button
                        type="button"
                        onClick={() => onToggleStatus?.(p)}
                        title="Toggle Active / Hidden"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors ${statusBadge[p.status]||statusBadge.inactive}`}
                      >
                        {p.status === 'active' ? <Eye size={11}/> : <EyeOff size={11}/>}
                        {p.status === 'active' ? 'Active' : p.status === 'inactive' ? 'Hidden' : p.status}
                      </button>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <button onClick={() => onView(p)} className="p-1.5 hover:bg-cream rounded text-gray-500 hover:text-charcoal transition-colors" title="View"><Eye size={14}/></button>
                        <button onClick={() => onEdit(p)} className="p-1.5 hover:bg-cream rounded text-gray-500 hover:text-[#C6A66B] transition-colors" title="Edit"><Edit2 size={14}/></button>
                        <button onClick={() => onDelete(p.id)} className="p-1.5 hover:bg-red-50 rounded text-gray-500 hover:text-red-600 transition-colors" title="Delete"><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                )
              })
            }
          </tbody>
        </table>
      </div>
    </div>
  </div>
)

export default ProductTable
