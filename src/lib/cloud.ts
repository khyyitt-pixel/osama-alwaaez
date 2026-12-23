// طبقة اختيارية للمزامنة مع Supabase.
// لو المتغيرين مش موجودين وقت البناء، التطبيق بيشتغل محلي بالكامل (مفيش أخطاء ولا شاشات فاضية).

const URL_ = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined
const KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined

export const cloudEnabled = !!(URL_ && KEY)

let client: any = null
export async function getClient() {
  if (!cloudEnabled) return null
  if (client) return client
  const mod: any = await import('@supabase/supabase-js')
  client = mod.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  return client
}

export async function currentUser(): Promise<{ id: string; email?: string } | null> {
  const c = await getClient()
  if (!c) return null
  const { data } = await c.auth.getUser()
  return data?.user ? { id: data.user.id, email: data.user.email } : null
}

export async function signInWithEmail(email: string): Promise<{ ok: boolean; message?: string }> {
  const c = await getClient()
  if (!c) return { ok: false, message: 'السيرفر مش متظبط' }
  const { error } = await c.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + location.pathname },
  })
  return error ? { ok: false, message: error.message } : { ok: true }
}

export async function signOut() {
  const c = await getClient()
  if (c) await c.auth.signOut()
}

export async function pullFavorites(userId: string): Promise<string[]> {
  const c = await getClient()
  if (!c) return []
  const { data } = await c.from('waaez_favorites').select('poem_id').eq('user_id', userId)
  return (data || []).map((r: any) => r.poem_id)
}

export async function pushFavorite(userId: string, poemId: string, on: boolean) {
  const c = await getClient()
  if (!c) return
  if (on) await c.from('waaez_favorites').upsert({ user_id: userId, poem_id: poemId })
  else await c.from('waaez_favorites').delete().eq('user_id', userId).eq('poem_id', poemId)
}

export async function pushFavoritesBulk(userId: string, ids: string[]) {
  const c = await getClient()
  if (!c || !ids.length) return
  await c.from('waaez_favorites').upsert(ids.map(poem_id => ({ user_id: userId, poem_id })))
}

export async function pullPoems(): Promise<any[] | null> {
  const c = await getClient()
  if (!c) return null
  const { data } = await c.from('waaez_poems').select('*').eq('released', true)
  return data && data.length ? data : null
}
