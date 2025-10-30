import React, { useMemo, useState, useCallback, useEffect } from 'react';
import ReactFlow, { Background, Controls, MiniMap, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';

// spacing
const LEAF_AXIS_UNIT = 160; // spacing across siblings (columns/rows)
const DEPTH_UNIT = 110;     // spacing between levels

const palettes = {
  light: {
    canvas: '#ffffff',
    grid: '#e5e7eb',
    text: '#111827',
    edge: '#a0a4ae',
    object: { bg: '#E7F2FF', border: '#2F80ED' },
    array: { bg: '#FFF3E0', border: '#F2994A' },
    primitive: { bg: '#EAF7E9', border: '#27AE60' },
    minimapMask: 'rgba(240,240,240,0.7)',
  },
  dark: {
    canvas: '#0f141b',
    grid: '#2b3240',
    text: '#e5e7eb',
    edge: '#778199',
    object: { bg: '#1f2b3e', border: '#4ea3ff' },
    array: { bg: '#372814', border: '#ffb662' },
    primitive: { bg: '#1c3126', border: '#5bd88f' },
    minimapMask: 'rgba(17,17,17,0.7)',
  },
};

function getType(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function buildTree(value, key = 'root', path = 'r') {
  const type = getType(value);
  const node = {
    id: path,
    key,
    type,
    value: type === 'object' || type === 'array' ? undefined : value,
    children: [],
  };

  if (type === 'object') {
    for (const k of Object.keys(value)) {
      node.children.push(buildTree(value[k], k, `${path}.${k}`));
    }
  } else if (type === 'array') {
    for (let i = 0; i < value.length; i++) {
      node.children.push(buildTree(value[i], String(i), `${path}[${i}]`));
    }
  }
  return node;
}

function computeWidths(node, collapsedSet, widthMap) {
  // width in "leaf columns"
  const collapsed = collapsedSet.has(node.id);
  if (collapsed || node.children.length === 0) {
    widthMap.set(node.id, 1);
    return 1;
  }
  let sum = 0;
  for (const c of node.children) sum += computeWidths(c, collapsedSet, widthMap);
  widthMap.set(node.id, sum || 1);
  return widthMap.get(node.id);
}

function formatLabel(node, isCollapsed) {
  const hasChildren = node.children.length > 0;
  const caret = hasChildren ? (isCollapsed ? '▶' : '▼') : '•';
  const t = node.type;

  if (t === 'object') return `${caret} ${node.key} {${node.children.length}}`;
  if (t === 'array') return `${caret} ${node.key} [${node.children.length}]`;

  let v = node.value;
  if (t === 'string') v = JSON.stringify(v);
  if (t === 'null') v = 'null';
  return `${node.key}: ${v}`;
}

function colorsForType(t, pal) {
  if (t === 'object') return pal.object;
  if (t === 'array') return pal.array;
  return pal.primitive;
}

function buildGraphFromJson(json, collapsedSet, orientation, palette) {
  const root = buildTree(json);
  const widthMap = new Map();
  computeWidths(root, collapsedSet, widthMap);

  const nodes = [];
  const edges = [];
  const hasChildrenSet = new Set();

  function walk(node, leftUnits, depth) {
    const widthUnits = widthMap.get(node.id);
    const centerUnits = leftUnits + (widthUnits - 1) / 2;

    const pos =
      orientation === 'vertical'
        ? { x: centerUnits * LEAF_AXIS_UNIT, y: depth * DEPTH_UNIT }
        : { x: depth * DEPTH_UNIT, y: centerUnits * LEAF_AXIS_UNIT };

    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsedSet.has(node.id);
    const c = colorsForType(node.type, palette);

    nodes.push({
      id: node.id,
      position: pos,
      data: { label: formatLabel(node, isCollapsed), type: node.type, collapsed: isCollapsed },
      draggable: false,
      connectable: false,
      selectable: false,
      style: {
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: palette.text,
        padding: 6,
        borderRadius: 6,
        fontSize: 12,
        whiteSpace: 'nowrap',
      },
    });

    if (hasChildren) hasChildrenSet.add(node.id);

    if (!isCollapsed) {
      let childLeft = leftUnits;
      for (const child of node.children) {
        const cw = widthMap.get(child.id);
        edges.push({
          id: `e-${node.id}-${child.id}`,
          source: node.id,
          target: child.id,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed, height: 14, width: 14 },
          style: { stroke: palette.edge, strokeWidth: 1.4 },
        });
        walk(child, childLeft, depth + 1);
        childLeft += cw;
      }
    }
  }

  walk(root, 0, 0);
  return { nodes, edges, hasChildrenSet };
}

export default function JsonTreeFlow({
  data,
  height = 600,
  theme = 'light',           // 'light' | 'dark'
  orientation = 'vertical',  // 'vertical' | 'horizontal'
}) {
  const [collapsed, setCollapsed] = useState(() => new Set());

  useEffect(() => {
    setCollapsed(new Set());
  }, [data]);

  const palette = palettes[theme] || palettes.light;

  const graph = useMemo(
    () => buildGraphFromJson(data, collapsed, orientation, palette),
    [data, collapsed, orientation, palette]
  );

  const onNodeClick = useCallback(
    (_, node) => {
      if (graph.hasChildrenSet.has(node.id)) {
        setCollapsed(prev => {
          const next = new Set(prev);
          next.has(node.id) ? next.delete(node.id) : next.add(node.id);
          return next;
        });
      }
    },
    [graph.hasChildrenSet]
  );

  const fitViewOptions = useMemo(() => ({ padding: 0.2 }), []);
  const proOptions = useMemo(() => ({ hideAttribution: true }), []);

  return (
    <div style={{ width: '100%', height, background: palette.canvas, borderRadius: 8, overflow: 'hidden' }}>
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        fitView
        fitViewOptions={fitViewOptions}
        proOptions={proOptions}
      >
        <MiniMap
          style={{ backgroundColor: palette.canvas }}
          maskColor={palette.minimapMask}
          nodeStrokeColor={(n) =>
            n?.data?.type === 'object'
              ? palette.object.border
              : n?.data?.type === 'array'
              ? palette.array.border
              : palette.primitive.border
          }
          nodeColor={(n) =>
            n?.data?.type === 'object'
              ? palette.object.bg
              : n?.data?.type === 'array'
              ? palette.array.bg
              : palette.primitive.bg
          }
        />
        <Controls />
        <Background gap={16} color={palette.grid} />
      </ReactFlow>
    </div>
  );
}