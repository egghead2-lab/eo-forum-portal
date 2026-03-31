import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { X, HelpCircle } from 'lucide-react'

const FEELINGS_POSITIVE = ['appreciative', 'calm', 'comfortable', 'confident', 'content', 'curious', 'eager', 'empowered', 'energetic', 'enthusiastic', 'excited', 'fulfilled', 'glad', 'grateful', 'happy', 'hopeful', 'inspired', 'invigorated', 'joyful', 'loving', 'optimistic', 'passionate', 'peaceful', 'proud', 'relaxed', 'relieved', 'satisfied', 'serene', 'thankful', 'thrilled', 'touched', 'trusting', 'warm']
const FEELINGS_NEGATIVE = ['afraid', 'agitated', 'alienated', 'angry', 'annoyed', 'anxious', 'ashamed', 'baffled', 'bored', 'burnt out', 'confused', 'depressed', 'disappointed', 'discouraged', 'disconnected', 'disgusted', 'dismayed', 'distressed', 'exhausted', 'forlorn', 'fragile', 'frightened', 'frustrated', 'grieving', 'guilty', 'heartbroken', 'helpless', 'hesitant', 'hopeless', 'hurt', 'impatient', 'insecure', 'irritated', 'jealous', 'lonely', 'melancholy', 'miserable', 'nervous', 'overwhelmed', 'panicked', 'perplexed', 'regretful', 'resentful', 'restless', 'sad', 'scared', 'self-conscious', 'stressed', 'tired', 'troubled', 'uneasy', 'vulnerable', 'worried', 'wretched']

const CATEGORIES = [
  { key: 'work', label: 'WORK', color: 'text-blue-600', border: 'border-blue-200' },
  { key: 'family', label: 'FAMILY', color: 'text-pink-600', border: 'border-pink-200' },
  { key: 'personal', label: 'PERSONAL', color: 'text-teal-600', border: 'border-teal-200' },
]

const defaultRow = () => ({ feelings: [], cause: '', significance: '' })

function buildInitial(existing) {
  return {
    work: existing ? { feelings: existing.work_feelings ?? [], cause: existing.work_cause ?? '', significance: existing.work_significance ?? '' } : defaultRow(),
    family: existing ? { feelings: existing.family_feelings ?? [], cause: existing.family_cause ?? '', significance: existing.family_significance ?? '' } : defaultRow(),
    personal: existing ? { feelings: existing.personal_feelings ?? [], cause: existing.personal_cause ?? '', significance: existing.personal_significance ?? '' } : defaultRow(),
    future_outlook: existing?.future_outlook ?? '',
    parking_lot_topics: existing?.parking_lot_topics ?? '',
    exploration_topics: existing?.exploration_topics ?? '',
  }
}

