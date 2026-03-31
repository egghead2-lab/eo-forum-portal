import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format, isPast, parseISO } from 'date-fns'
import { Trash2, Plus, CalendarDays } from 'lucide-react'

const empty = { title: '', event_date: '', location: '', description: '' }

export default function Events() {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadEvents() }, [])

  async function loadEvents() {
    const { data } = await supabase
      .from('events')
      .select('*, profiles(full_name)')
      .order('event_date', { ascending: true })
    setEvents(data ?? [])
    setLoading(false)
  }

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('events').insert({ ...form, created_by: user.id })
    setForm(empty)
    setShowForm(false)
    setSaving(false)
    loadEvents()
  }

  async function handleDelete(id) {
    await supabase.from('events').delete().eq('id', id)
    loadEvents()
  }

  const upcoming = events.filter(e => !isPast(parseISO(e.event_date + 'T23:59:59')))
  const past = events.filter(e => isPast(parseISO(e.event_date + 'T23:59:59')))

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Events</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          Add Event
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">New Event</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
                  placeholder="Monthly Forum Meeting"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date *</label>
                <input
                  required
                  type="date"
                  value={form.event_date}
                  onChange={e => setForm(p => ({ ...p, event_date: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Location</label>
              <input
                value={form.location}
                onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
                placeholder="Address or virtual link"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
              <textarea
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none"
                placeholder="Any additional details..."
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Event'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setForm(empty) }} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Upcoming */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Upcoming</h2>
        {upcoming.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">No upcoming events yet.</div>
        ) : (
          <div className="space-y-3">
            {upcoming.map(event => (
              <EventCard key={event.id} event={event} onDelete={handleDelete} userId={user?.id} />
            ))}
          </div>
        )}
      </section>

      {/* Past */}
      {past.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Past</h2>
          <div className="space-y-3 opacity-60">
            {past.slice().reverse().map(event => (
              <EventCard key={event.id} event={event} onDelete={handleDelete} userId={user?.id} past />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function EventCard({ event, onDelete, userId, past }) {
  const date = parseISO(event.event_date + 'T00:00:00')
  return (
    <div className={`bg-white border rounded-xl px-5 py-4 flex items-start gap-4 ${past ? 'border-gray-100' : 'border-gray-200'}`}>
      <div className="shrink-0 w-14 text-center">
        <div className="text-xs font-semibold text-indigo-600 uppercase">{format(date, 'MMM')}</div>
        <div className="text-2xl font-bold text-gray-800 leading-none">{format(date, 'd')}</div>
        <div className="text-xs text-gray-400">{format(date, 'yyyy')}</div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-800">{event.title}</div>
        {event.location && <div className="text-sm text-gray-500 mt-0.5">{event.location}</div>}
        {event.description && <div className="text-sm text-gray-500 mt-1">{event.description}</div>}
        <div className="text-xs text-gray-400 mt-1">Added by {event.profiles?.full_name ?? 'member'}</div>
      </div>
      {event.created_by === userId && (
        <button onClick={() => onDelete(event.id)} className="text-gray-300 hover:text-red-400 transition-colors shrink-0">
          <Trash2 size={15} />
        </button>
      )}
    </div>
  )
}
