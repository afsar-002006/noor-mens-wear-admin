import React from 'react'
import { motion } from 'framer-motion'

const StatCard = ({ icon: Icon, label, value, sub, color = 'gold', index = 0 }) => {
  const colorMap = {
    gold:   'bg-[#C6A66B]/10 text-[#C6A66B]',
    green:  'bg-green-50 text-green-600',
    blue:   'bg-blue-50 text-blue-600',
    red:    'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="card hover:shadow-md transition-shadow duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded flex items-center justify-center ${colorMap[color]}`}>
          <Icon size={20}/>
        </div>
      </div>
      <p className="text-xs text-gray-400 tracking-widest uppercase mb-1">{label}</p>
      <p className="text-2xl font-semibold text-black">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </motion.div>
  )
}

export default StatCard
