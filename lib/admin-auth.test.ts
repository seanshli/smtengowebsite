import { describe, it, expect, vi } from 'vitest'
import bcrypt from 'bcryptjs'

vi.hoisted(() => { process.env.AUTH_SECRET = 'test-only-secret-test-only-secret-00' })
const PASSWORD = 'correct horse battery'
const member = { id: '1', username: 'staff.one', email: 'one@example.com', name: 'One', role: 'operator', password: bcrypt.hashSync(PASSWORD, 4) }
vi.mock('./supabase-admin.js', () => ({
  supabaseAdmin: { from: () => ({ select: () => ({ eq: (col: string, v: string) => ({ limit: async () => ({ data: (member as any)[col] === v ? [member] : [], error: null }) }) }) }) }
}))
vi.mock('./ratelimit.js', () => ({ rateLimit: () => ({ allowed: true }) }))
import handler from '../api/admin/auth'

const signIn = async (body: unknown) => {
  const out: any = {}
  const res: any = { setHeader: () => {}, status: (c: number) => { out.code = c; return res }, json: (b: unknown) => { out.body = b; return res } }
  await handler({ method: 'POST', body, headers: {} } as any, res)
  return out
}

describe('admin sign-in', () => {
  it('accepts the username or the email with the right password, and never returns the hash', async () => {
    for (const username of ['staff.one', 'One@example.com']) {
      const out = await signIn({ username, password: PASSWORD })
      expect(out.code).toBe(200)
      expect(out.body.token).toBeTruthy()
      expect(out.body.user).toEqual({ id: '1', username: 'staff.one', name: 'One', role: 'operator' })
    }
  })
  it('gives the same refusal for a wrong password, an unknown account and missing fields', async () => {
    for (const body of [{ username: 'one@example.com', password: 'wrong' }, { username: 'no@example.com', password: PASSWORD }, { username: 'staff.one' }, undefined]) {
      expect(await signIn(body)).toEqual({ code: 401, body: { error: 'Invalid username or password' } })
    }
  })
})
