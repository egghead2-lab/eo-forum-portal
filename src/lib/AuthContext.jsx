import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [accessDenied, setAccessDenied] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) checkAccessAndLoad(session.user)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) checkAccessAndLoad(session.user)
      else { setUser(null); setProfile(null); setAccessDenied(false); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function checkAccessAndLoad(authUser) {
    // Check if email is on the allowed list
    const { data: allowed } = await supabase
      .from('allowed_emails')
      .select('id')
      .eq('email', authUser.email.toLowerCase())
      .maybeSingle()

    if (!allowed) {
      await supabase.auth.signOut()
      setAccessDenied(true)
      setUser(null)
      setProfile(null)
      setLoading(false)
      return
    }

    setAccessDenied(false)
    setUser(authUser)
    fetchProfile(authUser.id)
  }

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
  }

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } }
    })
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, accessDenied, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
