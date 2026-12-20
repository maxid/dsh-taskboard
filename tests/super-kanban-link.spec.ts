import { describe, expect, it } from 'vitest'
import { matchSuperKanbanTasks } from '../src/client/super-kanban-link.tsx'

describe('INT-102 Super Kanban cross-link matching', () => {
  it('matches primary and related sessions and caps the link list', () => {
    const candidates = [
      { id: 'sk-1', title: 'Primary match', primarySessionId: 's-1' },
      { id: 'sk-2', title: 'Related match', sessions: [{ id: 's-2' }] },
      { id: 'sk-3', title: 'No match', primarySessionId: 'other' },
      { id: 'sk-4', title: '', primarySessionId: 's-1' },
      { id: 'sk-5', title: 'Fifth', primarySessionId: 's-1' },
    ]
    const matches = matchSuperKanbanTasks(['s-1', 's-2'], candidates)
    expect(matches.map(m => m.id)).toEqual(['sk-1', 'sk-2', 'sk-4', 'sk-5'])
    expect(matches[2]!.title).toBe('sk-4')
    expect(matchSuperKanbanTasks([], candidates)).toEqual([])
    expect(matchSuperKanbanTasks(['s-1'], null)).toEqual([])
  })
})
