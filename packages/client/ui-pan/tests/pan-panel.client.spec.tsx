// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { allowAllAccess, contextMenuHook, makeTranslate, responsiveHooks, themeHooks } from '@deepseek-ai/dsh-client-test-runtime'
import type { SessionListState } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSnapshot } from '@deepseek-ai/dsh-api-workspace-controller/client'
import { PanPanel, type PanPanelProps, type PanSnapshot } from '../src/client/PanPanel.tsx'
import { zh } from '../src/client/locales.ts'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const snapshot: PanSnapshot = {
  updatedAt: 1_700_000_000_000,
  agents: [
    {
      id: 'alice', label: 'alice', baseUrl: 'http://127.0.0.1:4011', online: true,
      workspaces: [{ key: 'personal', title: '个人 WorkSpace', topics: [{ topicId: 'topic-travel', title: '旅行', sessions: [{ sessionId: 'sess-1', kind: 'task', title: '周末出游规划', workerState: 'idle' }] }] }],
      internalGeneral: 2, internalTopics: 1, internalTeams: 0, commonExternal: 3, teamExternalKeys: ['grp-1'],
      inquiries: [{ inquiryId: 'inq-1', questionType: 'CHECK_SCHEDULE', status: 'answered', fromAgentId: 'bob', targetAgentId: 'alice' }],
    },
    {
      id: 'bob', label: 'bob', baseUrl: 'http://127.0.0.1:15001', online: false,
      workspaces: [], internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [], inquiries: [],
    },
  ],
}

const sessions: SessionListState = { ids: [], byId: {}, phase: 'ready', projectionsBySession: {} }
const workspaces: WorkspaceSnapshot = { items: [], archivedSessionIds: [], pinnedSessionIds: [], state: 'idle', phase: 'ready', error: null }

/**
 * Build full panel props with inert standard seats.
 * @param sendChat - chat intake stub.
 * @returns props for one render.
 */
function makeProps(sendChat: PanPanelProps['sendChat']): PanPanelProps {
  return {
    usePan: (select) => select(snapshot),
    useSessions: (select) => select(sessions),
    useWorkspaces: (select) => select(workspaces),
    usePanelInfo: (select) => select({ activePanelId: null }),
    useSessionStatus: (select) => select(new Map()),
    useSessionRetainInfo: () => undefined,
    useResource: () => { throw new Error('The PAN panel does not load document resources') },
    ...allowAllAccess,
    useContextMenu: contextMenuHook(),
    ...responsiveHooks(),
    ...themeHooks(),
    t: makeTranslate(zh) as PanPanelProps['t'],
    agents: snapshot.agents.map(({ id, label, baseUrl }) => ({ id, label, baseUrl })),
    refresh: vi.fn(async () => {}),
    sendChat,
  }
}

describe('PanPanel', () => {
  it('renders topology, memory counts, and inquiries for the online agent', () => {
    render(<PanPanel {...makeProps(vi.fn(async () => true))} />)
    expect(screen.getByText(zh['panel.title'])).toBeTruthy()
    expect(screen.getByText(/个人 WorkSpace/)).toBeTruthy()
    expect(screen.getByText(/旅行/)).toBeTruthy()
    expect(screen.getByText(/周末出游规划/)).toBeTruthy()
    expect(screen.getByText(new RegExp(zh['memory.common']))).toBeTruthy()
    expect(screen.getByText(/CHECK_SCHEDULE/)).toBeTruthy()
  })

  it('sends async chat to the selected agent and clears the draft on acceptance', async () => {
    const sendChat = vi.fn(async () => true)
    render(<PanPanel {...makeProps(sendChat)} />)
    const input = screen.getByPlaceholderText(zh['composer.placeholder']) as HTMLInputElement
    fireEvent.change(input, { target: { value: '你好' } })
    fireEvent.click(screen.getByText(zh['action.send']))
    expect(sendChat).toHaveBeenCalledWith('alice', '你好')
    expect(input.value).toBe('')
  })
})
