import { describe, it, expect } from 'vitest'
import { findMember } from './find-member'

const rows = [
  { id: '1', username: 'staff.one', email: 'one@example.com' },
  { id: '2', username: 'staff.two', email: 'shared@example.com' },
  { id: '3', username: 'staff.three', email: 'shared@example.com' },
  { id: '4', username: 'one@example.org', email: null },
  { id: '5', username: 'staff.five', email: 'one@example.org' }
]
// Answers like the database: exact match on one column, at most n rows.
const db = (error: unknown = null) => ({
  from: () => ({
    select: () => ({
      eq: (col: string, v: string) => ({
        limit: async (n: number) => ({ data: error ? null : rows.filter((r: any) => r[col] === v).slice(0, n), error })
      })
    })
  })
}) as any

describe('findMember', () => {
  it('finds an account by username or by email', async () => {
    expect((await findMember(db(), 'staff.one'))?.id).toBe('1')
    expect((await findMember(db(), 'one@example.com'))?.id).toBe('1')
  })
  it('ignores surrounding spaces, and case in an email', async () => {
    expect((await findMember(db(), ' One@Example.com '))?.id).toBe('1')
    expect((await findMember(db(), ' staff.one '))?.id).toBe('1')
  })
  it('prefers an exact username over another account with that email', async () => {
    expect((await findMember(db(), 'one@example.org'))?.id).toBe('4')
  })
  it('matches nobody when two accounts share the email', async () => {
    expect(await findMember(db(), 'shared@example.com')).toBeNull()
  })
  it('matches nobody for unknown, wildcard, empty or non-text input', async () => {
    for (const v of ['nobody', 'no@example.com', '%@%', '', '   ', undefined, null, { a: 1 }]) expect(await findMember(db(), v)).toBeNull()
  })
  it('reports a database error instead of calling it a wrong password', async () => {
    await expect(findMember(db(new Error('down')), 'staff.one')).rejects.toThrow('down')
  })
})
