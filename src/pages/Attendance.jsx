import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format, parseISO } from 'date-fns'
import { Plus, ChevronDown, ChevronRight, Check, X, Trash2 } from 'lucide-react'

export default function Attendance() {
  const { user, profile } = useAuth()
  const [meetings, setMeetings] = useState([])
  const [members, setMembers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [openMeetings, setOpenMeetings] = useState({})
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', meeting_date: '' })
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [{ data: m }, { data: p }, { data: a }] = await Promise.all([
      supabase.from('meetings').select('*').order('meeting_date', { ascending: false }),
      supabase.from('profiles').select('id, full_name').order('full_name'),
      supabase.from('attendance').select('*'),
    ])
    setMeetings(m ?? [])
    setMembers(p ?? [])
    setAttendance(a ?? [])
    if (m?.length > 0) setOpenMeetings({ [m[0].id]: true })
    setLoading(false)
  }

  async function handleAddMeeting(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('meetings').insert({ ...form, created_by: user.id })
    setForm({ title: '', meeting_date: '' })
    setShowForm(false)
    setSaving(false)
    loadAll()
  }

  async function toggleAttendance(meetingId, memberId, isPresent) {
    if (isPresent) {
      await supabase.from('attendance').delete()
        .eq('meeting_id', meetingId).eq('user_id', memberId)
    } else {
      await supabase.from('attendance').insert({
        meeting_id: meetingId,
        user_id: memberId,
        marked_by: user.id,
      })
    }
    loadAll()
  }

  async function deleteMeeting(id) {
    await supabase.from('attendance').delete().eq('meeting_id', id)
    await supabase.from('meetings').delete().eq('id', id)
    loadAll()
  }

  function getAttendanceRate(memberId) {
    if (meetings.length === 0) return null
    const attended = attendance.filter(a => a.user_id === memberId).length
    return Math.round((attended / meetings.length) * 100)
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
          <p className="text-gray-500 text-sm mt-1">Track who showed up to each meeting</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          Add Meeting
        </button>
      </div>

      {showForm && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">New Meeting</h2>
          <form onSubmit={handleAddMeeting} className="flex gap-3">
            <input
              required
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="e.g. April Forum Meeting"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
            />
            <input
              required
              type="date"
              value={form.meeting_date}
              onChange={e => setForm(p => ({ ...p, meeting_date: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
            />
            <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Adding...' : 'Add'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-2 text-sm text-gray-400 hover:text-gray-600">Cancel</button>
          </form>
        </div>
      )}

      {/* Attendance summary */}
      {meetings.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Overall Attendance</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {members.map(member => {
              const rate = getAttendanceRate(member.id)
              const isMe = member.id === user?.id
              return (
                <div key={member.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-gray-50">
                  <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-semibold text-indigo-700 shrink-0">
                    {member.full_name?.[0] ?? '?'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-gray-700 truncate">
                      {member.full_name}{isMe && <span className="text-gray-400 ml-1">(you)</span>}
                    </div>
                    <div className={`text-xs font-semibold ${rate >= 80 ? 'text-green-600' : rate >= 50 ? 'text-amber-500' : 'text-red-400'}`}>
                      {rate}%
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Meeting list */}
      <div className="space-y-3">
        {meetings.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
            No meetings yet. Add one above.
          </div>
        )}
        {meetings.map(meeting => {
          const isOpen = openMeetings[meeting.id]
          const meetingAttendance = attendance.filter(a => a.meeting_id === meeting.id)
          const presentIds = new Set(meetingAttendance.map(a => a.user_id))
          const count = presentIds.size

          return (
            <div key={meeting.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenMeetings(prev => ({ ...prev, [meeting.id]: !prev[meeting.id] }))}
                className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left"
              >
                {isOpen ? <ChevronDown size={17} className="text-gray-400 shrink-0" /> : <ChevronRight size={17} className="text-gray-400 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <span className="font-semibold text-gray-800">{meeting.title}</span>
                  <span className="text-gray-400 text-sm ml-3">{format(parseISO(meeting.meeting_date), 'MMMM d, yyyy')}</span>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${count === members.length ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {count}/{members.length} attended
                </span>
                {profile?.is_admin && (
                  <button
                    onClick={e => { e.stopPropagation(); deleteMeeting(meeting.id) }}
                    className="ml-2 text-gray-300 hover:text-red-400 transition-colors shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </button>

              {isOpen && (
                <div className="border-t border-gray-100 px-5 py-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {members.map(member => {
                      const isPresent = presentIds.has(member.id)
                      const isMe = member.id === user?.id
                      return (
                        <button
                          key={member.id}
                          onClick={() => toggleAttendance(meeting.id, member.id, isPresent)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                            isPresent
                              ? 'bg-green-50 border-green-200 hover:bg-green-100'
                              : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isPresent ? 'bg-green-200' : 'bg-gray-200'}`}>
                            {isPresent
                              ? <Check size={12} className="text-green-700" />
                              : <X size={12} className="text-gray-400" />
                            }
                          </div>
                          <span className="text-xs font-medium text-gray-700 truncate">
                            {member.full_name}{isMe && <span className="text-gray-400 ml-1">(you)</span>}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
