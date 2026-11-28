import React from 'react'
import { Search, X } from 'lucide-react'

const SearchBar = ({ value, onChange, placeholder = 'Search...', className = '' }) => (
  <div className={`relative ${className}`}>
    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="pl-9 pr-9 py-2.5 border border-gray-200 text-sm text-charcoal placeholder-gray-400 focus:outline-none focus:border-[#C6A66B] focus:ring-1 focus:ring-[#C6A66B] w-full bg-white transition-all"
    />
    {value && (
      <button onClick={() => onChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-charcoal">
        <X size={13}/>
      </button>
    )}
  </div>
)

export default SearchBar
