// Date formatters
export const formatCurrency = (amount) => {
  if (amount == null) return '₹0'
  return `₹${Number(amount).toLocaleString('en-IN')}`
}

export const formatDate = (date) => {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  })
}

export const formatDateTime = (date) => {
  if (!date) return '—'
  return new Date(date).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

export const formatNumber = (n) => {
  if (n == null) return '0'
  return Number(n).toLocaleString('en-IN')
}

// Status badge class
export const statusClass = {
  pending:    'bg-yellow-50 text-yellow-700 border border-yellow-200',
  confirmed:  'bg-blue-50 text-blue-700 border border-blue-200',
  processing: 'bg-purple-50 text-purple-700 border border-purple-200',
  shipped:    'bg-indigo-50 text-indigo-700 border border-indigo-200',
  delivered:  'bg-green-50 text-green-700 border border-green-200',
  cancelled:  'bg-red-50 text-red-700 border border-red-200',
}

export const getStatusClass = (status) =>
  `inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded capitalize ${statusClass[status] || 'bg-gray-50 text-gray-600 border border-gray-200'}`
