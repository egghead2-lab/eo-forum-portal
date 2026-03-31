import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { ChevronDown, ChevronRight, CheckCircle, Edit2 } from 'lucide-react'
import ReflectionForm from './ReflectionForm'

export default function Reflections() {
  const { user } = useAuth()
  const [view, setView] = useState('status') // 'status' | 'form' | 'archive'
  const [archive, setArchive] = useState([]) // [{year, month, submissions: [...]}]
  const [openMonths, setOpenMonths] = useState({})
  const [openMembers, setOpenMembers] = useState({})
  const [currentSubmission, setCurrentSubmission] = useState(null)
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const [{ data: refs }, { data: profiles }] = await Promise.all([
      supabase.from('reflections').select('*').order('year', { ascending: false }).order('month', { ascending: false }),
      supabase.from('profiles').select('id, full_name'),
    ])

    const myCurrentMonth = refs?.find(r => r.user_id === user?.id && r.month === currentMonth && r.year === currentYear)
    setCurrentSubmission(myCurrentMonth ?? null)

    // Group by year/month
    const grouped = {}
    for (const ref of refs ?? []) {
      const key = `${ref.year}-${ref.month}`
      if (!grouped[key]) grouped[key] = { year: ref.year, month: ref.month, submissions: [] }
      const profile = profiles?.find(p => p.id === ref.user_id)
      grouped[key].submissions.push({ ...ref, profile })
    }

    const sorted = Object.values(grouped).sort((a, b) =>
      b.year !== a.year ? b.year - a.year : b.month - a.month
    )
    setArchive(sorted)

    // Open current month by default
    const currentKey = `${currentYear}-${currentMonth}`
    setOpenMonths({ [currentKey]: true })
    setLoading(false)
  }

  function toggleMonth(key) {
    setOpenMonths(prev => ({ ...prev, [key]: !prev[key] }))
  }

  function toggleMember(key) {
    setOpenMembers(prev => ({ ...prev, [key]: !prev[key] }))
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  if (view === 'form') {
    return <ReflectionForm existing={currentSubmission} onSave={() => { setView('status'); loadData() }} onCancel={() => setView('status')} />
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">5% Reflections</h1>
          <p className="text-gray-500 text-sm mt-1">Monthly check-ins for {format(now, 'MMMM yyyy')}</p>
        </div>
        <button
          onClick={() => setView('form')}
          className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          {currentSubmission ? 'Edit My Reflection' : '+ Submit Reflection'}
        </button>
      </div>

      {/* Archive */}
      <div className="space-y-3">
        {archive.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
            No reflections submitted yet. Be the first!
          </div>
        )}
        {archive.map(({ year, month, submissions }) => {
          const key = `${year}-${month}`
          const monthName = format(new Date(year, month - 1, 1), 'MMMM yyyy')
          const isOpen = openMonths[key]

          return (
            <div key={key} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => toggleMonth(key)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isOpen ? <ChevronDown size={17} className="text-gray-400" /> : <ChevronRight size={17} className="text-gray-400" />}
                  <span className="font-semibold text-gray-800">{monthName}</span>
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{submissions.length} submission{submissions.length !== 1 ? 's' : ''}</span>
                </div>
                {month === currentMonth && year === currentYear && (
                  <span className="text-xs font-semibold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">Current</span>
                )}
              </button>

              {isOpen && (
                <div className="border-t border-gray-100 divide-y divide-gray-100">
                  {submissions.map(sub => {
                    const memberKey = `${key}-${sub.user_id}`
                    const isExpanded = openMembers[memberKey]
                    const isMe = sub.user_id === user?.id

                    return (
                      <div key={sub.id}>
                        <button
                          onClick={() => toggleMember(memberKey)}
                          className="w-full flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors text-left"
                        >
                          {isExpanded ? <ChevronDown size={15} className="text-gray-400 shrink-0" /> : <ChevronRight size={15} className="text-gray-400 shrink-0" />}
                          <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-700 shrink-0">
                            {sub.profile?.full_name?.[0] ?? '?'}
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {sub.profile?.full_name ?? 'Unknown'}
                            {isMe && <span className="text-gray-400 text-xs ml-1">(you)</span>}
                          </span>
                          <CheckCircle size={14} className="text-green-500 ml-auto shrink-0" />
                          {isMe && (
                            <button
                              onClick={e => { e.stopPropagation(); setView('form') }}
                              className="ml-2 text-gray-400 hover:text-gray-600"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                        </button>

                        {isExpanded && (
                          <div className="px-6 pb-6 pt-2 bg-gray-50">
                            <ReflectionReadOnly reflection={sub} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ReflectionReadOnly({ reflection: r }) {
  const categories = [
    { key: 'work', label: 'Work', color: 'text-blue-600' },
    { key: 'family', label: 'Family', color: 'text-pink-600' },
    { key: 'personal', label: 'Personal', color: 'text-teal-600' },
  ]

  return (
    <div className="space-y-5">
      {/* Main table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white border-b border-gray-200">
              <th className="w-20 px-4 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide"></th>
              <th className="px-4 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">How I'm Feeling</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">What Caused These Feelings</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-500 text-xs uppercase tracking-wide">Significance (5%)</th>
            </tr>
          </thead>
          <tbody>
            {categories.map(({ key, label, color }) => (
              <tr key={key} className="border-b border-gray-100 last:border-0">
                <td className={`px-4 py-4 font-bold text-sm ${color}`}>{label}</td>
                <td className="px-4 py-4 text-gray-700 align-top">
                  {r[`${key}_feelings`]?.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {r[`${key}_feelings`].map((f, i) => (
                        <span key={i} className="bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full">{f}</span>
                      ))}
                    </div>
                  ) : <span className="text-gray-300">—</span>}
                </td>
                <td className="px-4 py-4 text-gray-700 align-top">{r[`${key}_cause`] || <span className="text-gray-300">—</span>}</td>
                <td className="px-4 py-4 text-gray-700 align-top">{r[`${key}_significance`] || <span className="text-gray-300">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Additional fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {r.future_outlook && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Next 30–60 Days</div>
            <p className="text-sm text-gray-700">{r.future_outlook}</p>
          </div>
        )}
        {r.parking_lot_topics && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Deep Dive Parking Lot</div>
            <p className="text-sm text-gray-700">{r.parking_lot_topics}</p>
          </div>
        )}
        {r.exploration_topics && (
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Topics to Explore</div>
            <p className="text-sm text-gray-700">{r.exploration_topics}</p>
          </div>
        )}
      </div>
    </div>
  )
}
