/**
 * INT-102: read-only cross-link from a dsh-taskboard card to Super Kanban
 * cards that share the same DSH session. Fetches the sibling plugin's
 * owner-authenticated state; a failed lookup simply hides the link.
 */
import { useEffect, useState } from 'react'
import type { TaskRecord } from '../shared/protocol.ts'
import { taskAssociatedSessionIds } from '../shared/protocol.ts'
import { useT } from './i18n/runtime.ts'

export interface SuperKanbanMatch {
  id: string
  title: string
}

/** Match the Super Kanban cards that reference any of these session ids. */
export function matchSuperKanbanTasks(sessionIds: Iterable<string>, candidates: unknown): SuperKanbanMatch[] {
  const ids = new Set(sessionIds)
  const found: SuperKanbanMatch[] = []
  const rows = Array.isArray(candidates) ? candidates : []
  for (const candidate of rows as Array<{ id?: unknown; title?: unknown; primarySessionId?: unknown; sessions?: Array<{ id?: unknown }> }>) {
    if (typeof candidate?.id !== 'string') continue
    const hit = (typeof candidate.primarySessionId === 'string' && ids.has(candidate.primarySessionId))
      || (Array.isArray(candidate.sessions) && candidate.sessions.some(s => typeof s?.id === 'string' && ids.has(s.id)))
    if (!hit) continue
    found.push({
      id: candidate.id,
      title: typeof candidate.title === 'string' && candidate.title ? candidate.title : candidate.id,
    })
    if (found.length >= 4) break
  }
  return found
}

export function SuperKanbanLink({ task }: { task: TaskRecord }): React.ReactElement | null {
  const t = useT()
  const [matches, setMatches] = useState<SuperKanbanMatch[] | null>(null)
  const sessionKey = taskAssociatedSessionIds(task).join('\u0000')

  useEffect(() => {
    if (sessionKey.length === 0) {
      setMatches(null)
      return
    }
    const ids = sessionKey.split('\u0000')
    const abort = new AbortController()
    let alive = true
    void (async () => {
      try {
        const response = await fetch('/super-kanban/api/state', {
          credentials: 'same-origin',
          signal: abort.signal,
        })
        if (!response.ok) return
        const data = await response.json() as { tasks?: unknown }
        if (alive) {
          const found = matchSuperKanbanTasks(ids, data.tasks)
          setMatches(found.length > 0 ? found : null)
        }
      } catch {
        if (alive) setMatches(null)
      }
    })()
    return () => {
      alive = false
      abort.abort()
    }
  }, [sessionKey])

  if (matches === null || matches.length === 0) return null
  return (
    <div className="dsh-atb-super-kanban-link">
      <span className="dsh-atb-super-kanban-label">{t('integrate.superKanban.title')}</span>
      {matches.map((match) => (
        <button
          key={match.id}
          type="button"
          className="dsh-atb-chip2 dsh-atb-chip-btn"
          onClick={() => {
            window.dispatchEvent(new CustomEvent('super-kanban:open-task', { detail: { id: match.id } }))
          }}
        >
          {t('integrate.superKanban.open', { title: match.title })}
        </button>
      ))}
    </div>
  )
}
