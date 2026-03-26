import { createFileRoute } from '@tanstack/react-router'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ReactFlow,
  Background,
  Controls,
  type Edge,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  Handle,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

export const Route = createFileRoute('/mvp')({
  component: TechSimplifyBindMountVolumeMVP,
})

type FileItem = {
  name: string
  content: string
}

type BoxNodeData = {
  title: string
  subtitle: string
  files?: FileItem[]
  tone: 'cyan' | 'violet' | 'slate'
  kind?: 'host' | 'container' | 'volume' | 'note'
  isOffline?: boolean
}

type AccentTone = 'cyan' | 'violet'

type DemoState = {
  hostFiles: FileItem[]
  bindContainerAlive: boolean
  volumeContainerAlive: boolean
  namedVolumeFiles: FileItem[]
  eventLog: string[]
}

const INITIAL_HOST_FILES: FileItem[] = [
  { name: 'app.js', content: "console.log('Hello from host')" },
  { name: 'config.json', content: '{ "env": "dev" }' },
]

const INITIAL_VOLUME_FILES: FileItem[] = [
  { name: 'db.sqlite', content: 'users: 12 records' },
  { name: 'meta.txt', content: 'created by container' },
]

const nodeTypes = {
  storage: memo(StorageNode),
}

export default function TechSimplifyBindMountVolumeMVP() {
  const [state, setState] = useState<DemoState>({
    hostFiles: INITIAL_HOST_FILES,
    bindContainerAlive: true,
    volumeContainerAlive: true,
    namedVolumeFiles: INITIAL_VOLUME_FILES,
    eventLog: [
      'System started: bind mount container and named volume container are running.',
    ],
  })

  const pushLog = useCallback((message: string) => {
    setState((prev) => ({
      ...prev,
      eventLog: [message, ...prev.eventLog].slice(0, 8),
    }))
  }, [])

  const editHostFile = useCallback(() => {
    setState((prev) => {
      const nextFiles = prev.hostFiles.map((file) =>
        file.name === 'app.js'
          ? {
              ...file,
              content:
                file.content === "console.log('Hello from host')"
                  ? "console.log('Host file edited: container sees this instantly')"
                  : "console.log('Hello from host')",
            }
          : file,
      )

      return {
        ...prev,
        hostFiles: nextFiles,
        eventLog: [
          'Bind mount: file edited on host, container view changed immediately.',
          ...prev.eventLog,
        ].slice(0, 8),
      }
    })
  }, [])

  const deleteBindContainer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      bindContainerAlive: false,
      eventLog: [
        'Bind mount: container deleted, but host folder still exists unchanged.',
        ...prev.eventLog,
      ].slice(0, 8),
    }))
  }, [])

  const recreateBindContainer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      bindContainerAlive: true,
      eventLog: [
        'Bind mount: container recreated and it sees the same current host files again.',
        ...prev.eventLog,
      ].slice(0, 8),
    }))
  }, [])

  const deleteVolumeContainer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      volumeContainerAlive: false,
      eventLog: [
        'Named volume: container deleted, but Docker volume and its data remain.',
        ...prev.eventLog,
      ].slice(0, 8),
    }))
  }, [])

  const recreateVolumeContainer = useCallback(() => {
    setState((prev) => ({
      ...prev,
      volumeContainerAlive: true,
      eventLog: [
        'Named volume: container recreated and mounts the same persisted volume data.',
        ...prev.eventLog,
      ].slice(0, 8),
    }))
  }, [])

  const resetDemo = useCallback(() => {
    setState({
      hostFiles: INITIAL_HOST_FILES,
      bindContainerAlive: true,
      volumeContainerAlive: true,
      namedVolumeFiles: INITIAL_VOLUME_FILES,
      eventLog: ['System reset to initial state.'],
    })
  }, [])

  const bindNodes = useMemo<Node<BoxNodeData>[]>(() => {
    const nodes: Node<BoxNodeData>[] = [
      {
        id: 'bind-host',
        type: 'storage',
        position: { x: 20, y: 120 },
        data: {
          title: 'Host folder ./src',
          subtitle: 'Real files on your machine',
          files: state.hostFiles,
          tone: 'cyan',
          kind: 'host',
        },
      },
      {
        id: 'bind-note',
        type: 'storage',
        position: { x: 360, y: 15 },
        data: {
          title: 'Bind mount',
          subtitle: 'Container is directly seeing host files',
          tone: 'slate',
          kind: 'note',
        },
        draggable: false,
        selectable: false,
      },
    ]

    if (state.bindContainerAlive) {
      nodes.push({
        id: 'bind-container',
        type: 'storage',
        position: { x: 700, y: 120 },
        data: {
          title: 'Container /app',
          subtitle: 'Same files, new process space',
          files: state.hostFiles,
          tone: 'cyan',
          kind: 'container',
        },
      })
    } else {
      nodes.push({
        id: 'bind-container-offline',
        type: 'storage',
        position: { x: 700, y: 140 },
        data: {
          title: 'Container deleted',
          subtitle: 'Host files are still there',
          tone: 'slate',
          kind: 'container',
          isOffline: true,
        },
        draggable: false,
      })
    }

    return nodes
  }, [state.bindContainerAlive, state.hostFiles])

  const bindEdges = useMemo<Edge[]>(() => {
    const target = state.bindContainerAlive
      ? 'bind-container'
      : 'bind-container-offline'

    return [
      buildMountedEdge('bind-host', target, 'Host path mounted into container', 'cyan'),
    ]
  }, [state.bindContainerAlive])

  const volumeNodes = useMemo<Node<BoxNodeData>[]>(() => {
    const nodes: Node<BoxNodeData>[] = [
      {
        id: 'volume-store',
        type: 'storage',
        position: { x: 20, y: 120 },
        data: {
          title: 'Docker Volume app_data',
          subtitle: 'Managed by Docker, not your project folder',
          files: state.namedVolumeFiles,
          tone: 'violet',
          kind: 'volume',
        },
      },
      {
        id: 'volume-note',
        type: 'storage',
        position: { x: 350, y: 15 },
        data: {
          title: 'Named volume',
          subtitle: 'Data lives beyond the container lifecycle',
          tone: 'slate',
          kind: 'note',
        },
        draggable: false,
        selectable: false,
      },
    ]

    if (state.volumeContainerAlive) {
      nodes.push({
        id: 'volume-container',
        type: 'storage',
        position: { x: 700, y: 120 },
        data: {
          title: 'Container /data',
          subtitle: 'Runtime process mounting persisted data',
          files: state.namedVolumeFiles,
          tone: 'violet',
          kind: 'container',
        },
      })
    } else {
      nodes.push({
        id: 'volume-container-offline',
        type: 'storage',
        position: { x: 700, y: 140 },
        data: {
          title: 'Container deleted',
          subtitle: 'Volume and data are still alive',
          tone: 'slate',
          kind: 'container',
          isOffline: true,
        },
        draggable: false,
      })
    }

    return nodes
  }, [state.namedVolumeFiles, state.volumeContainerAlive])

  const volumeEdges = useMemo<Edge[]>(() => {
    const target = state.volumeContainerAlive
      ? 'volume-container'
      : 'volume-container-offline'

    return [
      buildMountedEdge('volume-store', target, 'Docker mounts the same volume again', 'violet'),
    ]
  }, [state.volumeContainerAlive])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-3"
        >
          <div className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-sm text-cyan-200">
            Tech Simplify Interactive MVP
          </div>
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
            Bind Mount vs Named Volume
          </h1>
          <p className="max-w-4xl text-base leading-7 text-slate-300 md:text-lg">
            Bản nâng cấp này biến phần giải thích tĩnh thành playground trực quan: sửa file ở host để thấy bind mount cập nhật ngay, xóa container để thấy volume vẫn giữ nguyên, rồi recreate container để hiểu dữ liệu nào quay lại theo cách nào.
          </p>
        </motion.header>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ConceptCard
            title="Bind Mount"
            subtitle="Host folder ↔ Container folder"
            bullets={[
              'Container đang nhìn trực tiếp vào file thật trên host.',
              'Edit file ở host thì container thấy ngay, không cần copy lại.',
              'Cực hợp cho dev local, hot reload, sửa code nhanh.',
              'Điểm tựa là path thật trên máy bạn.',
            ]}
          />
          <ConceptCard
            title="Named Volume"
            subtitle="Docker-managed storage"
            bullets={[
              'Dữ liệu sống trong vùng lưu trữ do Docker quản lý.',
              'Không gắn chặt với folder project của bạn.',
              'Rất hợp cho database, uploads, dữ liệu runtime.',
              'Xóa container không đồng nghĩa xóa volume.',
            ]}
          />
        </section>

        <section className="grid grid-cols-1 gap-8 xl:grid-cols-2">
          <InteractiveDiagramCard
            title="Demo 1: Bind Mount"
            accent="cyan"
            command="docker run -v $(pwd)/src:/app node-app"
            description="Cùng một bộ file trên host được mount trực tiếp vào container. Vì container chỉ đang nhìn vào host path, edit ở host là container đổi theo ngay."
            actions={
              <div className="flex flex-wrap gap-3">
                <ActionButton tone="cyan" onClick={editHostFile}>
                  Edit host file
                </ActionButton>
                {state.bindContainerAlive ? (
                  <ActionButton tone="slate" onClick={deleteBindContainer}>
                    Delete container
                  </ActionButton>
                ) : (
                  <ActionButton tone="cyan" onClick={recreateBindContainer}>
                    Recreate container
                  </ActionButton>
                )}
              </div>
            }
            footer="Bind mount logic: container có thể chết rồi tạo lại, nhưng nó vẫn thấy file hiện tại của host vì host mới là nơi giữ file gốc."
          >
            <AnimatedFlow
              key={`bind-${state.bindContainerAlive}-${state.hostFiles[0]?.content}`}
              nodes={bindNodes}
              edges={bindEdges}
              tone="cyan"
            />
          </InteractiveDiagramCard>

          <InteractiveDiagramCard
            title="Demo 2: Named Volume"
            accent="violet"
            command="docker run -v app_data:/data postgres"
            description="Dữ liệu không nằm trong source folder bình thường của bạn mà nằm trong volume do Docker quản lý. Xóa container không chạm tới volume nếu bạn không xóa volume riêng."
            actions={
              <div className="flex flex-wrap gap-3">
                {state.volumeContainerAlive ? (
                  <ActionButton tone="slate" onClick={deleteVolumeContainer}>
                    Delete container
                  </ActionButton>
                ) : (
                  <ActionButton tone="violet" onClick={recreateVolumeContainer}>
                    Recreate container
                  </ActionButton>
                )}
              </div>
            }
            footer="Named volume logic: container sống rồi chết, nhưng volume vẫn ở đó. Tạo container mới và mount lại thì data cũ quay lại."
          >
            <AnimatedFlow
              key={`volume-${state.volumeContainerAlive}`}
              nodes={volumeNodes}
              edges={volumeEdges}
              tone="violet"
            />
          </InteractiveDiagramCard>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 md:p-8">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">Event log</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Theo dõi từng hành động để thấy logic sống của dữ liệu.
                </p>
              </div>
              <ActionButton tone="slate" onClick={resetDemo}>
                Reset demo
              </ActionButton>
            </div>
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {state.eventLog.map((item) => (
                  <motion.div
                    key={item}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm leading-7 text-slate-200"
                  >
                    {item}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <MiniBox
              title="Mental model nhớ nhanh"
              content="Bind mount là cho container nhìn thẳng vào folder thật của máy bạn. Named volume là cất dữ liệu vào kho do Docker quản lý."
            />
            <MiniBox
              title="Điểm khác nhau quan trọng nhất"
              content="Bind mount phụ thuộc host path. Named volume phụ thuộc Docker volume. Cả hai đều mount vào container, nhưng nguồn sống của dữ liệu khác nhau."
            />
            <MiniBox
              title="Mở rộng tiếp theo"
              content="Sau bài này, bạn nên làm tiếp port mapping, image vs container, rồi Docker network để người mới có bức tranh Docker đầy đủ hơn."
            />
          </div>
        </section>
      </div>
    </div>
  )
}

function AnimatedFlow({
  nodes,
  edges,
  tone,
}: {
  nodes: Node<BoxNodeData>[]
  edges: Edge[]
  tone: AccentTone
}) {
  const [pulse, setPulse] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPulse((prev) => prev + 1)
    }, 1800)

    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={18} size={1} color="rgba(148,163,184,0.14)" />
        <Controls showInteractive={false} />
      </ReactFlow>

      <motion.div
        key={pulse}
        initial={{ left: '22%', opacity: 0 }}
        animate={{ left: '72%', opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
        className={[
          'pointer-events-none absolute top-[50.5%] h-3 w-3 -translate-y-1/2 rounded-full blur-[1px]',
          tone === 'cyan' ? 'bg-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.85)]' : 'bg-violet-300 shadow-[0_0_24px_rgba(196,181,253,0.85)]',
        ].join(' ')}
      />
    </div>
  )
}

