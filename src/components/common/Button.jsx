import React from 'react'

const Button = ({
  children, variant = 'primary', size = 'md', loading = false,
  disabled = false, onClick, type = 'button', className = '', icon: Icon, ...props
}) => {
  const base = 'inline-flex items-center justify-center gap-2 font-medium tracking-wider uppercase transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-1'
  const variants = {
    primary:   'bg-[#111111] text-white hover:bg-[#292929] focus:ring-[#111111]',
    secondary: 'border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white focus:ring-[#111111]',
    gold:      'bg-[#C6A66B] text-white hover:bg-[#A88A52] focus:ring-[#C6A66B]',
    danger:    'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600',
    ghost:     'text-charcoal hover:bg-cream focus:ring-gray-200',
    outline:   'border border-gray-200 text-charcoal hover:border-[#111111] hover:text-black focus:ring-gray-200',
  }
  const sizes = { sm: 'px-4 py-1.5 text-xs', md: 'px-6 py-2.5 text-sm', lg: 'px-8 py-3 text-sm' }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading
        ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"/>
        : Icon ? <Icon size={15}/> : null}
      {children}
    </button>
  )
}

export default Button
