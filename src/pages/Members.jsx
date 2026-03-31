import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { format } from 'date-fns'
import { UserPlus, Trash2, Clock, Shield, Tag, Plus, X, Copy, Check } from 'lucide-react'

export default function Members() {
  const { user, profile } = useAuth()
  const [tab, setTab] = useState('members')
  const [members, setMembers] = useState([])
  const [invitations, setInvitations] = useState([])
  const [roles, setRoles] = useState([])
  const [memberRoles, setMemberRoles] = useState([])
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [inviteLink, setInviteLink] = useState(null)
  const [inviteError, setInviteError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [assigningTo, setAssigningTo] = useState(null) // member id with open role picker
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [{ data: profiles }, { data: invites }, { data: rolesData }, { data: mrData }] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email, avatar_url, is_admin, created_at').order('full_name'),
      supabase.from('allowed_emails').select('*, profiles!invited_by(full_name)').order('invited_at', { ascending: false }),
      supabase.from('roles').select('*').order('name'),
      supabase.from('member_roles').select('*, roles(name)'),
    ])
    setMembers(profiles ?? [])
    setInvitations(invites ?? [])
    setRoles(rolesData ?? [])
    setMemberRoles(mrData ?? [])
    setLoading(false)
  }

  async function handleInvite(e) {
    e.preventDefault()
    setSending(true)
    setInviteLink(null)
    setInviteError(null)
    const trimmed = email.trim().toLowerCase()
    const { error } = await supabase.from('allowed_emails').upsert(
      { email: trimmed, invited_by: user.id },
      { onConflict: 'email' }
    )
    if (!error) {
      setInviteLink(window.location.origin)
      setEmail('')
      loadAll()
    } else {
      setInviteError(error.message)
    }
    setSending(false)
  }

  async function copyLink() {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleRemove(memberId, memberEmail) {
    if (!confirm(`Remove ${memberEmail} from the forum? They will lose access.`)) return
    await supabase.from('allowed_emails').delete().eq('email', memberEmail)
    await supabase.from('profiles').delete().eq('id', memberId)
    loadAll()
  }

  async function toggleAdmin(memberId, current) {
    await supabase.from('profiles').update({ is_admin: !current }).eq('id', memberId)
    loadAll()
  }

  async function addRole(e) {
    e.preventDefault()
    const name = newRoleName.trim()
    if (!name) return
    await supabase.from('roles').insert({ name, created_by: user.id })
    setNewRoleName('')
    loadAll()
  }

  async function deleteRole(roleId) {
    await supabase.from('member_roles').delete().eq('role_id', roleId)
    await supabase.from('roles').delete().eq('id', roleId)
    loadAll()
  }

  async function assignRole(memberId, roleId) {
    const exists = memberRoles.some(mr => mr.profile_id === memberId && mr.role_id === roleId)
    if (exists) {
      await supabase.from('member_roles').delete().eq('profile_id', memberId).eq('role_id', roleId)
    } else {
      await supabase.from('member_roles').insert({ profile_id: memberId, role_id: roleId, assigned_by: user.id })
    }
    loadAll()
  }

  function getMemberRoles(memberId) {
    return memberRoles.filter(mr => mr.profile_id === memberId).map(mr => mr.roles?.name).filter(Boolean)
  }

  if (!profile?.is_admin) {
    return <div className="py-16 text-center text-gray-400 text-sm">You don't have permission to view this page.</div>
  }

  if (loading) return <div className="text-gray-400 py-12 text-center">Loading...</div>

  const pendingInvites = invitations.filter(i => !i.accepted_at)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Members</h1>
        <p className="text-gray-500 text-sm mt-1">Invite, manage, and assign roles</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[{ key: 'members', label: 'Members' }, { key: 'roles', label: 'Roles' }].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'members' && (
        <>
          {/* Invite form */}
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Invite a Member</h2>
            <form onSubmit={handleInvite} className="flex gap-3">
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="colleague@example.com"
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
              <button type="submit" disabled={sending}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                <UserPlus size={16} />
                {sending ? 'Adding...' : 'Add Member'}
              </button>
            </form>
            {inviteError && <p className="mt-3 text-sm text-red-500">{inviteError}</p>}
        {inviteLink && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-700 font-medium mb-2">Member added. Send them this link:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-white border border-green-200 rounded px-3 py-1.5 text-gray-700 truncate">{inviteLink}</code>
              <button
                onClick={copyLink}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shrink-0"
              >
                {copied ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
              </button>
            </div>
            <p className="text-xs text-green-600 mt-2">They'll sign in with their Google account at that URL.</p>
          </div>
        )}
          </div>

          {/* Active members */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-800">Active Members <span className="text-gray-400 font-normal text-sm">({members.length})</span></h2>
            </div>
            <div className="divide-y divide-gray-100">
              {members.map(member => {
                const isMe = member.id === profile?.id
                const mRoles = getMemberRoles(member.id)
                const isAssigning = assigningTo === member.id
                return (
                  <div key={member.id} className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-semibold text-indigo-700 shrink-0">
                        {member.full_name?.[0] ?? '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="text-sm font-medium text-gray-800">{member.full_name ?? '—'}</span>
                          {member.is_admin && (
                            <span className="flex items-center gap-1 text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full border border-indigo-200">
                              <Shield size={11} /> Admin
                            </span>
                          )}
                          {mRoles.map(r => (
                            <span key={r} className="flex items-center gap-1 text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full border border-purple-200">
                              <Tag size={10} /> {r}
                            </span>
                          ))}
                          {isMe && <span className="text-xs text-gray-400">(you)</span>}
                        </div>
                        <div className="text-xs text-gray-400 mt-0.5">{member.email}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {roles.length > 0 && (
                          <button
                            onClick={() => setAssigningTo(isAssigning ? null : member.id)}
                            className="text-xs text-purple-500 hover:text-purple-700 px-2 py-1 rounded hover:bg-purple-50 transition-colors"
                          >
                            {isAssigning ? 'Done' : 'Assign role'}
                          </button>
                        )}
                        {!isMe && (
                          <>
                            <button onClick={() => toggleAdmin(member.id, member.is_admin)}
                              className="text-xs text-gray-400 hover:text-indigo-600 transition-colors px-2 py-1 rounded hover:bg-indigo-50">
                              {member.is_admin ? 'Remove admin' : 'Make admin'}
                            </button>
                            <button onClick={() => handleRemove(member.id, member.email)} className="text-gray-300 hover:text-red-400 transition-colors">
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Role picker */}
                    {isAssigning && roles.length > 0 && (
                      <div className="mt-3 ml-13 flex flex-wrap gap-2 pl-[52px]">
                        {roles.map(role => {
                          const assigned = memberRoles.some(mr => mr.profile_id === member.id && mr.role_id === role.id)
                          return (
                            <button
                              key={role.id}
                              onClick={() => assignRole(member.id, role.id)}
                              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
                                assigned
                                  ? 'bg-purple-100 border-purple-300 text-purple-700'
                                  : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                              }`}
                            >
                              {assigned && <X size={10} />}
                              {role.name}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Pending invites */}
          {pendingInvites.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-semibold text-gray-800">Pending Invites <span className="text-gray-400 font-normal text-sm">({pendingInvites.length})</span></h2>
              </div>
              <div className="divide-y divide-gray-100">
                {pendingInvites.map(invite => (
                  <div key={invite.id} className="flex items-center gap-4 px-6 py-4">
                    <Clock size={17} className="text-amber-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-700">{invite.email}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        Invited {format(new Date(invite.invited_at), 'MMM d, yyyy')}
                        {invite.profiles?.full_name && ` by ${invite.profiles.full_name}`}
                      </div>
                    </div>
                    <button onClick={async () => { await supabase.from('allowed_emails').delete().eq('id', invite.id); loadAll() }}
                      className="text-gray-300 hover:text-red-400 transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'roles' && (
        <div className="space-y-6">
          {/* Add role */}
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Create a Role</h2>
            <form onSubmit={addRole} className="flex gap-3">
              <input
                value={newRoleName}
                onChange={e => setNewRoleName(e.target.value)}
                placeholder="e.g. Chair, Treasurer, Secretary..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
              />
              <button type="submit" disabled={!newRoleName.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                <Plus size={16} />
                Add Role
              </button>
            </form>
          </div>

          {/* Roles list */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-800">All Roles</h2>
            </div>
            {roles.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-gray-400">No roles yet. Create one above.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {roles.map(role => {
                  const assigned = memberRoles.filter(mr => mr.role_id === role.id)
                  const assignedMembers = assigned.map(mr => members.find(m => m.id === mr.profile_id)?.full_name).filter(Boolean)
                  return (
                    <div key={role.id} className="flex items-center gap-4 px-6 py-4">
                      <span className="flex items-center gap-1.5 text-sm font-medium bg-purple-50 text-purple-700 border border-purple-200 px-3 py-1 rounded-full">
                        <Tag size={13} /> {role.name}
                      </span>
                      <div className="flex-1 text-sm text-gray-500">
                        {assignedMembers.length > 0 ? assignedMembers.join(', ') : <span className="text-gray-300">Unassigned</span>}
                      </div>
                      <button onClick={() => deleteRole(role.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
