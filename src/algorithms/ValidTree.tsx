import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, ChevronDown, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

type MethodId = 'method1' | 'method2' | 'method3';

type GraphNode = {
  id: number;
  x: number;
  y: number;
};

type GraphEdge = {
  source: number;
  target: number;
};

type TestCase = {
  id: string;
  name: string;
  n: number;
  edges: number[][];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
};

type Step = {
  method: MethodId;
  line: number;
  explanation: string;
  adjacency: number[][];
  visited: number[];
  frontier: number[];
  callStack: number[];
  queuePairs: string[];
  currentNode: number | null;
  parentNode: number | null;
  neighbor: number | null;
  u: number | null;
  v: number | null;
  rootU: number | null;
  rootV: number | null;
  parentArr: number[];
  sizeArr: number[];
  components: number;
  result: boolean | null;
  status: 'running' | 'cycle' | 'safe' | 'done';
  activeEdge: GraphEdge | null;
  cycleEdge: GraphEdge | null;
  cycleNodes: number[];
};

const TEST_CASES: TestCase[] = [
  {
    id: 'case1',
    name: 'Case 1: Valid Tree (Branching)',
    n: 5,
    edges: [[0, 1], [0, 2], [1, 3], [1, 4]],
    graphNodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 105, y: 105 },
      { id: 2, x: 225, y: 105 },
      { id: 3, x: 70, y: 195 },
      { id: 4, x: 150, y: 195 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 0, target: 2 },
      { source: 1, target: 3 },
      { source: 1, target: 4 }
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Cycle Present (Invalid)',
    n: 5,
    edges: [[0, 1], [1, 2], [2, 0], [3, 4]],
    graphNodes: [
      { id: 0, x: 80, y: 60 },
      { id: 1, x: 180, y: 60 },
      { id: 2, x: 130, y: 145 },
      { id: 3, x: 55, y: 220 },
      { id: 4, x: 220, y: 220 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 0 },
      { source: 3, target: 4 }
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Disconnected Forest (Invalid)',
    n: 5,
    edges: [[0, 1], [1, 2], [3, 4]],
    graphNodes: [
      { id: 0, x: 65, y: 85 },
      { id: 1, x: 130, y: 85 },
      { id: 2, x: 195, y: 85 },
      { id: 3, x: 95, y: 195 },
      { id: 4, x: 185, y: 195 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 3, target: 4 }
    ]
  },
  {
    id: 'case4',
    name: 'Case 4: BFS Revisit Detection (Invalid)',
    n: 6,
    edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5]],
    graphNodes: [
      { id: 0, x: 85, y: 65 },
      { id: 1, x: 165, y: 65 },
      { id: 2, x: 125, y: 140 },
      { id: 3, x: 225, y: 95 },
      { id: 4, x: 255, y: 165 },
      { id: 5, x: 285, y: 235 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 0 },
      { source: 3, target: 4 },
      { source: 4, target: 5 }
    ]
  }
];

