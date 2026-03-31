import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { CheckCircle, Clock, CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const { user } = useAuth()
  const [members, setMembers] = useState([])
  const [reflections, setReflections] = useState([])
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [loading, setLoading] = useState(true)

  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  const monthLabel = format(now, 'MMMM yyyy')

  useEffect(() => {
    async function load() {
      const [{ data: profiles }, { data: refs }, { data: events }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, avatar_url').order('full_name'),
        supabase.from('reflections').select('user_id').eq('month', currentMonth).eq('year', currentYear),
        supabase.from('events').select('*').gte('event_date', new Date().toISOString().split('T')[0]).order('event_date').limit(3),
      ])
      setMembers(profiles ?? [])
      setReflections(refs ?? [])
      setUpcomingEvents(events ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const submittedIds = new Set(reflections.map(r => r.user_id))
  const submittedCount = members.filter(m => submittedIds.has(m.id)).length
  const total = members.length
  const allDone = submittedCount === total && total > 0

  const mySubmitted = submittedIds.has(user?.id)

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">{monthLabel}</p>
      </div>

      {/* My status */}
      {!mySubmitted && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock size={18} className="text-amber-500" />
            <span className="text-sm font-medium text-amber-800">You haven't submitted your 5% reflection this month.</span>
          </div>
          <Link to="/reflections" className="text-sm font-semibold text-amber-700 hover:text-amber-900 underline underline-offset-2">
            Submit now
          </Link>
        </div>
      )}

      {/* Submission status */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-gray-900">5% Reflections — {monthLabel}</h2>
          <span className={`text-sm font-medium px-3 py-1 rounded-full ${allDone ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
            {submittedCount} / {total} submitted
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-100 rounded-full h-2 mb-6">
          <div
            className="bg-indigo-500 h-2 rounded-full transition-all"
            style={{ width: total > 0 ? `${(submittedCount / total) * 100}%` : '0%' }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {members.map(member => {
            const submitted = submittedIds.has(member.id)
            const isMe = member.id === user?.id
            return (
              <div
                key={member.id}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${
                  submitted ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${
                  submitted ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-600'
                }`}>
                  {member.full_name?.[0] ?? '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-800 truncate">
                    {member.full_name}{isMe && <span className="text-gray-400 text-xs ml-1">(you)</span>}
                  </div>
                  <div className={`text-xs ${submitted ? 'text-green-600' : 'text-gray-400'}`}>
                    {submitted ? 'Submitted' : 'Pending'}
                  </div>
                </div>
                {submitted && <CheckCircle size={16} className="text-green-500 shrink-0" />}
              </div>
            )
          })}
        </div>
      </div>

      {/* Upcoming events */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Upcoming Events</h2>
          <Link to="/events" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">View all</Link>
        </div>
        {upcomingEvents.length === 0 ? (
          <p className="text-sm text-gray-400">No upcoming events. <Link to="/events" className="text-indigo-500 hover:underline">Add one</Link></p>
        ) : (
          <div className="space-y-3">
            {upcomingEvents.map(event => (
              <div key={event.id} className="flex items-start gap-4">
                <div className="shrink-0 w-12 text-center">
                  <div className="text-xs font-semibold text-indigo-600 uppercase">{format(new Date(event.event_date + 'T00:00:00'), 'MMM')}</div>
                  <div className="text-xl font-bold text-gray-800 leading-none">{format(new Date(event.event_date + 'T00:00:00'), 'd')}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-800">{event.title}</div>
                  {event.location && <div className="text-xs text-gray-400 mt-0.5">{event.location}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
