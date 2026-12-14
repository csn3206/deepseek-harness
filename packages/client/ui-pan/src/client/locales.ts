/** `pan` namespace dictionaries. */

/** Dictionary namespace owned by this plugin. */
export const NS = 'pan'

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'panel.title': 'PAN 智能体网络',
  'panel.subtitle': '路由拓扑、双记忆树与半双工问询',
  'action.refresh': '刷新',
  'action.send': '发送',
  'composer.placeholder': '给所选智能体发消息…',
  'agent.online': '在线',
  'agent.offline': '离线',
  'section.topology': '路由拓扑',
  'section.memory': '双记忆树',
  'section.inquiries': '半双工问询',
  'memory.internal': '对内记忆',
  'memory.common': '内部对外',
  'memory.teams': '团队对外',
  'inquiry.empty': '暂无问询',
  'workspace.empty': '智能体离线或暂无数据',
  'session.count': '{count} 个会话',
  'updatedAt': '更新于 {time}',
} as const

/** English dictionary, key-identical to the Chinese source. */
export const en: Record<PanKey, string> = {
  "panel.title": "PAN agent network",
  "panel.subtitle": "Routing topology, dual-memory tree, and half-duplex inquiries",
  "action.refresh": "Refresh",
  "action.send": "Send",
  "composer.placeholder": "Message the selected agent…",
  "agent.online": "Online",
  "agent.offline": "Offline",
  "section.topology": "Routing topology",
  "section.memory": "Dual-memory tree",
  "section.inquiries": "Half-duplex inquiries",
  "memory.internal": "Internal memory",
  "memory.common": "Common external",
  "memory.teams": "Team external",
  "inquiry.empty": "No inquiries yet",
  "workspace.empty": "Agent offline or no data",
  "session.count": "{count} sessions",
  "updatedAt": "Updated {time}"
}

/** Key domain of the `pan` namespace (zh is the source of truth). */
export type PanKey = keyof typeof zh

/** Japanese copy, checked against the Chinese keys. */
export const ja = {
  'panel.title': 'PAN エージェントネットワーク',
  'panel.subtitle': 'ルーティングトポロジ、二重メモリツリー、半二重問い合わせ',
  'action.refresh': '更新',
  'action.send': '送信',
  'composer.placeholder': '選択したエージェントにメッセージ…',
  'agent.online': 'オンライン',
  'agent.offline': 'オフライン',
  'section.topology': 'ルーティングトポロジ',
  'section.memory': '二重メモリツリー',
  'section.inquiries': '半二重問い合わせ',
  'memory.internal': '内部メモリ',
  'memory.common': '共通外部',
  'memory.teams': 'チーム外部',
  'inquiry.empty': '問い合わせはまだありません',
  'workspace.empty': 'エージェントがオフラインかデータがありません',
  'session.count': '{count} 件のセッション',
  'updatedAt': '{time} に更新',
} as const

/** Spanish dictionary, checked against the Chinese keys. */
export const es = {
  'panel.title': 'Red de agentes PAN',
  'panel.subtitle': 'Topología de enrutamiento, árbol de memoria dual y consultas semidúplex',
  'action.refresh': 'Actualizar',
  'action.send': 'Enviar',
  'composer.placeholder': 'Mensaje al agente seleccionado…',
  'agent.online': 'En línea',
  'agent.offline': 'Sin conexión',
  'section.topology': 'Topología de enrutamiento',
  'section.memory': 'Árbol de memoria dual',
  'section.inquiries': 'Consultas semidúplex',
  'memory.internal': 'Memoria interna',
  'memory.common': 'Externo común',
  'memory.teams': 'Externo del equipo',
  'inquiry.empty': 'Aún no hay consultas',
  'workspace.empty': 'Agente sin conexión o sin datos',
  'session.count': '{count} sesiones',
  'updatedAt': 'Actualizado {time}',
} as const