const METHOD_SNIPPETS: Record<MethodId, { title: string; codeLines: string[] }> = {
  method1: {
    title: 'Method 1: DFS + Parent Check',
    codeLines: [
      'class Solution:',
      '    def validTree(self, n: int, edges: List[List[int]]) -> bool:',
      '        if len(edges) > (n - 1):',
      '            return False',
      '',
      '        adj = [[] for _ in range(n)]',
      '        for u, v in edges:',
      '            adj[u].append(v)',
      '            adj[v].append(u)',
      '',
      '        visit = set()',
      '        def dfs(node, par):',
      '            if node in visit:',
      '                return False',
      '',
      '            visit.add(node)',
      '            for nei in adj[node]:',
      '                if nei == par:',
      '                    continue',
      '                if not dfs(nei, node):',
      '                    return False',
      '            return True',
      '',
      '        return dfs(0, -1) and len(visit) == n'
    ]
  },
  method2: {
    title: 'Method 2: BFS + Parent Tracking',
    codeLines: [
      'class Solution:',
      '    def validTree(self, n: int, edges: List[List[int]]) -> bool:',
      '        if len(edges) > n - 1:',
      '            return False',
      '',
      '        adj = [[] for _ in range(n)]',
      '        for u, v in edges:',
      '            adj[u].append(v)',
      '            adj[v].append(u)',
      '',
      '        visit = set()',
      '        q = deque([(0, -1)])  # (current node, parent node)',
      '        visit.add(0)',
      '',
      '        while q:',
      '            node, parent = q.popleft()',
      '            for nei in adj[node]:',
      '                if nei == parent:',
      '                    continue',
      '                if nei in visit:',
      '                    return False',
      '                visit.add(nei)',
      '                q.append((nei, node))',
      '',
      '        return len(visit) == n'
    ]
  },
  method3: {
    title: 'Method 3: Union Find (DSU)',
    codeLines: [
      'class DSU:',
      '    def __init__(self, n):',
      '        self.comps = n',
      '        self.Parent = list(range(n + 1))',
      '        self.Size = [1] * (n + 1)',
      '',
      '    def find(self, node):',
      '        if self.Parent[node] != node:',
      '            self.Parent[node] = self.find(self.Parent[node])',
      '        return self.Parent[node]',
      '',
      '    def union(self, u, v):',
      '        pu = self.find(u)',
      '        pv = self.find(v)',
      '        if pu == pv:',
      '            return False',
      '',
      '        self.comps -= 1',
      '        if self.Size[pu] < self.Size[pv]:',
      '            pu, pv = pv, pu',
      '        self.Size[pu] += self.Size[pv]',
      '        self.Parent[pv] = pu',
      '        return True',
      '',
      '    def components(self):',
      '        return self.comps',
      '',
      'class Solution:',
      '    def validTree(self, n: int, edges: List[List[int]]) -> bool:',
      '        if len(edges) > n - 1:',
      '            return False',
      '',
      '        dsu = DSU(n)',
      '        for u, v in edges:',
      '            if not dsu.union(u, v):',
      '                return False',
      '        return dsu.components() == 1'
    ]
  }
};

