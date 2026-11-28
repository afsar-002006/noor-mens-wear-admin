import React from 'react'
import { TrendingUp, ShoppingBag, Package, Users, Clock, AlertTriangle } from 'lucide-react'
import StatCard from './StatCard'
import SalesChart from './SalesChart'
import RecentOrders from './RecentOrders'
import TopProducts from './TopProducts'
import { formatCurrency } from '../../utils/formatters'

const DashboardOverview = ({ stats, monthlyData, recentOrders, topProducts, lowStockItems }) => (
  <div className="space-y-6">
    {/* Stats */}
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {[
        { icon: TrendingUp, label: 'Total Revenue', value: formatCurrency(stats.revenue), color: 'gold' },
        { icon: ShoppingBag, label: 'Total Orders',  value: stats.orders,   color: 'blue'   },
        { icon: Package,     label: 'Products',       value: stats.products, color: 'purple' },
        { icon: Users,       label: 'Customers',      value: stats.customers,color: 'green'  },
        { icon: Clock,       label: 'Pending',         value: stats.pending,  color: 'orange' },
        { icon: AlertTriangle,label:'Low Stock',       value: stats.lowStock, color: 'red'   },
      ].map((s, i) => <StatCard key={s.label} {...s} index={i}/>)}
    </div>

    {/* Charts */}
    <SalesChart data={monthlyData}/>

    {/* Bottom row */}
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-2">
        <RecentOrders orders={recentOrders}/>
      </div>
      <div>
        <TopProducts products={topProducts} lowStock={lowStockItems}/>
      </div>
    </div>
  </div>
)

export default DashboardOverview