export default function ReflectionForm({ existing, onSave, onCancel }) {
  const { user } = useAuth()
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()
  const monthLabel = format(now, 'MMMM yyyy')

  const [form, setForm] = useState(() => buildInitial(existing))
  const [saving, setSaving] = useState(false)
  const [feelingsPicker, setFeelingsPicker] = useState(null) // key of open picker
  const [feelingsInput, setFeelingsInput] = useState('')
  const [error, setError] = useState(null)

  function setRow(key, field, value) {
    setForm(prev => ({ ...prev, [key]: { ...prev[key], [field]: value } }))
  }

  function toggleFeeling(catKey, word) {
    const current = form[catKey].feelings
    const next = current.includes(word)
      ? current.filter(f => f !== word)
      : current.length < 5 ? [...current, word] : current
    setRow(catKey, 'feelings', next)
  }

  function addCustomFeeling(catKey) {
    const word = feelingsInput.trim().toLowerCase()
    if (!word) return
    const current = form[catKey].feelings
    if (current.length < 5 && !current.includes(word)) {
      setRow(catKey, 'feelings', [...current, word])
    }
    setFeelingsInput('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const payload = {
      user_id: user.id,
      month: currentMonth,
      year: currentYear,
      work_feelings: form.work.feelings,
      work_cause: form.work.cause,
      work_significance: form.work.significance,
      family_feelings: form.family.feelings,
      family_cause: form.family.cause,
      family_significance: form.family.significance,
      personal_feelings: form.personal.feelings,
      personal_cause: form.personal.cause,
      personal_significance: form.personal.significance,
      future_outlook: form.future_outlook,
      parking_lot_topics: form.parking_lot_topics,
      exploration_topics: form.exploration_topics,
    }

    const { error: err } = existing
      ? await supabase.from('reflections').update(payload).eq('id', existing.id)
      : await supabase.from('reflections').insert(payload)

    if (err) { setError(err.message); setSaving(false); return }
    onSave()
  }

  const allFeelings = [...FEELINGS_POSITIVE, ...FEELINGS_NEGATIVE].sort()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">5% Reflections Worksheet</h1>
          <p className="text-gray-500 text-sm mt-1">{monthLabel}</p>
        </div>
        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600">
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main worksheet table */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="grid grid-cols-[140px_1fr_1fr_1fr] border-b border-gray-200 bg-gray-50">
            <div className="px-4 py-3" />
            <div className="px-4 py-3">
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">How I Am Feeling?</div>
              <div className="text-xs text-gray-400 mt-0.5">3–5 emotions each box</div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">What Caused These Feelings?</div>
              <div className="text-xs text-gray-400 mt-0.5">One or two sentences</div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs font-bold text-gray-700 uppercase tracking-wide">Significance (5%)</div>
              <div className="text-xs text-gray-400 mt-0.5">Why personally significant? What do you realize?</div>
            </div>
          </div>

          {CATEGORIES.map(({ key, label, color, border }, idx) => (
            <div key={key} className={`grid grid-cols-[140px_1fr_1fr_1fr] ${idx < 2 ? 'border-b border-gray-200' : ''}`}>
              <div className={`px-4 py-5 flex items-start pt-6`}>
                <span className={`font-bold text-sm ${color}`}>{label}</span>
              </div>

              {/* Feelings cell */}
              <div className="px-4 py-4 border-r border-gray-100">
                <div className="flex flex-wrap gap-1 mb-2 min-h-[32px]">
                  {form[key].feelings.map(f => (
                    <span key={f} className="flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full">
                      {f}
                      <button type="button" onClick={() => toggleFeeling(key, f)} className="hover:text-indigo-900">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setFeelingsPicker(feelingsPicker === key ? null : key)}
                    className={`text-xs text-indigo-600 hover:text-indigo-800 underline underline-offset-2 ${form[key].feelings.length >= 5 ? 'opacity-40 pointer-events-none' : ''}`}
                  >
                    + Add emotion {form[key].feelings.length > 0 && `(${form[key].feelings.length}/5)`}
                  </button>
                  {feelingsPicker === key && (
                    <div className="absolute z-20 top-6 left-0 w-72 bg-white border border-gray-200 rounded-xl shadow-lg p-3">
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={feelingsInput}
                          onChange={e => setFeelingsInput(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomFeeling(key) } }}
                          placeholder="Type or search..."
                          className="flex-1 text-xs border border-gray-200 rounded px-2 py-1 outline-none focus:border-indigo-400"
                        />
                        <button type="button" onClick={() => addCustomFeeling(key)} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1 rounded hover:bg-indigo-100">Add</button>
                      </div>
                      <div className="max-h-44 overflow-y-auto flex flex-wrap gap-1">
                        {allFeelings
                          .filter(f => !feelingsInput || f.includes(feelingsInput.toLowerCase()))
                          .map(f => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => toggleFeeling(key, f)}
                              className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                                form[key].feelings.includes(f)
                                  ? 'bg-indigo-100 border-indigo-300 text-indigo-700'
                                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              {f}
                            </button>
                          ))
                        }
                      </div>
                      <button type="button" onClick={() => setFeelingsPicker(null)} className="mt-2 text-xs text-gray-400 hover:text-gray-600 w-full text-right">Done</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Cause cell */}
              <div className="px-4 py-4 border-r border-gray-100">
                <textarea
                  value={form[key].cause}
                  onChange={e => setRow(key, 'cause', e.target.value)}
                  rows={4}
                  placeholder="Brief context (1–2 sentences)..."
                  className="w-full text-sm text-gray-700 resize-none outline-none placeholder:text-gray-300"
                />
              </div>

              {/* Significance cell */}
              <div className="px-4 py-4">
                <textarea
                  value={form[key].significance}
                  onChange={e => setRow(key, 'significance', e.target.value)}
                  rows={4}
                  placeholder="Why was this personally significant? Dig deep..."
                  className="w-full text-sm text-gray-700 resize-none outline-none placeholder:text-gray-300"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Bottom fields */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              What does the future look like in the next <span className="text-indigo-600">30–60 days</span>?
            </label>
            <textarea
              value={form.future_outlook}
              onChange={e => setForm(prev => ({ ...prev, future_outlook: e.target.value }))}
              rows={3}
              placeholder="Describe what you're looking forward to or anticipating..."
              className="w-full text-sm text-gray-700 resize-none outline-none placeholder:text-gray-300"
            />
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Deep Dive Parking Lot
            </label>
            <p className="text-xs text-gray-400 mb-2">Important/undecided emotionally complex topics to add. (Why topics)</p>
            <textarea
              value={form.parking_lot_topics}
              onChange={e => setForm(prev => ({ ...prev, parking_lot_topics: e.target.value }))}
              rows={3}
              placeholder="Topics you'd like the group to explore further..."
              className="w-full text-sm text-gray-700 resize-none outline-none placeholder:text-gray-300"
            />
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Topics to Explore
            </label>
            <p className="text-xs text-gray-400 mb-2">To learn or make better decisions. (What and how topics)</p>
            <textarea
              value={form.exploration_topics}
              onChange={e => setForm(prev => ({ ...prev, exploration_topics: e.target.value }))}
              rows={3}
              placeholder="What would you like to learn about or get input on..."
              className="w-full text-sm text-gray-700 resize-none outline-none placeholder:text-gray-300"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : existing ? 'Update Reflection' : 'Submit Reflection'}
          </button>
          <button type="button" onClick={onCancel} className="px-4 py-2.5 text-sm text-gray-500 hover:text-gray-700">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