const buildAdjacency = (n: number, edges: number[][]) => {
  const adj = Array.from({ length: n }, () => [] as number[]);
  for (const [u, v] of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  return adj;
};

const createBaseStep = (method: MethodId, n: number, adj: number[][]): Step => ({
  method,
  line: 0,
  explanation: '',
  adjacency: JSON.parse(JSON.stringify(adj)),
  visited: [],
  frontier: [],
  callStack: [],
  queuePairs: [],
  currentNode: null,
  parentNode: null,
  neighbor: null,
  u: null,
  v: null,
  rootU: null,
  rootV: null,
  parentArr: Array.from({ length: n }, (_, idx) => idx),
  sizeArr: Array(n).fill(1),
  components: n,
  result: null,
  status: 'running',
  activeEdge: null,
  cycleEdge: null,
  cycleNodes: []
});

const generateStepsMethod1 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdjacency(n, edges);
  const visit = new Set<number>();
  const callStack: number[] = [];

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = createBaseStep('method1', n, adj);
    s.line = line;
    s.explanation = explanation;
    s.visited = Array.from(visit);
    s.frontier = [...callStack];
    s.callStack = [...callStack];
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(3, 'Check if edges count is greater than n-1.');
  if (edges.length > n - 1) {
    push(4, 'Too many edges, must contain a cycle. Return False.', {
      result: false,
      status: 'cycle'
    });
    return steps;
  }

  push(6, 'Build adjacency list for the undirected graph.');
  for (const [u, v] of edges) {
    push(7, `Process edge ${u}-${v}.`, { u, v, activeEdge: { source: u, target: v } });
    push(8, `Add ${v} into adj[${u}].`, { u, v, activeEdge: { source: u, target: v } });
    push(9, `Add ${u} into adj[${v}].`, { u, v, activeEdge: { source: v, target: u } });
  }

  const dfs = (node: number, par: number): boolean => {
    callStack.push(node);
    push(12, `Enter dfs(node=${node}, par=${par}).`, { currentNode: node, parentNode: par });
    push(13, `Check whether node ${node} is already visited.`, { currentNode: node, parentNode: par });

    if (visit.has(node)) {
      push(14, `Node ${node} already visited, cycle found. Return False.`, {
        currentNode: node,
        parentNode: par,
        result: false,
        status: 'cycle',
        cycleNodes: [node],
        cycleEdge: par >= 0 ? { source: par, target: node } : null
      });
      callStack.pop();
      return false;
    }

    visit.add(node);
    push(16, `Mark node ${node} as visited.`, {
      currentNode: node,
      parentNode: par,
      status: 'safe'
    });

    for (const nei of adj[node]) {
      push(17, `Check neighbor ${nei} of node ${node}.`, {
        currentNode: node,
        parentNode: par,
        neighbor: nei,
        activeEdge: { source: node, target: nei }
      });

      if (nei === par) {
        push(18, `Neighbor ${nei} is parent, skip it.`, {
          currentNode: node,
          parentNode: par,
          neighbor: nei,
          activeEdge: { source: node, target: nei }
        });
        push(19, 'Continue to next neighbor.', {
          currentNode: node,
          parentNode: par
        });
        continue;
      }

      push(20, `Call dfs(${nei}, ${node}).`, {
        currentNode: node,
        parentNode: par,
        neighbor: nei,
        activeEdge: { source: node, target: nei }
      });

      if (!dfs(nei, node)) {
        push(21, `Child dfs(${nei}, ${node}) failed, propagate False.`, {
          currentNode: node,
          parentNode: par,
          neighbor: nei,
          result: false,
          status: 'cycle',
          cycleNodes: [node, nei],
          cycleEdge: { source: node, target: nei }
        });
        callStack.pop();
        return false;
      }
    }

    push(22, `All neighbors of ${node} are valid. Return True.`, {
      currentNode: node,
      parentNode: par,
      status: 'safe'
    });
    callStack.pop();
    return true;
  };

  push(24, 'Run dfs from node 0 and verify all nodes are visited.');
  const ok = dfs(0, -1) && visit.size === n;
  push(24, ok
    ? `dfs succeeded and visited ${visit.size}/${n}. Return True.`
    : `dfs failed or visited only ${visit.size}/${n}. Return False.`, {
    result: ok,
    status: ok ? 'done' : 'cycle'
  });

  return steps;
};

