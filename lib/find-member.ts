import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Finds the staff account for what was typed into 帳號 / Email.
 *
 * An exact username wins. Only when there is none, and the text looks like an
 * address, is the email column tried, ignoring case. An address shared by two
 * accounts matches neither: signing someone into the wrong account is worse
 * than asking for the username.
 */
export const findMember = async (supabase: SupabaseClient, typed: unknown): Promise<any | null> => {
  if (typeof typed !== 'string') return null
  const login = typed.trim()
  if (!login) return null

  const byName = await supabase.from('backend_members').select('*').eq('username', login).limit(1)
  if (byName.error) throw byName.error
  if (byName.data?.length) return byName.data[0]
  if (!login.includes('@')) return null

  // Emails are stored in lower case (api/admin/members.ts), so eq is enough and
  // the typed text is never treated as a pattern.
  const byEmail = await supabase.from('backend_members').select('*').eq('email', login.toLowerCase()).limit(2)
  if (byEmail.error) throw byEmail.error
  return byEmail.data?.length === 1 ? byEmail.data[0] : null
}
