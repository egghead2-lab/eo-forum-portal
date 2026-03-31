import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { Plus, Trash2, Edit2, Check, X, MapPin, Plane, Bed, Calendar, StickyNote } from 'lucide-react'

const ACTIVITY_CATEGORIES = [
  { key: 'activity', label: 'Activities', icon: Calendar, color: 'bg-purple-50 border-purple-200 text-purple-700' },
  { key: 'travel', label: 'Travel', icon: Plane, color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { key: 'lodging', label: 'Lodging', icon: Bed, color: 'bg-amber-50 border-amber-200 text-amber-700' },
  { key: 'note', label: 'Notes', icon: StickyNote, color: 'bg-gray-50 border-gray-200 text-gray-600' },
]

export default function Retreat() {
  const { user } = useAuth()
  const [info, setInfo] = useState(null)
  const [items, setItems] = useState([])
  const [editingInfo, setEditingInfo] = useState(false)
  const [infoForm, setInfoForm] = useState({ destination: '', start_date: '', end_date: '', lodging_name: '', lodging_address: '', lodging_notes: '', travel_notes: '' })
  const [showAddItem, setShowAddItem] = useState(false)
  const [itemForm, setItemForm] = useState({ category: 'activity', title: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [{ data: infoData }, { data: itemData }] = await Promise.all([
      supabase.from('retreat_info').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('retreat_items').select('*, profiles(full_name)').order('created_at', { ascending: true }),
    ])
    setInfo(infoData)
    if (infoData) {
      setInfoForm({
        destination: infoData.destination ?? '',
        start_date: infoData.start_date ?? '',
        end_date: infoData.end_date ?? '',
        lodging_name: infoData.lodging_name ?? '',
        lodging_address: infoData.lodging_address ?? '',
        lodging_notes: infoData.lodging_notes ?? '',
        travel_notes: infoData.travel_notes ?? '',
      })
    }
    setItems(itemData ?? [])
    setLoading(false)
  }

  async function saveInfo() {
    setSaving(true)
    const payload = { ...infoForm, updated_by: user.id, updated_at: new Date().toISOString() }
    if (info) {
      await supabase.from('retreat_info').update(payload).eq('id', info.id)
    } else {
      await supabase.from('retreat_info').insert(payload)
    }
    setSaving(false)
    setEditingInfo(false)
    loadAll()
  }

  async function handleAddItem(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('retreat_items').insert({ ...itemForm, added_by: user.id })
    setItemForm({ category: 'activity', title: '', description: '' })
    setShowAddItem(false)
    setSaving(false)
    loadAll()
  }

  async function deleteItem(id) {
    await supabase.from('retreat_items').delete().eq('id', id)
    loadAll()
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Retreat Planning</h1>
          <p className="text-gray-500 text-sm mt-1">Shared planning board for the group retreat</p>
        </div>
        <button
          onClick={() => setShowAddItem(!showAddItem)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          Add Item
        </button>
      </div>

      {/* Retreat info card */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MapPin size={17} className="text-indigo-500" />
            <h2 className="text-base font-semibold text-gray-800">Retreat Details</h2>
          </div>
          {!editingInfo ? (
            <button onClick={() => setEditingInfo(true)} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600">
              <Edit2 size={14} />
              Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button onClick={saveInfo} disabled={saving} className="flex items-center gap-1.5 text-sm text-green-600 hover:text-green-800">
                <Check size={14} />
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={() => setEditingInfo(false)} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600">
                <X size={14} />
                Cancel
              </button>
            </div>
          )}
        </div>

        {!editingInfo ? (
          info ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              {info.destination && (
                <div>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Destination</div>
                  <div className="text-gray-800 font-medium">{info.destination}</div>
                </div>
              )}
              {(info.start_date || info.end_date) && (
                <div>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Dates</div>
                  <div className="text-gray-800">
                    {info.start_date && format(new Date(info.start_date + 'T00:00:00'), 'MMM d')}
                    {info.start_date && info.end_date && ' – '}
                    {info.end_date && format(new Date(info.end_date + 'T00:00:00'), 'MMM d, yyyy')}
                  </div>
                </div>
              )}
              {info.lodging_name && (
                <div>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Lodging</div>
                  <div className="text-gray-800">{info.lodging_name}</div>
                  {info.lodging_address && <div className="text-gray-500 text-xs">{info.lodging_address}</div>}
                  {info.lodging_notes && <div className="text-gray-500 text-xs mt-0.5">{info.lodging_notes}</div>}
                </div>
              )}
              {info.travel_notes && (
                <div className="col-span-2">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Travel Info</div>
                  <div className="text-gray-700 whitespace-pre-wrap">{info.travel_notes}</div>
                </div>
              )}
              {!info.destination && !info.start_date && !info.lodging_name && (
                <div className="col-span-3 text-gray-400 text-sm">No details added yet. Click Edit to fill them in.</div>
              )}
            </div>
          ) : (
            <div className="text-gray-400 text-sm">No retreat details yet. Click Edit to add them.</div>
          )
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Destination</label>
              <input value={infoForm.destination} onChange={e => setInfoForm(p => ({ ...p, destination: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" placeholder="City, State or Venue" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
                <input type="date" value={infoForm.start_date} onChange={e => setInfoForm(p => ({ ...p, start_date: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">End Date</label>
                <input type="date" value={infoForm.end_date} onChange={e => setInfoForm(p => ({ ...p, end_date: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Lodging Name</label>
              <input value={infoForm.lodging_name} onChange={e => setInfoForm(p => ({ ...p, lodging_name: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" placeholder="Hotel / Airbnb / etc." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Lodging Address</label>
              <input value={infoForm.lodging_address} onChange={e => setInfoForm(p => ({ ...p, lodging_address: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" placeholder="123 Main St..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Lodging Notes</label>
              <textarea value={infoForm.lodging_notes} onChange={e => setInfoForm(p => ({ ...p, lodging_notes: e.target.value }))} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none" placeholder="Check-in info, parking, etc." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Travel Info</label>
              <textarea value={infoForm.travel_notes} onChange={e => setInfoForm(p => ({ ...p, travel_notes: e.target.value }))} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none" placeholder="Flight info, driving directions, etc." />
            </div>
          </div>
        )}
      </div>

      {/* Add item form */}
      {showAddItem && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Add to Retreat Board</h2>
          <form onSubmit={handleAddItem} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">Category</label>
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_CATEGORIES.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setItemForm(p => ({ ...p, category: key }))}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      itemForm.category === key ? 'bg-indigo-100 border-indigo-300 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Title *</label>
              <input required value={itemForm.title} onChange={e => setItemForm(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400" placeholder="e.g. Wine tasting tour, Book flights, etc." />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Details (optional)</label>
              <textarea value={itemForm.description} onChange={e => setItemForm(p => ({ ...p, description: e.target.value }))} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none" placeholder="Links, notes, cost estimates..." />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Adding...' : 'Add Item'}
              </button>
              <button type="button" onClick={() => setShowAddItem(false)} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Items grouped by category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ACTIVITY_CATEGORIES.map(({ key, label, icon: Icon, color }) => {
          const catItems = items.filter(i => i.category === key)
          return (
            <div key={key} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className={`px-5 py-3 border-b border-gray-100 flex items-center gap-2`}>
                <Icon size={15} className="text-gray-500" />
                <span className="text-sm font-semibold text-gray-700">{label}</span>
                {catItems.length > 0 && <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full ml-auto">{catItems.length}</span>}
              </div>
              <div className="divide-y divide-gray-100">
                {catItems.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-gray-300">Nothing added yet.</div>
                ) : (
                  catItems.map(item => (
                    <div key={item.id} className="px-5 py-3 flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-800">{item.title}</div>
                        {item.description && <div className="text-xs text-gray-500 mt-0.5">{item.description}</div>}
                        <div className="text-xs text-gray-400 mt-1">
                          {item.profiles?.full_name ?? 'Member'} · {format(new Date(item.created_at), 'MMM d')}
                        </div>
                      </div>
                      {item.added_by === user?.id && (
                        <button onClick={() => deleteItem(item.id)} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
