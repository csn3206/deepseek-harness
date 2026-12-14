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
  it('renders empty states for an online agent without workspaces or inquiries', () => {
    const empty: PanSnapshot = {
      updatedAt: 0,
      agents: [
        {
          id: 'alice', label: 'alice', baseUrl: 'http://127.0.0.1:4011', online: true,
          workspaces: [{ key: 'w1', title: '仅标题工作区' }],
          internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [], inquiries: [],
        },
      ],
    }
    render(<PanPanel {...makeProps(vi.fn(async () => true))} usePan={(select) => select(empty)} />)
    expect(screen.getByText(/仅标题工作区/)).toBeTruthy()
    expect(screen.getByText(zh['inquiry.empty'])).toBeTruthy()
  })
  it('falls back to configured agents when the snapshot is empty and guards empty sends', () => {
    const emptySnap: PanSnapshot = { updatedAt: 0, agents: [] }
    const sendChat = vi.fn(async () => true)
    render(<PanPanel {...makeProps(sendChat)} usePan={(select) => select(emptySnap)} />)
    expect(screen.getByText(zh['workspace.empty'])).toBeTruthy()
    fireEvent.click(screen.getByText(zh['action.send']))
    expect(sendChat).not.toHaveBeenCalled()
  })

  it('renders key-only workspace titles and the empty-workspace notice', () => {
    const keyOnly: PanSnapshot = {
      updatedAt: 0,
      agents: [
        {
          id: 'alice', label: 'alice', baseUrl: 'http://127.0.0.1:4011', online: true,
          workspaces: [{ key: 'w-only-key', topics: [] }],
          internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [], inquiries: [],
        },
        {
          id: 'bob', label: 'bob', baseUrl: 'http://127.0.0.1:15001', online: true,
          workspaces: [],
          internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [], inquiries: [],
        },
      ],
    }
    render(<PanPanel {...makeProps(vi.fn(async () => true))} usePan={(select) => select(keyOnly)} />)
    expect(screen.getByText(/w-only-key/)).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: /bob/ }))
    expect(screen.getAllByText(zh['workspace.empty']).length).toBeGreaterThan(0)
  })
  it('renders with no configured agents and ignores send attempts', () => {
    const sendChat = vi.fn(async () => true)
    const emptySnap: PanSnapshot = { updatedAt: 0, agents: [] }
    render(<PanPanel {...makeProps(sendChat)} agents={[]} usePan={(select) => select(emptySnap)} />)
    expect(screen.getByText(zh['workspace.empty'])).toBeTruthy()
    const input = screen.getByPlaceholderText(zh['composer.placeholder']) as HTMLInputElement
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(sendChat).not.toHaveBeenCalled()
  })

  it('renders a workspace with neither key nor title', () => {
    const bare: PanSnapshot = {
      updatedAt: 0,
      agents: [
        {
          id: 'alice', label: 'alice', baseUrl: 'http://127.0.0.1:4011', online: true,
          workspaces: [{}],
          internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [], inquiries: [],
        },
      ],
    }
    const view = render(<PanPanel {...makeProps(vi.fn(async () => true))} usePan={(select) => select(bare)} />)
    expect(view.container.textContent).toContain(zh['section.topology'])
  })
  it('renders topology, memory counts, and inquiries for the online agent', () => {
    render(<PanPanel {...makeProps(vi.fn(async () => true))} />)
    expect(screen.getByText(zh['panel.title'])).toBeTruthy()
    expect(screen.getByText(/个人 WorkSpace/)).toBeTruthy()
    expect(screen.getByText(/旅行/)).toBeTruthy()
    expect(screen.getByText(/周末出游规划/)).toBeTruthy()
    expect(screen.getByText(new RegExp(zh['memory.common']))).toBeTruthy()
    expect(screen.getByText(/CHECK_SCHEDULE/)).toBeTruthy()
  })

  it('refreshes on demand, switches to an offline agent, and sends on Enter', async () => {
    const sendChat = vi.fn(async () => true)
    const refresh = vi.fn(async () => {})
    const props = makeProps(sendChat)
    render(<PanPanel {...props} refresh={refresh} />)
    fireEvent.click(screen.getByText(zh['action.refresh']))
    expect(refresh).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('tab', { name: /bob/ }))
    expect(screen.getByText(zh['workspace.empty'])).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: /alice/ }))
    const input = screen.getByPlaceholderText(zh['composer.placeholder']) as HTMLInputElement
    fireEvent.change(input, { target: { value: '继续聊聊' } })
    fireEvent.keyDown(input, { key: 'x' })
    expect(sendChat).not.toHaveBeenCalled()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(sendChat).toHaveBeenCalledWith('alice', '继续聊聊')
  })
  it('renders defensive fallbacks for sparse payloads and restores the draft when intake fails', async () => {
    const sparse: PanSnapshot = {
      updatedAt: 0,
      agents: [
        {
          id: 'alice', label: 'alice', baseUrl: 'http://127.0.0.1:4011', online: true,
          workspaces: [{ title: '仅标题工作区', topics: [{ topicId: 't-no-title', sessions: [{ sessionId: 's-x', title: null, workerState: null }] }, { topicId: 't-empty' }] }],
          internalGeneral: 0, internalTopics: 0, internalTeams: 0, commonExternal: 0, teamExternalKeys: [],
          inquiries: [{ inquiryId: 'inq-x' }],
        },
      ],
    }
    const sendChat = vi.fn(async () => false)
    const props = makeProps(sendChat)
    render(<PanPanel {...props} usePan={(select) => select(sparse)} />)
    expect(screen.getByText(/仅标题工作区/)).toBeTruthy()
    expect(screen.getByText(/t-no-title/)).toBeTruthy()
    expect(screen.getByText(/s-x/)).toBeTruthy()
    const input = screen.getByPlaceholderText(zh['composer.placeholder']) as HTMLInputElement
    fireEvent.change(input, { target: { value: '你好' } })
    fireEvent.click(screen.getByText(zh['action.send']))
    await vi.waitFor(() => { expect(input.value).toBe('你好') })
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
