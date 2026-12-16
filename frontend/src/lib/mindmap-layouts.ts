import dagre from '@dagrejs/dagre';
import { MarkerType, type Node, type Edge } from '@xyflow/react';
import type { MindMapData } from './mindmap';

export type LayoutMode = 'tree' | 'radial' | 'grid';

const NODE_WIDTH = 180;
const NODE_HEIGHT = 64;

export function applyLayout(
  data: MindMapData,
  mode: LayoutMode
): { nodes: Node[]; edges: Edge[] } {
  const positions = computePositions(data, mode);
  const nodes: Node[] = data.nodes.map((n) => ({
    id: n.id,
    type: 'concept',
    position: positions.get(n.id) || { x: 0, y: 0 },
    data: { label: n.label, type: n.type },
  }));
  const edges: Edge[] = data.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.source,
    target: e.target,
    label: e.label,
    type: 'smoothstep',
    markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
    style: { stroke: '#64748b', strokeWidth: 1.5 },
    labelStyle: { fontSize: 10, fill: '#94a3b8', fontWeight: 600 },
    labelBgStyle: { fill: '#1e293b', fillOpacity: 0.9 },
    labelBgPadding: [6, 3] as [number, number],
    labelBgBorderRadius: 4,
  }));
  return { nodes, edges };
}

function computePositions(
  data: MindMapData,
  mode: LayoutMode
): Map<string, { x: number; y: number }> {
  if (mode === 'tree') return computeTreeLayout(data);
  if (mode === 'radial') return computeRadialLayout(data);
  return computeGridLayout(data);
}

function computeTreeLayout(
  data: MindMapData
): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 50, ranksep: 70, marginx: 30, marginy: 30 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of data.nodes) g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  for (const e of data.edges) g.setEdge(e.source, e.target);
  dagre.layout(g);
  const positions = new Map<string, { x: number; y: number }>();
  for (const n of data.nodes) {
    const pos = g.node(n.id);
    positions.set(n.id, {
      x: pos ? pos.x - NODE_WIDTH / 2 : 0,
      y: pos ? pos.y - NODE_HEIGHT / 2 : 0,
    });
  }
  return positions;
}

function computeRadialLayout(
  data: MindMapData
): Map<string, { x: number; y: number }> {
  const childrenMap = new Map<string, string[]>();
  const parentCount = new Map<string, number>();
  for (const n of data.nodes) {
    childrenMap.set(n.id, []);
    parentCount.set(n.id, 0);
  }
  for (const e of data.edges) {
    childrenMap.get(e.source)?.push(e.target);
    parentCount.set(e.target, (parentCount.get(e.target) || 0) + 1);
  }

  const roots = data.nodes.filter((n) => parentCount.get(n.id) === 0);
  const root = roots[0] || data.nodes[0];
  if (!root) return new Map();

  const levels = new Map<string, number>();
  const queue: string[] = [root.id];
  levels.set(root.id, 0);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curLevel = levels.get(cur)!;
    for (const child of childrenMap.get(cur) || []) {
      if (!levels.has(child)) {
        levels.set(child, curLevel + 1);
        queue.push(child);
      }
    }
  }

  const levelGroups = new Map<number, string[]>();
  for (const n of data.nodes) {
    const lvl = levels.get(n.id) ?? 999;
    if (!levelGroups.has(lvl)) levelGroups.set(lvl, []);
    levelGroups.get(lvl)!.push(n.id);
  }

  const centerX = 500;
  const centerY = 500;
  const levelRadius = 220;
  const positions = new Map<string, { x: number; y: number }>();

  const sortedLevels = Array.from(levelGroups.keys()).sort((a, b) => a - b);
  for (const lvl of sortedLevels) {
    const ids = levelGroups.get(lvl)!;
    if (lvl === 0) {
      positions.set(ids[0], {
        x: centerX - NODE_WIDTH / 2,
        y: centerY - NODE_HEIGHT / 2,
      });
    } else {
      const radius = lvl * levelRadius;
      const count = ids.length;
      ids.forEach((id, i) => {
        const angle = (2 * Math.PI * i) / count - Math.PI / 2;
        positions.set(id, {
          x: centerX + radius * Math.cos(angle) - NODE_WIDTH / 2,
          y: centerY + radius * Math.sin(angle) - NODE_HEIGHT / 2,
        });
      });
    }
  }
  return positions;
}

function computeGridLayout(
  data: MindMapData
): Map<string, { x: number; y: number }> {
  const cols = Math.ceil(Math.sqrt(data.nodes.length));
  const positions = new Map<string, { x: number; y: number }>();
  data.nodes.forEach((n, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    positions.set(n.id, {
      x: col * (NODE_WIDTH + 60),
      y: row * (NODE_HEIGHT + 60),
    });
  });
  return positions;
}