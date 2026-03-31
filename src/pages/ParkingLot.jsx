import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { Plus, CheckCircle2, Circle, Trash2 } from 'lucide-react'

const CATEGORIES = [
  // Business
  { value: 'strategy',      label: 'Strategy',           group: 'Business', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'operations',    label: 'Operations',         group: 'Business', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'finance',       label: 'Finance',            group: 'Business', color: 'bg-green-50 text-green-700 border-green-200' },
  { value: 'sales',         label: 'Sales & Marketing',  group: 'Business', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'people',        label: 'People & HR',        group: 'Business', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  { value: 'leadership',    label: 'Leadership',         group: 'Business', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { value: 'legal',         label: 'Legal & Compliance', group: 'Business', color: 'bg-red-50 text-red-700 border-red-200' },
  { value: 'technology',    label: 'Technology',         group: 'Business', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { value: 'growth',        label: 'Growth & Scaling',   group: 'Business', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  // Personal
  { value: 'balance',       label: 'Work-Life Balance',  group: 'Personal', color: 'bg-pink-50 text-pink-700 border-pink-200' },
  { value: 'mental_health', label: 'Mental Health',      group: 'Personal', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { value: 'relationships', label: 'Relationships',      group: 'Personal', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'family',        label: 'Family',             group: 'Personal', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' },
  { value: 'health',        label: 'Health & Wellness',  group: 'Personal', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'burnout',       label: 'Burnout',            group: 'Personal', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'purpose',       label: 'Purpose & Meaning',  group: 'Personal', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  { value: 'development',   label: 'Personal Growth',    group: 'Personal', color: 'bg-lime-50 text-lime-700 border-lime-200' },
  { value: 'other',         label: 'Other',              group: 'Other',    color: 'bg-gray-100 text-gray-600 border-gray-200' },
]

function getCat(value) {
  return CATEGORIES.find(c => c.value === value)
}

const empty = { title: '', description: '', category: '' }

export default function ParkingLot() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [categoryFilter, setCategoryFilter] = useState('all')

  useEffect(() => { loadItems() }, [])

  async function loadItems() {
    const { data } = await supabase
      .from('parking_lot')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })
    setItems(data ?? [])
    setLoading(false)
  }

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('parking_lot').insert({ ...form, added_by: user.id, status: 'pending' })
    setForm(empty)
    setShowForm(false)
    setSaving(false)
    loadItems()
  }

  async function toggleStatus(item) {
    await supabase.from('parking_lot').update({ status: item.status === 'pending' ? 'discussed' : 'pending' }).eq('id', item.id)
    loadItems()
  }

  async function handleDelete(id) {
    await supabase.from('parking_lot').delete().eq('id', id)
    loadItems()
  }

  const statusFiltered = items.filter(i => filter === 'all' ? true : i.status === filter)
  const filtered = categoryFilter === 'all' ? statusFiltered : statusFiltered.filter(i => i.category === categoryFilter)
  const pendingCount = items.filter(i => i.status === 'pending').length

  const usedCategories = [...new Set(items.map(i => i.category).filter(Boolean))]

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Parking Lot</h1>
          <p className="text-gray-500 text-sm mt-1">Topics to explore or discuss at a future meeting</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          Add Topic
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Add to Parking Lot</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Topic *</label>
                <input
                  required
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
                  placeholder="What do you want to discuss?"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 bg-white"
                >
                  <option value="">— Select a category —</option>
                  <optgroup label="Business">
                    {CATEGORIES.filter(c => c.group === 'Business').map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Personal">
                    {CATEGORIES.filter(c => c.group === 'Personal').map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Other">
                    <option value="other">Other</option>
                  </optgroup>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Context (optional)</label>
              <textarea
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none"
                placeholder="Brief context or why it's important..."
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Adding...' : 'Add Topic'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setForm(empty) }} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'pending', label: `Pending${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          { key: 'discussed', label: 'Discussed' },
          { key: 'all', label: 'All' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === key ? 'bg-indigo-100 text-indigo-700' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            {label}
          </button>
        ))}
        {usedCategories.length > 0 && (
          <>
            <div className="w-px bg-gray-200 mx-1" />
            <button
              onClick={() => setCategoryFilter('all')}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${categoryFilter === 'all' ? 'bg-gray-200 text-gray-700' : 'text-gray-400 hover:bg-gray-100'}`}
            >
              All Categories
            </button>
            {usedCategories.map(val => {
              const cat = getCat(val)
              if (!cat) return null
              return (
                <button
                  key={val}
                  onClick={() => setCategoryFilter(val)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${categoryFilter === val ? cat.color : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                >
                  {cat.label}
                </button>
              )
            })}
          </>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
          {filter === 'pending' ? 'No pending topics. Add one above.' : 'Nothing here yet.'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(item => {
            const cat = getCat(item.category)
            return (
              <div
                key={item.id}
                className={`bg-white border rounded-xl px-5 py-4 flex items-start gap-4 transition-opacity ${item.status === 'discussed' ? 'border-gray-100 opacity-70' : 'border-gray-200'}`}
              >
                <button
                  onClick={() => toggleStatus(item)}
                  className="shrink-0 mt-0.5 text-gray-400 hover:text-indigo-500 transition-colors"
                  title={item.status === 'pending' ? 'Mark as discussed' : 'Mark as pending'}
                >
                  {item.status === 'discussed'
                    ? <CheckCircle2 size={20} className="text-green-500" />
                    : <Circle size={20} />
                  }
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-medium text-gray-800 ${item.status === 'discussed' ? 'line-through text-gray-400' : ''}`}>
                      {item.title}
                    </span>
                    {cat && (
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${cat.color}`}>
                        {cat.label}
                      </span>
                    )}
                  </div>
                  {item.description && <div className="text-sm text-gray-500 mt-1">{item.description}</div>}
                  <div className="text-xs text-gray-400 mt-1.5">
                    Added by {item.profiles?.full_name ?? 'member'} · {format(new Date(item.created_at), 'MMM d, yyyy')}
                  </div>
                </div>
                {item.added_by === user?.id && (
                  <button onClick={() => handleDelete(item.id)} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