/** French dictionary, checked against the Chinese keys. */
export const fr = {
  'panel.title': 'Réseau d’agents PAN',
  'panel.subtitle': 'Topologie de routage, arbre de mémoire dual et demandes semi-duplex',
  'action.refresh': 'Actualiser',
  'action.send': 'Envoyer',
  'composer.placeholder': 'Message à l’agent sélectionné…',
  'agent.online': 'En ligne',
  'agent.offline': 'Hors ligne',
  'section.topology': 'Topologie de routage',
  'section.memory': 'Arbre de mémoire double',
  'section.inquiries': 'Demandes semi-duplex',
  'memory.internal': 'Mémoire interne',
  'memory.common': 'Externe commun',
  'memory.teams': 'Externe d’équipe',
  'inquiry.empty': 'Aucune demande pour le moment',
  'workspace.empty': 'Agent hors ligne ou aucune donnée',
  'session.count': '{count} sessions',
  'updatedAt': 'Mis à jour {time}',
} as const

/** German dictionary, checked against the Chinese keys. */
export const de = {
  'panel.title': 'PAN-Agentennetzwerk',
  'panel.subtitle': 'Routing-Topologie, Dual-Memory-Baum und Halb-Duplex-Anfragen',
  'action.refresh': 'Aktualisieren',
  'action.send': 'Senden',
  'composer.placeholder': 'Nachricht an den ausgewählten Agenten…',
  'agent.online': 'Online',
  'agent.offline': 'Offline',
  'section.topology': 'Routing-Topologie',
  'section.memory': 'Dual-Memory-Baum',
  'section.inquiries': 'Halb-Duplex-Anfragen',
  'memory.internal': 'Interner Speicher',
  'memory.common': 'Gemeinsam extern',
  'memory.teams': 'Team extern',
  'inquiry.empty': 'Noch keine Anfragen',
  'workspace.empty': 'Agent offline oder keine Daten',
  'session.count': '{count} Sitzungen',
  'updatedAt': 'Aktualisiert {time}',
} as const

/** Russian dictionary, checked against the Chinese keys. */
export const ru = {
  'panel.title': 'Сеть агентов PAN',
  'panel.subtitle': 'Топология маршрутизации, дерево двойной памяти и полудуплексные запросы',
  'action.refresh': 'Обновить',
  'action.send': 'Отправить',
  'composer.placeholder': 'Сообщение выбранному агенту…',
  'agent.online': 'В сети',
  'agent.offline': 'Не в сети',
  'section.topology': 'Топология маршрутизации',
  'section.memory': 'Дерево двойной памяти',
  'section.inquiries': 'Полудуплексные запросы',
  'memory.internal': 'Внутренняя память',
  'memory.common': 'Общее внешнее',
  'memory.teams': 'Командное внешнее',
  'inquiry.empty': 'Запросов пока нет',
  'workspace.empty': 'Агент не в сети или нет данных',
  'session.count': 'Сессий: {count}',
  'updatedAt': 'Обновлено {time}',
} as const

/** Portuguese dictionary, checked against the Chinese keys. */
export const pt = {
  'panel.title': 'Rede de agentes PAN',
  'panel.subtitle': 'Topologia de roteamento, árvore de memória dupla e consultas half-duplex',
  'action.refresh': 'Atualizar',
  'action.send': 'Enviar',
  'composer.placeholder': 'Mensagem ao agente selecionado…',
  'agent.online': 'Online',
  'agent.offline': 'Offline',
  'section.topology': 'Topologia de roteamento',
  'section.memory': 'Árvore de memória dupla',
  'section.inquiries': 'Consultas half-duplex',
  'memory.internal': 'Memória interna',
  'memory.common': 'Externa comum',
  'memory.teams': 'Externa da equipe',
  'inquiry.empty': 'Nenhuma consulta ainda',
  'workspace.empty': 'Agente offline ou sem dados',
  'session.count': '{count} sessões',
  'updatedAt': 'Atualizado {time}',
} as const