const generateStepsMethod2 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdjacency(n, edges);
  const visit = new Set<number>();
  const q: Array<[number, number]> = [];

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = createBaseStep('method2', n, adj);
    s.line = line;
    s.explanation = explanation;
    s.visited = Array.from(visit);
    s.frontier = q.map(item => item[0]);
    s.queuePairs = q.map(item => `(${item[0]},${item[1]})`);
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(3, 'Check if edges count is greater than n-1.');
  if (edges.length > n - 1) {
    push(4, 'Too many edges, return False immediately.', {
      result: false,
      status: 'cycle'
    });
    return steps;
  }

  push(6, 'Build adjacency list for BFS.');
  for (const [u, v] of edges) {
    push(7, `Process edge ${u}-${v}.`, { u, v, activeEdge: { source: u, target: v } });
    push(8, `Add ${v} into adj[${u}].`, { u, v, activeEdge: { source: u, target: v } });
    push(9, `Add ${u} into adj[${v}].`, { u, v, activeEdge: { source: v, target: u } });
  }

  push(11, 'Initialize visit set and queue with (0, -1).');
  q.push([0, -1]);
  visit.add(0);
  push(12, 'Queue starts as [(0,-1)] and visit={0}.');
  push(13, 'Mark node 0 as visited.');

  while (q.length > 0) {
    push(15, `Queue not empty: [${q.map(x => `(${x[0]},${x[1]})`).join(', ')}].`);
    const [node, parent] = q.shift() as [number, number];
    push(16, `Pop (${node}, ${parent}) from queue.`, {
      currentNode: node,
      parentNode: parent
    });

    for (const nei of adj[node]) {
      push(17, `Inspect neighbor ${nei} of node ${node}.`, {
        currentNode: node,
        parentNode: parent,
        neighbor: nei,
        activeEdge: { source: node, target: nei }
      });

      if (nei === parent) {
        push(18, `Neighbor ${nei} is parent, skip.`, {
          currentNode: node,
          parentNode: parent,
          neighbor: nei,
          activeEdge: { source: node, target: nei }
        });
        push(19, 'Continue to next neighbor.');
        continue;
      }

      if (visit.has(nei)) {
        push(20, `Neighbor ${nei} already visited, cycle detected. Return False.`, {
          currentNode: node,
          parentNode: parent,
          neighbor: nei,
          result: false,
          status: 'cycle',
          cycleNodes: [node, nei],
          cycleEdge: { source: node, target: nei }
        });
        return steps;
      }

      visit.add(nei);
      push(21, `Mark ${nei} as visited.`, {
        currentNode: node,
        parentNode: parent,
        neighbor: nei,
        status: 'safe'
      });

      q.push([nei, node]);
      push(22, `Enqueue (${nei}, ${node}).`, {
        currentNode: node,
        parentNode: parent,
        neighbor: nei,
        activeEdge: { source: node, target: nei }
      });
    }
  }

  const ok = visit.size === n;
  push(24, ok
    ? `Visited all nodes (${visit.size}/${n}). Return True.`
    : `Visited only ${visit.size}/${n}. Graph is disconnected, return False.`, {
    result: ok,
    status: ok ? 'done' : 'cycle'
  });

  return steps;
};

const generateStepsMethod3 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdjacency(n, edges);
  const parent = Array.from({ length: n }, (_, idx) => idx);
  const size = Array(n).fill(1);
  let components = n;

  const find = (x: number): number => {
    if (parent[x] !== x) {
      parent[x] = find(parent[x]);
    }
    return parent[x];
  };

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = createBaseStep('method3', n, adj);
    s.line = line;
    s.explanation = explanation;
    s.parentArr = [...parent];
    s.sizeArr = [...size];
    s.components = components;
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(30, 'Check if edges count is greater than n-1.');
  if (edges.length > n - 1) {
    push(31, 'Too many edges, return False.', {
      result: false,
      status: 'cycle'
    });
    return steps;
  }

  push(33, 'Initialize DSU(n).');

  for (const [u, v] of edges) {
    push(34, `Process union(${u}, ${v}).`, {
      u,
      v,
      activeEdge: { source: u, target: v }
    });

    const pu = find(u);
    const pv = find(v);
    push(15, `Find roots: root(${u})=${pu}, root(${v})=${pv}.`, {
      u,
      v,
      rootU: pu,
      rootV: pv,
      activeEdge: { source: u, target: v }
    });

    if (pu === pv) {
      push(16, `Roots are equal (${pu}), cycle detected. Return False.`, {
        u,
        v,
        rootU: pu,
        rootV: pv,
        result: false,
        status: 'cycle',
        cycleNodes: [u, v],
        cycleEdge: { source: u, target: v }
      });
      return steps;
    }

    components -= 1;
    push(18, `Union components, decrement count to ${components}.`, {
      u,
      v,
      rootU: pu,
      rootV: pv
    });

    let big = pu;
    let small = pv;
    if (size[big] < size[small]) {
      big = pv;
      small = pu;
      push(20, `Swap roots by size so bigger root is ${big}.`, {
        u,
        v,
        rootU: big,
        rootV: small
      });
    }

    size[big] += size[small];
    parent[small] = big;
    push(21, `Attach root ${small} to ${big}, update size.`, {
      u,
      v,
      rootU: big,
      rootV: small,
      status: 'safe'
    });
  }

  const ok = components === 1;
  push(36, ok
    ? 'components() == 1, return True.'
    : `components() == ${components}, return False.`, {
    result: ok,
    status: ok ? 'done' : 'cycle'
  });

  return steps;
};

