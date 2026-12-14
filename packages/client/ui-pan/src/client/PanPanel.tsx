/**
 * PAN panel: one main-conversation surface over the external Personal Agent
 * Network backends — routing topology (WorkSpace > Topic > Session), the
 * dual-memory tree counts, and half-duplex inquiry state, plus async chat
 * intake per agent. All data arrives through the injected `pan` observable
 * and callbacks; this component owns only selection and draft state.
 */
import { useState, type ReactNode } from 'react'
import type { HostObservable, InjectFace, PropsRuntime, TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type { NS } from './locales.ts'
import css from './PanPanel.module.css'

/** One configured PAN agent endpoint. */
export interface PanAgentRef {
  /** Stable agent id (`alice` | `bob` | `carol`). */
  readonly id: string
  /** Display label. */
  readonly label: string
  /** Agent-server base URL. */
  readonly baseUrl: string
}

/** One session row inside a topology topic. */
export interface PanSessionView {
  /** Session id. */
  readonly sessionId: string
  /** Session kind (`general` | `task` | `group`). */
  readonly kind?: string
  /** Session title. */
  readonly title?: string | null
  /** Worker state for group sessions (`idle` | `running` | `waiting_inquiry`). */
  readonly workerState?: string | null
}

/** One topic node with its sessions. */
export interface PanTopicView {
  /** Topic id. */
  readonly topicId: string
  /** Topic title. */
  readonly title?: string | null
  /** Sessions under this topic. */
  readonly sessions?: readonly PanSessionView[]
}

/** One workspace node (personal or one team). */
export interface PanWorkspaceView {
  /** Tree key. */
  readonly key?: string
  /** Display title. */
  readonly title?: string | null
  /** Topics under this workspace. */
  readonly topics?: readonly PanTopicView[]
}

/** One half-duplex inquiry row. */
export interface PanInquiryView {
  /** Inquiry id. */
  readonly inquiryId: string
  /** Question type. */
  readonly questionType?: string
  /** Lifecycle status. */
  readonly status?: string
  /** Asking agent. */
  readonly fromAgentId?: string
  /** Answering agent. */
  readonly targetAgentId?: string
}

/** Polled view of one agent: topology, memory counts, and inquiries. */
export interface PanAgentView extends PanAgentRef {
  /** Whether the agent answered the topology poll. */
  readonly online: boolean
  /** Workspaces from `/api/topology`. */
  readonly workspaces: readonly PanWorkspaceView[]
  /** Internal-memory general row count. */
  readonly internalGeneral: number
  /** Internal-memory topic group count. */
  readonly internalTopics: number
  /** Internal-memory team group count. */
  readonly internalTeams: number
  /** Approved common-external row count. */
  readonly commonExternal: number
  /** Team ids present in the external tree. */
  readonly teamExternalKeys: readonly string[]
  /** Recent half-duplex inquiries. */
  readonly inquiries: readonly PanInquiryView[]
}

/** Whole-panel snapshot across all configured agents. */
export interface PanSnapshot {
  /** Per-agent views. */
  readonly agents: readonly PanAgentView[]
  /** Last successful poll time (epoch ms); 0 before the first poll. */
  readonly updatedAt: number
}

/** Data and actions injected into the PAN panel. */
export interface PanInjected {
  /** Polled PAN snapshot source. */
  readonly hooks: { readonly pan: HostObservable<PanSnapshot> }
  /** Configured agents to switch between. */
  readonly agents: readonly PanAgentRef[]
  /** Poll every agent now.
   * @returns resolution after the snapshot settles.
   */
  readonly refresh: () => Promise<void>
  /** Accept one async chat turn on an agent (202 + jobId; result arrives via its event stream).
   * @param agentId - target agent id.
   * @param text - user message text.
   * @returns whether the agent accepted the turn.
   */
  readonly sendChat: (agentId: string, text: string) => Promise<boolean>
}

/** Main-slot PAN panel props from the five derived shares. */
export type PanPanelProps = PropsRuntime<'main'> & InjectFace<PanInjected> & { readonly t: TranslateNS<typeof NS> }

/**
 * Renders the selected agent's topology tree, memory counts, and inquiries,
 * with an async chat composer. Selection and draft are component-local.
 */
export function PanPanel({ usePan, t, agents, refresh, sendChat }: PanPanelProps): ReactNode {
  const snap = usePan((state) => state)
  const [selectedId, setSelectedId] = useState<string>(agents[0]?.id ?? '')
  const [draft, setDraft] = useState('')
  const selected = snap.agents.find((agent) => agent.id === selectedId) ?? snap.agents[0] ?? agents[0]
  const selectedView = snap.agents.find((agent) => agent.id === selected?.id)
  const onSend = (): void => {
    const text = draft.trim()
    if (!text || !selected || selectedView?.online !== true) return
    setDraft('')
    void sendChat(selected.id, text).then((ok) => { if (!ok) setDraft(text) })
  }
  return (
    <div className={css.panel}>
      <div className={css.header}>
        <div>
          <h2 className={css.title}>{t('panel.title')}</h2>
          <p className={css.subtitle}>{t('panel.subtitle')}</p>
        </div>
        <button type="button" className={css.refreshBtn} onClick={() => void refresh()}>{t('action.refresh')}</button>
      </div>
      <div className={css.agentRow} role="tablist" aria-label={t('panel.title')}>
        {snap.agents.map((agent) => (
          <button
            key={agent.id}
            type="button"
            role="tab"
            aria-selected={selected?.id === agent.id}
            className={selected?.id === agent.id ? css.agentBtnActive : css.agentBtn}
            onClick={() => setSelectedId(agent.id)}
          >
            <span className={agent.online ? css.dotOnline : css.dotOffline} />
            {agent.label}
          </button>
        ))}
      </div>
      {selectedView?.online !== true ? (
        <p className={css.notice}>{t('workspace.empty')}</p>
      ) : (
        <>
          <h3 className={css.sectionTitle}>{t('section.topology')}</h3>
          {selectedView.workspaces.length === 0 ? <p className={css.notice}>{t('workspace.empty')}</p> : selectedView.workspaces.map((ws) => (
            <div key={ws.key ?? ws.title ?? ''} className={css.workspace}>
              <div className={css.workspaceTitle}>{ws.title ?? ws.key}</div>
              {(ws.topics ?? []).map((topic) => (
                <div key={topic.topicId} className={css.topic}>
                  <div className={css.topicTitle}>{topic.title ?? topic.topicId} <span className={css.meta}>{t('session.count', { count: String((topic.sessions ?? []).length) })}</span></div>
                  {(topic.sessions ?? []).map((session) => (
                    <div key={session.sessionId} className={css.session} title={session.sessionId}>
                      {session.title ?? session.sessionId}{session.workerState ? ' · ' + session.workerState : ''}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
          <h3 className={css.sectionTitle}>{t('section.memory')}</h3>
          <div className={css.memoryGrid}>
            <div>{t('memory.internal')}: {selectedView.internalGeneral + selectedView.internalTopics + selectedView.internalTeams}</div>
            <div>{t('memory.common')}: {selectedView.commonExternal}</div>
            <div>{t('memory.teams')}: {selectedView.teamExternalKeys.length > 0 ? selectedView.teamExternalKeys.join(', ') : '—'}</div>
          </div>
          <h3 className={css.sectionTitle}>{t('section.inquiries')}</h3>
          {selectedView.inquiries.length === 0 ? <p className={css.notice}>{t('inquiry.empty')}</p> : (
            <ul className={css.inquiryList}>
              {selectedView.inquiries.map((inq) => (
                <li key={inq.inquiryId} className={css.inquiryItem}>
                  {inq.questionType ?? ''} · {inq.status ?? ''} · {inq.fromAgentId ?? ''} → {inq.targetAgentId ?? ''}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className={css.composer}>
        <input
          className={css.input}
          value={draft}
          placeholder={t('composer.placeholder')}
          disabled={selectedView?.online !== true}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') onSend() }}
        />
        <button type="button" className={css.sendBtn} disabled={selectedView?.online !== true || draft.trim() === ''} onClick={onSend}>{t('action.send')}</button>
      </div>
      {snap.updatedAt > 0 && <p className={css.notice}>{t('updatedAt', { time: new Date(snap.updatedAt).toLocaleTimeString() })}</p>}
    </div>
  )
}
