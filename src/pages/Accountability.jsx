import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { Plus, ChevronDown, ChevronRight, CheckCircle2, Circle, Pause, Trash2, MessageSquarePlus } from 'lucide-react'

const STATUS_STYLES = {
  active: 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-green-50 text-green-700 border-green-200',
  paused: 'bg-gray-50 text-gray-500 border-gray-200',
}

const STATUS_LABELS = { active: 'Active', completed: 'Completed', paused: 'Paused' }

const emptyGoal = { goal: '', target_date: '' }

export default function Accountability() {
  const { user } = useAuth()
  const [members, setMembers] = useState([])
  const [goals, setGoals] = useState([])
  const [updates, setUpdates] = useState([])
  const [openMembers, setOpenMembers] = useState({})
  const [openGoals, setOpenGoals] = useState({})
  const [showAddGoal, setShowAddGoal] = useState(false)
  const [goalForm, setGoalForm] = useState(emptyGoal)
  const [updateInputs, setUpdateInputs] = useState({})
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [{ data: profiles }, { data: goalData }, { data: updateData }] = await Promise.all([
      supabase.from('profiles').select('id, full_name').order('full_name'),
      supabase.from('accountability_goals').select('*').order('created_at', { ascending: false }),
      supabase.from('goal_updates').select('*').order('created_at', { ascending: true }),
    ])
    setMembers(profiles ?? [])
    setGoals(goalData ?? [])
    setUpdates(updateData ?? [])
    // Open current user by default
    if (user?.id) setOpenMembers({ [user.id]: true })
    setLoading(false)
  }

  async function handleAddGoal(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('accountability_goals').insert({ ...goalForm, user_id: user.id, status: 'active' })
    setGoalForm(emptyGoal)
    setShowAddGoal(false)
    setSaving(false)
    loadAll()
  }

  async function setGoalStatus(goalId, status) {
    await supabase.from('accountability_goals').update({ status }).eq('id', goalId)
    loadAll()
  }

  async function deleteGoal(goalId) {
    await supabase.from('goal_updates').delete().eq('goal_id', goalId)
    await supabase.from('accountability_goals').delete().eq('id', goalId)
    loadAll()
  }

  async function addUpdate(goalId) {
    const text = updateInputs[goalId]?.trim()
    if (!text) return
    await supabase.from('goal_updates').insert({ goal_id: goalId, update_text: text })
    setUpdateInputs(prev => ({ ...prev, [goalId]: '' }))
    loadAll()
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Accountability Goals</h1>
          <p className="text-gray-500 text-sm mt-1">Track goals and progress for each member</p>
        </div>
        <button
          onClick={() => setShowAddGoal(!showAddGoal)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={16} />
          Add My Goal
        </button>
      </div>

      {showAddGoal && (
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">New Goal</h2>
          <form onSubmit={handleAddGoal} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Goal *</label>
              <textarea
                required
                value={goalForm.goal}
                onChange={e => setGoalForm(p => ({ ...p, goal: e.target.value }))}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 resize-none"
                placeholder="What do you want to accomplish?"
              />
            </div>
            <div className="w-48">
              <label className="block text-xs font-medium text-gray-600 mb-1">Target Date (optional)</label>
              <input
                type="date"
                value={goalForm.target_date}
                onChange={e => setGoalForm(p => ({ ...p, target_date: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Goal'}
              </button>
              <button type="button" onClick={() => { setShowAddGoal(false); setGoalForm(emptyGoal) }} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Members list */}
      <div className="space-y-3">
        {members.map(member => {
          const memberGoals = goals.filter(g => g.user_id === member.id)
          const isOpen = openMembers[member.id]
          const isMe = member.id === user?.id

          return (
            <div key={member.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenMembers(prev => ({ ...prev, [member.id]: !prev[member.id] }))}
                className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors"
              >
                {isOpen ? <ChevronDown size={17} className="text-gray-400" /> : <ChevronRight size={17} className="text-gray-400" />}
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-semibold text-indigo-700 shrink-0">
                  {member.full_name?.[0] ?? '?'}
                </div>
                <span className="font-semibold text-gray-800">
                  {member.full_name}{isMe && <span className="text-gray-400 text-xs font-normal ml-1">(you)</span>}
                </span>
                <div className="ml-auto flex gap-2">
                  {['active', 'completed', 'paused'].map(s => {
                    const count = memberGoals.filter(g => g.status === s).length
                    if (!count) return null
                    return (
                      <span key={s} className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_STYLES[s]}`}>
                        {count} {s}
                      </span>
                    )
                  })}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-gray-100">
                  {memberGoals.length === 0 ? (
                    <div className="px-5 py-4 text-sm text-gray-400">
                      No goals yet.{isMe && <button onClick={() => setShowAddGoal(true)} className="ml-1 text-indigo-500 hover:underline">Add one</button>}
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {memberGoals.map(goal => {
                        const goalUpdates = updates.filter(u => u.goal_id === goal.id)
                        const isGoalOpen = openGoals[goal.id]
                        const canEdit = goal.user_id === user?.id

                        return (
                          <div key={goal.id} className="px-5 py-4">
                            <div className="flex items-start gap-3">
                              <div className="shrink-0 mt-0.5">
                                {goal.status === 'completed' ? (
                                  <CheckCircle2 size={18} className="text-green-500" />
                                ) : goal.status === 'paused' ? (
                                  <Pause size={18} className="text-gray-400" />
                                ) : (
                                  <Circle size={18} className="text-blue-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className={`text-sm font-medium ${goal.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                                  {goal.goal}
                                </div>
                                <div className="flex items-center gap-3 mt-1">
                                  {goal.target_date && (
                                    <span className="text-xs text-gray-400">
                                      Due {format(new Date(goal.target_date + 'T00:00:00'), 'MMM d, yyyy')}
                                    </span>
                                  )}
                                  {goalUpdates.length > 0 && (
                                    <button
                                      onClick={() => setOpenGoals(prev => ({ ...prev, [goal.id]: !prev[goal.id] }))}
                                      className="text-xs text-indigo-500 hover:underline flex items-center gap-1"
                                    >
                                      {isGoalOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                      {goalUpdates.length} update{goalUpdates.length !== 1 ? 's' : ''}
                                    </button>
                                  )}
                                </div>

                                {/* Updates */}
                                {isGoalOpen && goalUpdates.length > 0 && (
                                  <div className="mt-3 space-y-2 pl-2 border-l-2 border-gray-100">
                                    {goalUpdates.map(u => (
                                      <div key={u.id} className="text-xs text-gray-600">
                                        <span className="text-gray-400">{format(new Date(u.created_at), 'MMM d')} — </span>
                                        {u.update_text}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {/* Add update / actions for own goals */}
                                {canEdit && (
                                  <div className="mt-3 flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={updateInputs[goal.id] ?? ''}
                                      onChange={e => setUpdateInputs(prev => ({ ...prev, [goal.id]: e.target.value }))}
                                      onKeyDown={e => { if (e.key === 'Enter') addUpdate(goal.id) }}
                                      placeholder="Add an update..."
                                      className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:border-indigo-400"
                                    />
                                    <button onClick={() => addUpdate(goal.id)} className="text-indigo-500 hover:text-indigo-700">
                                      <MessageSquarePlus size={16} />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {canEdit && (
                                <div className="flex items-center gap-2 shrink-0">
                                  {goal.status !== 'completed' && (
                                    <button onClick={() => setGoalStatus(goal.id, 'completed')} title="Mark complete" className="text-gray-300 hover:text-green-500 transition-colors">
                                      <CheckCircle2 size={15} />
                                    </button>
                                  )}
                                  {goal.status === 'active' && (
                                    <button onClick={() => setGoalStatus(goal.id, 'paused')} title="Pause" className="text-gray-300 hover:text-gray-500 transition-colors">
                                      <Pause size={15} />
                                    </button>
                                  )}
                                  {goal.status === 'paused' && (
                                    <button onClick={() => setGoalStatus(goal.id, 'active')} title="Resume" className="text-gray-300 hover:text-blue-500 transition-colors">
                                      <Circle size={15} />
                                    </button>
                                  )}
                                  <button onClick={() => deleteGoal(goal.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