function StorageNode({ data }: NodeProps<BoxNodeData>) {
  const toneClasses = getToneClasses(data.tone)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{
        opacity: data.isOffline ? 0.55 : 1,
        scale: 1,
        y: 0,
      }}
      transition={{ duration: 0.3 }}
      className={[
        'min-w-[260px] max-w-[290px] rounded-3xl border p-4 shadow-2xl backdrop-blur-sm',
        toneClasses.wrapper,
        data.kind === 'note' ? 'min-w-[240px] max-w-[240px]' : '',
      ].join(' ')}
    >
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !border-0 !bg-slate-500" />
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !border-0 !bg-slate-500" />

      <div className="space-y-1">
        <div className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
          {data.kind ?? 'node'}
        </div>
        <div className="text-lg font-semibold text-slate-100">{data.title}</div>
        <p className="text-sm leading-6 text-slate-300">{data.subtitle}</p>
      </div>

      {data.files && data.files.length > 0 ? (
        <div className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {data.files.map((file) => (
              <motion.div
                key={`${file.name}-${file.content}`}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="rounded-2xl border border-white/10 bg-black/20 p-3"
              >
                <div className="text-sm font-semibold text-slate-100">{file.name}</div>
                <div className="mt-1 break-all text-xs leading-6 text-slate-300">
                  {file.content}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : null}
    </motion.div>
  )
}

function ConceptCard({
  title,
  subtitle,
  bullets,
}: {
  title: string
  subtitle: string
  bullets: string[]
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/20"
    >
      <div className="mb-4 space-y-2">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="text-slate-400">{subtitle}</p>
      </div>
      <ul className="space-y-3 text-slate-200">
        {bullets.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="mt-1 h-2.5 w-2.5 rounded-full bg-slate-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </motion.div>
  )
}

function InteractiveDiagramCard({
  title,
  accent,
  command,
  description,
  actions,
  footer,
  children,
}: {
  title: string
  accent: AccentTone
  command: string
  description: string
  actions: React.ReactNode
  footer: string
  children: React.ReactNode
}) {
  const accentClass =
    accent === 'cyan'
      ? 'from-cyan-500/20 to-cyan-400/5 border-cyan-500/30'
      : 'from-violet-500/20 to-violet-400/5 border-violet-500/30'

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      className={`space-y-6 rounded-3xl border bg-gradient-to-br p-6 md:p-8 ${accentClass}`}
    >
      <div className="space-y-3">
        <h3 className="text-2xl font-semibold">{title}</h3>
        <code className="block overflow-x-auto rounded-xl bg-black/30 px-4 py-3 text-sm text-slate-200">
          {command}
        </code>
        <p className="leading-7 text-slate-200">{description}</p>
      </div>

      {actions}
      {children}

      <p className="leading-7 text-slate-200">{footer}</p>
    </motion.div>
  )
}

function MiniBox({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h4 className="mb-2 text-lg font-semibold">{title}</h4>
      <p className="leading-7 text-slate-300">{content}</p>
    </div>
  )
}

function ActionButton({
  children,
  onClick,
  tone,
}: {
  children: React.ReactNode
  onClick: () => void
  tone: 'cyan' | 'violet' | 'slate'
}) {
  const styles = {
    cyan: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-100 hover:bg-cyan-400/20',
    violet:
      'border-violet-400/30 bg-violet-400/10 text-violet-100 hover:bg-violet-400/20',
    slate: 'border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-700/80',
  }

  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      onClick={onClick}
      className={`rounded-2xl border px-4 py-3 text-sm font-medium transition ${styles[tone]}`}
    >
      {children}
    </motion.button>
  )
}

function buildMountedEdge(
  source: string,
  target: string,
  label: string,
  tone: AccentTone,
): Edge {
  return {
    id: `${source}-${target}`,
    source,
    target,
    type: 'smoothstep',
    animated: true,
    label,
    labelStyle: {
      fill: '#cbd5e1',
      fontSize: 12,
      fontWeight: 500,
    },
    style: {
      stroke: tone === 'cyan' ? '#22d3ee' : '#a78bfa',
      strokeWidth: 2,
    },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: tone === 'cyan' ? '#22d3ee' : '#a78bfa',
    },
  }
}

function getToneClasses(tone: BoxNodeData['tone']) {
  switch (tone) {
    case 'cyan':
      return {
        wrapper:
          'border-cyan-400/30 bg-cyan-500/10 shadow-[0_12px_40px_rgba(8,145,178,0.18)]',
      }
    case 'violet':
      return {
        wrapper:
          'border-violet-400/30 bg-violet-500/10 shadow-[0_12px_40px_rgba(109,40,217,0.18)]',
      }
    default:
      return {
        wrapper:
          'border-slate-700 bg-slate-900/95 shadow-[0_12px_40px_rgba(15,23,42,0.35)]',
      }
  }
}
