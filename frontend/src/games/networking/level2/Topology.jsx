import {
  ReactFlow,
  Controls,
  Background,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useState, useRef } from 'react'
export default function Topology({ v, s, set }) {
  const undo = useRef([]),
    redo = useRef([])
  const [first, pick] = useState()
  const nodes = s.nodes || [],
    edges = s.edges || []
  function commit(value) {
    undo.current.push(s)
    redo.current = []
    set(value)
  }
  function connect(connection) {
    if (connection.source === connection.target) return
    commit({ nodes, edges: addEdge({ ...connection, animated: true }, edges) })
  }
  function add(label) {
    const i = nodes.length
    commit({
      edges,
      nodes: [
        ...nodes,
        {
          id: crypto.randomUUID(),
          data: { label },
          position: { x: 35 + (i % 3) * 185, y: 35 + Math.floor(i / 3) * 115 },
        },
      ],
    })
  }
  function tap(_, node) {
    if (!first) pick(node.id)
    else {
      connect({ source: first, target: node.id })
      pick(null)
    }
  }
  return (
    <div className="stack">
      <h3>
        {v.shape} • {nodes.length}/{v.count} devices
      </h3>
      <div className="options">
        {['PC', 'Switch', 'Bus'].map((t) => (
          <button key={t} disabled={nodes.length >= v.count} onClick={() => add(t)}>
            + {t}
          </button>
        ))}
        <button
          disabled={!undo.current.length}
          onClick={() => {
            redo.current.push(s)
            set(undo.current.pop())
            pick(null)
          }}
        >
          Undo
        </button>
        <button
          disabled={!redo.current.length}
          onClick={() => {
            undo.current.push(s)
            set(redo.current.pop())
            pick(null)
          }}
        >
          Redo
        </button>
        <button
          onClick={() => {
            commit({})
            pick(null)
          }}
        >
          Reset canvas
        </button>
      </div>
      <div style={{ height: 365 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={(changes) =>
            set((p) => ({ ...p, nodes: applyNodeChanges(changes, p.nodes || []) }))
          }
          onEdgesChange={(changes) =>
            set((p) => ({ ...p, edges: applyEdgeChanges(changes, p.edges || []) }))
          }
          onConnect={connect}
          onNodeClick={tap}
          onNodeDragStart={() => undo.current.push(s)}
          minZoom={0.35}
          defaultViewport={{ x: 5, y: 10, zoom: 0.8 }}
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
      <small>
        {first
          ? 'Select the other end of the link.'
          : 'Tap two devices or drag between handles. Select a link and press Backspace to remove it.'}
      </small>
    </div>
  )
}
