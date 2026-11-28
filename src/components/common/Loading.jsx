import React from 'react'

const Loading = ({ fullScreen = false, message = 'Loading...' }) => {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-cream flex flex-col items-center justify-center z-50">
        <div className="text-center">
          <span className="font-display text-3xl font-semibold tracking-[0.3em] text-black block mb-6">NOOR</span>
          <div className="w-8 h-8 border-2 border-[#C6A66B] border-t-transparent rounded-full animate-spin mx-auto mb-4"/>
          <p className="text-sm text-gray-500 tracking-wider uppercase">{message}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center justify-center py-20">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-[#C6A66B] border-t-transparent rounded-full animate-spin mx-auto mb-4"/>
        <p className="text-sm text-gray-400 tracking-wider uppercase">{message}</p>
      </div>
    </div>
  )
}

export default Loading