const generateSteps = (method: MethodId, n: number, edges: number[][]): Step[] => {
  if (method === 'method1') return generateStepsMethod1(n, edges);
  if (method === 'method2') return generateStepsMethod2(n, edges);
  return generateStepsMethod3(n, edges);
};

const CodeView = ({
  activeLine,
  selectedMethod,
  onMethodChange
}: {
  activeLine: number;
  selectedMethod: MethodId;
  onMethodChange: (method: MethodId) => void;
}) => {
  const [isMethodMenuOpen, setIsMethodMenuOpen] = useState(true);
  const codeLines = METHOD_SNIPPETS[selectedMethod].codeLines;

  return (
    <div className="bg-[#0d1117] text-[#c9d1d9] font-mono text-sm rounded-xl shadow-lg h-full border border-slate-700 flex flex-col min-h-0">
      <div className="px-3 py-3 border-b border-slate-800 shrink-0">
        <button
          onClick={() => setIsMethodMenuOpen(prev => !prev)}
          className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <span>Solution Methods</span>
          {isMethodMenuOpen ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
        </button>

        {isMethodMenuOpen && (
          <ul className="mt-1 space-y-1 pl-2 pr-1">
            {(Object.keys(METHOD_SNIPPETS) as MethodId[]).map((methodId) => {
              const isActive = selectedMethod === methodId;
              return (
                <li key={methodId}>
                  <button
                    onClick={() => onMethodChange(methodId)}
                    className={`w-full text-left px-2 py-1.5 rounded-md text-xs transition-colors ${isActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                  >
                    {METHOD_SNIPPETS[methodId].title}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <CodeWithNotes
        codeLines={codeLines}
        activeLine={activeLine}
        noteScope={`lc261:${selectedMethod}`}
        renderHighlightedLine={(line) => line
          .replace(/\b(class|def|if|in|return|for|not|while|and|or)\b/g, match => `<span class="text-[#ff7b72]">${match}</span>`)
          .replace(/\b(n|edges|adj|u|v|visit|node|par|nei|q|parent|DSU|dsu|pu|pv|self|Parent|Size|comps)\b/g, match => `<span class="text-[#79c0ff]">${match}</span>`)
          .replace(/\b(List|int|bool|set|range|deque|len|list)\b/g, match => `<span class="text-[#d2a8ff]">${match}</span>`)
          .replace(/\b(append|add|remove|popleft|find|union|components|continue|False|True)\b/g, match => `<span class="text-[#d2a8ff]">${match}</span>`)}
      />
    </div>
  );
};

const GraphView = ({
  step,
  graphNodes,
  graphEdges
}: {
  step: Step;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
}) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
        <svg className="w-full h-full" viewBox="0 0 300 260" preserveAspectRatio="xMidYMid meet">
          {graphEdges.map((edge, idx) => {
            const sourceNode = graphNodes.find(n => n.id === edge.source);
            const targetNode = graphNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isActive = step.activeEdge?.source === edge.source && step.activeEdge?.target === edge.target
              || step.activeEdge?.source === edge.target && step.activeEdge?.target === edge.source;
            const isCycle = step.cycleEdge?.source === edge.source && step.cycleEdge?.target === edge.target
              || step.cycleEdge?.source === edge.target && step.cycleEdge?.target === edge.source;

            let stroke = '#cbd5e1';
            let strokeWidth = 2;

            if (isCycle) {
              stroke = '#ef4444';
              strokeWidth = 3;
            } else if (isActive) {
              stroke = '#f59e0b';
              strokeWidth = 3;
            }

            return (
              <motion.line
                key={`${edge.source}-${edge.target}-${idx}`}
                x1={sourceNode.x}
                y1={sourceNode.y}
                x2={targetNode.x}
                y2={targetNode.y}
                stroke={stroke}
                strokeWidth={strokeWidth}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
            );
          })}

          {graphNodes.map(node => {
            const isVisited = step.visited.includes(node.id);
            const isFrontier = step.frontier.includes(node.id);
            const isCycle = step.cycleNodes.includes(node.id);
            const isCurrent = step.currentNode === node.id || step.u === node.id || step.v === node.id;

            let fill = '#f8fafc';
            let stroke = '#cbd5e1';
            let textColor = '#64748b';

            if (isCycle) {
              fill = '#fee2e2';
              stroke = '#ef4444';
              textColor = '#b91c1c';
            } else if (isVisited) {
              fill = '#d1fae5';
              stroke = '#10b981';
              textColor = '#047857';
            } else if (isFrontier) {
              fill = '#fef3c7';
              stroke = '#f59e0b';
              textColor = '#b45309';
            }

            return (
              <motion.g key={node.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={18}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCurrent ? 4 : 2}
                  className={isCurrent ? 'drop-shadow-md' : ''}
                />
                <text
                  x={node.x}
                  y={node.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={textColor}
                  className="text-sm font-mono font-bold"
                >
                  {node.id}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b]"></div> Frontier</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#d1fae5] border-2 border-[#10b981]"></div> Visited / Safe</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fee2e2] border-2 border-[#ef4444]"></div> Cycle</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-4 border-[#cbd5e1]"></div> Current Node</div>
      </div>
    </div>
  );
};

const VarRow = ({ label, value, highlight = false }: { label: string; value: any; highlight?: boolean }) => (
  <div className={`flex items-start justify-between py-2 border-b border-slate-100 ${highlight ? 'bg-amber-50/50' : ''}`}>
    <span className="font-mono text-xs text-slate-500">{label}</span>
    <span className="font-mono text-sm text-slate-800 text-right break-all">{value}</span>
  </div>
);

const VariablesView = ({ step, n, selectedMethod }: { step: Step; n: number; selectedMethod: MethodId }) => {
  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          Explanation
        </h3>
        <p className="text-slate-600 text-sm leading-relaxed min-h-[60px]">{step.explanation}</p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex-1 overflow-y-auto">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          Variables
        </h3>

        <div className="flex flex-col">
          <VarRow label="n" value={n} />
          <VarRow label="result" value={step.result === null ? 'Pending' : step.result ? 'True' : 'False'} highlight={step.result !== null} />
          <VarRow label="currentNode" value={step.currentNode ?? 'None'} highlight={step.currentNode !== null} />
          <VarRow label="neighbor" value={step.neighbor ?? 'None'} highlight={step.neighbor !== null} />

          <div className="py-3 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-2">visited</span>
            <div className="flex flex-wrap gap-1.5 min-h-[28px]">
              {step.visited.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.visited.map(v => (
                <span key={v} className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md text-xs font-bold border border-emerald-200">{v}</span>
              ))}
            </div>
          </div>

          {selectedMethod === 'method1' && (
            <div className="py-3 border-b border-slate-100">
              <span className="font-mono text-xs text-slate-500 block mb-2">DFS call stack</span>
              <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
                {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic px-1">Empty</span> : step.callStack.map((v, idx) => (
                  <div key={idx} className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200 shadow-sm flex items-center gap-2">
                    <span className="text-slate-400">#{idx}</span>
                    <span className="text-indigo-600 font-semibold">dfs({v})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedMethod === 'method2' && (
            <div className="py-3 border-b border-slate-100">
              <span className="font-mono text-xs text-slate-500 block mb-2">queue (node,parent)</span>
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {step.queuePairs.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.queuePairs.map((item, idx) => (
                  <span key={`${item}-${idx}`} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">{item}</span>
                ))}
              </div>
            </div>
          )}

          {selectedMethod === 'method3' && (
            <>
              <VarRow label="u, v" value={step.u !== null && step.v !== null ? `${step.u}, ${step.v}` : 'None'} highlight={step.u !== null && step.v !== null} />
              <VarRow label="rootU, rootV" value={step.rootU !== null && step.rootV !== null ? `${step.rootU}, ${step.rootV}` : 'None'} highlight={step.rootU !== null && step.rootV !== null} />
              <VarRow label="components" value={step.components} highlight={true} />

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">parent</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.parentArr.map((p, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-slate-50 text-slate-700 rounded border border-slate-200">{idx}:{p}</span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">size</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.sizeArr.map((sz, idx) => (
                    <span key={idx} className="px-2 py-0.5 bg-slate-50 text-slate-700 rounded border border-slate-200">{idx}:{sz}</span>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="py-3">
            <span className="font-mono text-xs text-slate-500 block mb-2">adjacency</span>
            <div className="flex flex-col gap-1 text-xs font-mono">
              {step.adjacency.map((list, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="text-slate-500">{idx}:</span>
                  <span className="text-slate-800">[{list.join(', ')}]</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ValidTree() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const [selectedMethod, setSelectedMethod] = useState<MethodId>('method1');

  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];

  const steps = useRef(generateSteps(selectedMethod, selectedCase.n, selectedCase.edges)).current;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const newSteps = generateSteps(selectedMethod, selectedCase.n, selectedCase.edges);
    steps.length = 0;
    steps.push(...newSteps);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [selectedCaseId, selectedMethod, selectedCase, steps]);

  const currentStep = steps[currentStepIndex] || steps[0];

  const handlePlayPause = () => {
    if (currentStepIndex >= steps.length - 1) {
      setCurrentStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 900);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length]);

  return (
    <div className="flex flex-col h-full">
      <header className="mb-2 flex items-center justify-end gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="test-case-261" className="text-sm font-medium text-slate-600">Test Case:</label>
          <select
            id="test-case-261"
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 outline-none shadow-sm cursor-pointer"
          >
            {TEST_CASES.map(tc => (
              <option key={tc.id} value={tc.id}>{tc.name}</option>
            ))}
          </select>
          <CaseInputsCard
            className="ml-2"
            data={{
              n: selectedCase.n,
              edges: selectedCase.edges
            }}
          />
        </div>
      </header>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={33} minSize={22}>
            <CodeView
              activeLine={currentStep.line}
              selectedMethod={selectedMethod}
              onMethodChange={setSelectedMethod}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={42} minSize={30}>
            <GraphView
              step={currentStep}
              graphNodes={selectedCase.graphNodes}
              graphEdges={selectedCase.graphEdges}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView
              step={currentStep}
              n={selectedCase.n}
              selectedMethod={selectedMethod}
            />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-6 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[400px]">
          <GraphView
            step={currentStep}
            graphNodes={selectedCase.graphNodes}
            graphEdges={selectedCase.graphEdges}
          />
        </div>
        <div className="h-[430px]">
          <CodeView
            activeLine={currentStep.line}
            selectedMethod={selectedMethod}
            onMethodChange={setSelectedMethod}
          />
        </div>
        <div>
          <VariablesView
            step={currentStep}
            n={selectedCase.n}
            selectedMethod={selectedMethod}
          />
        </div>
      </div>

      <div className="mt-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(0);
            }}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Reset"
          >
            <RotateCcw size={20} />
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(Math.max(0, currentStepIndex - 1));
            }}
            disabled={currentStepIndex === 0}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
            title="Previous Step"
          >
            <SkipBack size={20} />
          </button>
          <button
            onClick={handlePlayPause}
            className="flex items-center justify-center w-12 h-12 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors shadow-md hover:shadow-lg"
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentStepIndex(Math.min(steps.length - 1, currentStepIndex + 1));
            }}
            disabled={currentStepIndex === steps.length - 1}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
            title="Next Step"
          >
            <SkipForward size={20} />
          </button>
        </div>

        <div className="flex-1 mx-8">
          <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full bg-indigo-500 transition-all duration-300 ease-out"
              style={{ width: `${steps.length > 1 ? (currentStepIndex / (steps.length - 1)) * 100 : 0}%` }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-slate-400 font-medium">
            <span>Step {currentStepIndex + 1}</span>
            <span>of {steps.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
