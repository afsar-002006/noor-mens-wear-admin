import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const DataTable = ({ columns = [], data = [], loading = false, emptyMessage = 'No records found', pagination, onPageChange }) => (
  <div className="bg-white border border-gray-100 overflow-hidden">
    {/* Mobile Card View (No Horizontal Swiping) */}
    <div className="md:hidden divide-y divide-gray-100">
      {loading ? (
        [...Array(4)].map((_, i) => (
          <div key={i} className="p-4 space-y-2 animate-pulse">
            <div className="h-4 bg-gray-100 rounded w-1/2"/>
            <div className="h-3 bg-gray-100 rounded w-3/4"/>
          </div>
        ))
      ) : data.length === 0 ? (
        <div className="text-center py-14 text-sm text-gray-400 tracking-wider uppercase">{emptyMessage}</div>
      ) : (
        data.map((row, idx) => (
          <div key={row.id || idx} className="p-4 space-y-2.5">
            {columns.map(col => {
              const val = col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')
              return (
                <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                  {col.label && (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 shrink-0 pt-0.5">
                      {col.label}
                    </span>
                  )}
                  <div className={col.label ? 'text-right text-charcoal' : 'w-full'}>
                    {val}
                  </div>
                </div>
              )
            })}
          </div>
        ))
      )}
    </div>

    {/* Desktop Table View */}
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full min-w-[600px]">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} className="table-header" style={{ width: col.width }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading
            ? [...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map(col => (
                  <td key={col.key} className="table-cell">
                    <div className="h-4 bg-gray-100 rounded animate-pulse w-3/4"/>
                  </td>
                ))}
              </tr>
            ))
            : data.length === 0
              ? <tr><td colSpan={columns.length} className="text-center py-16 text-sm text-gray-400 tracking-wider uppercase">{emptyMessage}</td></tr>
              : data.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-cream/50 transition-colors">
                  {columns.map(col => (
                    <td key={col.key} className="table-cell">
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))
          }
        </tbody>
      </table>
    </div>

    {pagination && (
      <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-white">
        <p className="text-xs text-gray-500">
          {pagination.total === 0 ? 'No results' : `${pagination.from}–${pagination.to} of ${pagination.total}`}
        </p>
        <div className="flex items-center gap-2">
          <button onClick={() => onPageChange(pagination.page - 1)} disabled={pagination.page <= 1}
            className="p-2 border border-gray-200 disabled:opacity-40 hover:border-[#C6A66B] transition-colors rounded">
            <ChevronLeft size={14}/>
          </button>
          <span className="text-xs text-charcoal px-2 font-medium">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button onClick={() => onPageChange(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages}
            className="p-2 border border-gray-200 disabled:opacity-40 hover:border-[#C6A66B] transition-colors rounded">
            <ChevronRight size={14}/>
          </button>
        </div>
      </div>
    )}
  </div>
)

export default DataTable
