import React from 'react'

const ProductFilters = ({ filterStatus, setFilterStatus, filterCat, setFilterCat, categories }) => (
  <div className="flex gap-3">
    <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="input-field w-auto">
      <option value="">All Statuses</option>
      <option value="active">Active</option>
      <option value="inactive">Inactive</option>
      <option value="draft">Draft</option>
    </select>
    <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} className="input-field w-auto">
      <option value="">All Categories</option>
      {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  </div>
)

export default ProductFilters
