'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

interface CategoryDatum {
  category: string
  count: number
}

interface StatusDatum {
  status: string
  count: number
}

interface Props {
  categoryData: CategoryDatum[]
  statusData: StatusDatum[]
}

const CATEGORY_COLORS = ['#003364', '#48626E', '#572500', '#3B6E5E', '#6E3B3B']

const STATUS_COLORS: Record<string, string> = {
  Open: '#003364',
  'In Progress': '#B45309',
  Resolved: '#15803D',
  Closed: '#6B7280',
}

export default function AnalyticsCharts({ categoryData, statusData }: Props) {
  const empty = (
    <div className="h-52 flex items-center justify-center text-on-surface-variant text-sm">
      No data yet
    </div>
  )

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Issues by Category */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
        <h3 className="font-bold text-base font-manrope mb-4 text-on-surface">
          Issues by Category
        </h3>
        {categoryData.length === 0 ? empty : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={categoryData} margin={{ top: 4, right: 4, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Issues by Status */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm">
        <h3 className="font-bold text-base font-manrope mb-4 text-on-surface">
          Issues by Status
        </h3>
        {statusData.length === 0 ? empty : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={statusData} margin={{ top: 4, right: 4, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="status" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {statusData.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] ?? '#003364'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
