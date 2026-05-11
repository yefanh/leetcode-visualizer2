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
  adj: number[][];
  visit: boolean[];
  res: number;
  node: number | null;
  nei: number | null;
  cur: number | null;
  u: number | null;
  v: number | null;
  rootU: number | null;
  rootV: number | null;
  callStack: number[];
  queue: number[];
  currentNode: number | null;
  activeEdge: GraphEdge | null;
  status: 'running' | 'done';
  parent: number[];
  rank: number[];
};

const TEST_CASES: TestCase[] = [
  {
    id: 'case1',
    name: 'Case 1: Single Connected Component',
    n: 5,
    edges: [[0, 1], [1, 2], [1, 3], [3, 4]],
    graphNodes: [
      { id: 0, x: 50, y: 100 },
      { id: 1, x: 120, y: 100 },
      { id: 2, x: 190, y: 55 },
      { id: 3, x: 190, y: 145 },
      { id: 4, x: 260, y: 145 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 1, target: 3 },
      { source: 3, target: 4 }
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Two Components + Isolated Node',
    n: 6,
    edges: [[0, 1], [1, 2], [3, 4]],
    graphNodes: [
      { id: 0, x: 45, y: 80 },
      { id: 1, x: 105, y: 80 },
      { id: 2, x: 165, y: 80 },
      { id: 3, x: 70, y: 190 },
      { id: 4, x: 140, y: 190 },
      { id: 5, x: 245, y: 130 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 3, target: 4 }
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Cycle Component + Chain Component',
    n: 6,
    edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5]],
    graphNodes: [
      { id: 0, x: 65, y: 65 },
      { id: 1, x: 145, y: 65 },
      { id: 2, x: 105, y: 135 },
      { id: 3, x: 210, y: 85 },
      { id: 4, x: 250, y: 145 },
      { id: 5, x: 290, y: 205 }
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
    title: 'Method 1: DFS',
    codeLines: [
      'class Solution:',
      '    def countComponents(self, n: int, edges: List[List[int]]) -> int:',
      '        adj = [[] for _ in range(n)]',
      '        visit = [False] * n',
      '        for u, v in edges:',
      '            adj[u].append(v)',
      '            adj[v].append(u)',
      '',
      '        def dfs(node):',
      '            for nei in adj[node]:',
      '                if not visit[nei]:',
      '                    visit[nei] = True',
      '                    dfs(nei)',
      '',
      '        res = 0',
      '        for node in range(n):',
      '            if not visit[node]:',
      '                visit[node] = True',
      '                dfs(node)',
      '                res += 1',
      '        return res'
    ]
  },
  method2: {
    title: 'Method 2: BFS',
    codeLines: [
      'class Solution:',
      '    def countComponents(self, n: int, edges: List[List[int]]) -> int:',
      '        adj = [[] for _ in range(n)]',
      '        visit = [False] * n',
      '        for u, v in edges:',
      '            adj[u].append(v)',
      '            adj[v].append(u)',
      '',
      '        def bfs(node):',
      '            q = deque([node])',
      '            visit[node] = True',
      '            while q:',
      '                cur = q.popleft()',
      '                for nei in adj[cur]:',
      '                    if not visit[nei]:',
      '                        visit[nei] = True',
      '                        q.append(nei)',
      '',
      '        res = 0',
      '        for node in range(n):',
      '            if not visit[node]:',
      '                bfs(node)',
      '                res += 1',
      '        return res'
    ]
  },
  method3: {
    title: 'Method 3: DSU',
    codeLines: [
      'class DSU:',
      '    def __init__(self, n):',
      '        self.parent = list(range(n))',
      '        self.rank = [1] * n',
      '',
      '    def find(self, node):',
      '        cur = node',
      '        while cur != self.parent[cur]:',
      '            self.parent[cur] = self.parent[self.parent[cur]]',
      '            cur = self.parent[cur]',
      '        return cur',
      '',
      '    def union(self, u, v):',
      '        pu = self.find(u)',
      '        pv = self.find(v)',
      '        if pu == pv:',
      '            return False',
      '        if self.rank[pv] > self.rank[pu]:',
      '            pu, pv = pv, pu',
      '        self.parent[pv] = pu',
      '        self.rank[pu] += self.rank[pv]',
      '        return True',
      '',
      'class Solution:',
      '    def countComponents(self, n: int, edges: List[List[int]]) -> int:',
      '        dsu = DSU(n)',
      '        res = n',
      '        for u, v in edges:',
      '            if dsu.union(u, v):',
      '                res -= 1',
      '        return res'
    ]
  }
};

const buildAdj = (n: number, edges: number[][]) => {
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
  adj: JSON.parse(JSON.stringify(adj)),
  visit: Array(n).fill(false),
  res: 0,
  node: null,
  nei: null,
  cur: null,
  u: null,
  v: null,
  rootU: null,
  rootV: null,
  callStack: [],
  queue: [],
  currentNode: null,
  activeEdge: null,
  status: 'running',
  parent: Array.from({ length: n }, (_, idx) => idx),
  rank: Array(n).fill(1)
});

const generateStepsMethod1 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdj(n, edges);
  const visit = Array(n).fill(false);
  const callStack: number[] = [];
  let res = 0;

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const step = createBaseStep('method1', n, adj);
    step.line = line;
    step.explanation = explanation;
    step.visit = [...visit];
    step.res = res;
    step.callStack = [...callStack];
    Object.assign(step, overrides);
    steps.push(step);
  };

  push(3, 'Initialize adjacency list for n nodes.');
  push(4, 'Initialize visit array with False.');

  for (const [u, v] of edges) {
    push(5, `Read edge (${u}, ${v}).`, { u, v, activeEdge: { source: u, target: v } });
    push(6, `Add ${v} into adj[${u}].`, { u, v, activeEdge: { source: u, target: v } });
    push(7, `Add ${u} into adj[${v}].`, { u, v, activeEdge: { source: v, target: u } });
  }

  push(15, 'Initialize component counter res = 0.');

  const dfs = (node: number) => {
    callStack.push(node);
    push(9, `Enter dfs(${node}).`, { node, currentNode: node });

    for (const nei of adj[node]) {
      push(10, `Inspect neighbor ${nei} of node ${node}.`, {
        node,
        nei,
        currentNode: node,
        activeEdge: { source: node, target: nei }
      });

      if (!visit[nei]) {
        push(11, `visit[${nei}] is False, go deeper.`, {
          node,
          nei,
          currentNode: node,
          activeEdge: { source: node, target: nei }
        });
        visit[nei] = true;
        push(12, `Mark visit[${nei}] = True.`, {
          node,
          nei,
          currentNode: nei,
          activeEdge: { source: node, target: nei }
        });
        push(13, `Call dfs(${nei}).`, {
          node,
          nei,
          currentNode: nei,
          activeEdge: { source: node, target: nei }
        });
        dfs(nei);
      }
    }

    callStack.pop();
  };

  for (let node = 0; node < n; node++) {
    push(16, `Check node ${node} in outer loop.`, { node });
    if (!visit[node]) {
      push(17, `Node ${node} is unvisited, new component found.`, { node, currentNode: node });
      visit[node] = true;
      push(18, `Mark visit[${node}] = True and start DFS.`, { node, currentNode: node });
      push(19, `Run dfs(${node}) to traverse this component.`, { node, currentNode: node });
      dfs(node);
      res += 1;
      push(20, `Component finished. Increment res to ${res}.`, { node, currentNode: node });
    }
  }

  push(21, `Return total connected components = ${res}.`, {
    status: 'done'
  });

  return steps;
};

const generateStepsMethod2 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdj(n, edges);
  const visit = Array(n).fill(false);
  const queue: number[] = [];
  let res = 0;

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const step = createBaseStep('method2', n, adj);
    step.line = line;
    step.explanation = explanation;
    step.visit = [...visit];
    step.res = res;
    step.queue = [...queue];
    Object.assign(step, overrides);
    steps.push(step);
  };

  push(3, 'Initialize adjacency list for n nodes.');
  push(4, 'Initialize visit array with False.');

  for (const [u, v] of edges) {
    push(5, `Read edge (${u}, ${v}).`, { u, v, activeEdge: { source: u, target: v } });
    push(6, `Add ${v} into adj[${u}].`, { u, v, activeEdge: { source: u, target: v } });
    push(7, `Add ${u} into adj[${v}].`, { u, v, activeEdge: { source: v, target: u } });
  }

  const bfs = (start: number) => {
    push(9, `Start bfs(${start}).`, { node: start, currentNode: start });
    queue.push(start);
    push(10, `Initialize queue with [${start}].`, { node: start, currentNode: start });
    visit[start] = true;
    push(11, `Mark visit[${start}] = True.`, { node: start, currentNode: start });

    while (queue.length > 0) {
      push(12, `Queue not empty: [${queue.join(', ')}].`);
      const cur = queue.shift() as number;
      push(13, `Pop ${cur} from queue.`, { cur, currentNode: cur });

      for (const nei of adj[cur]) {
        push(14, `Inspect neighbor ${nei} of ${cur}.`, {
          cur,
          nei,
          currentNode: cur,
          activeEdge: { source: cur, target: nei }
        });
        if (!visit[nei]) {
          push(15, `visit[${nei}] is False, mark and enqueue.`, {
            cur,
            nei,
            currentNode: cur,
            activeEdge: { source: cur, target: nei }
          });
          visit[nei] = true;
          push(16, `Mark visit[${nei}] = True.`, {
            cur,
            nei,
            currentNode: nei,
            activeEdge: { source: cur, target: nei }
          });
          queue.push(nei);
          push(17, `Enqueue ${nei}.`, {
            cur,
            nei,
            currentNode: nei,
            activeEdge: { source: cur, target: nei }
          });
        }
      }
    }
  };

  push(19, 'Initialize res = 0.');
  for (let node = 0; node < n; node++) {
    push(20, `Check node ${node} in outer loop.`, { node });
    if (!visit[node]) {
      push(21, `Node ${node} is unvisited, call bfs(${node}).`, { node, currentNode: node });
      bfs(node);
      res += 1;
      push(22, `Finished one component. res = ${res}.`, { node, currentNode: node });
    }
  }

  push(23, `Return total connected components = ${res}.`, {
    status: 'done'
  });

  return steps;
};

const generateStepsMethod3 = (n: number, edges: number[][]): Step[] => {
  const steps: Step[] = [];
  const adj = buildAdj(n, edges);
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = Array(n).fill(1);
  const visit = Array(n).fill(false);
  let res = n;

  const find = (node: number) => {
    let cur = node;
    while (cur !== parent[cur]) {
      parent[cur] = parent[parent[cur]];
      cur = parent[cur];
    }
    return cur;
  };

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const step = createBaseStep('method3', n, adj);
    step.line = line;
    step.explanation = explanation;
    step.parent = [...parent];
    step.rank = [...rank];
    step.res = res;
    step.visit = [...visit];
    Object.assign(step, overrides);
    steps.push(step);
  };

  push(2, 'Initialize DSU parent and rank arrays.');
  push(27, `Initialize res = n = ${n}.`, { res: n });

  for (const [u, v] of edges) {
    push(28, `Process edge (${u}, ${v}).`, { u, v, activeEdge: { source: u, target: v } });

    const pu = find(u);
    const pv = find(v);
    push(14, `Find roots: root(${u})=${pu}, root(${v})=${pv}.`, {
      u,
      v,
      rootU: pu,
      rootV: pv,
      activeEdge: { source: u, target: v }
    });

    if (pu !== pv) {
      let big = pu;
      let small = pv;
      if (rank[pv] > rank[pu]) {
        big = pv;
        small = pu;
        push(19, `Swap roots by rank: big=${big}, small=${small}.`, {
          u,
          v,
          rootU: big,
          rootV: small
        });
      }

      parent[small] = big;
      rank[big] += rank[small];
      visit[u] = true;
      visit[v] = true;
      push(20, `Union ${u} and ${v}, attach ${small} -> ${big}.`, {
        u,
        v,
        rootU: big,
        rootV: small,
        activeEdge: { source: u, target: v }
      });

      res -= 1;
      push(30, `Union succeeded, decrement res to ${res}.`, {
        u,
        v,
        res,
        activeEdge: { source: u, target: v }
      });
    } else {
      push(16, `(${u}, ${v}) already in same set, no decrement.`, {
        u,
        v,
        rootU: pu,
        rootV: pv,
        activeEdge: { source: u, target: v }
      });
    }
  }

  push(31, `Return total connected components = ${res}.`, {
    status: 'done'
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
        noteScope={`lc323:${selectedMethod}`}
        renderHighlightedLine={(line) => line
          .replace(/\b(class|def|if|in|return|for|not|while)\b/g, m => `<span class=\"text-[#ff7b72]\">${m}</span>`)
          .replace(/\b(n|edges|adj|visit|u|v|node|nei|res|dfs|bfs|q|cur|dsu|pu|pv|parent|rank|self|False|True|range|List|int)\b/g, m => `<span class=\"text-[#79c0ff]\">${m}</span>`)
          .replace(/\b(append|popleft|union|find|list)\b/g, m => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
      />
    </div>
  );
};

const GraphView = ({ step, graphNodes, graphEdges }: { step: Step; graphNodes: GraphNode[]; graphEdges: GraphEdge[] }) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
        <svg className="w-full h-full" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrowhead-323" markerWidth="10" markerHeight="7" refX="24" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#cbd5e1" />
            </marker>
            <marker id="arrowhead-active-323" markerWidth="10" markerHeight="7" refX="24" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
            </marker>
          </defs>

          {graphEdges.map((edge, idx) => {
            const sourceNode = graphNodes.find(n => n.id === edge.source);
            const targetNode = graphNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isActive = (step.activeEdge?.source === edge.source && step.activeEdge?.target === edge.target)
              || (step.activeEdge?.source === edge.target && step.activeEdge?.target === edge.source);
            const stroke = isActive ? '#f59e0b' : '#cbd5e1';
            const marker = isActive ? 'arrowhead-active-323' : 'arrowhead-323';

            return (
              <motion.line
                key={`${edge.source}-${edge.target}-${idx}`}
                x1={sourceNode.x}
                y1={sourceNode.y}
                x2={targetNode.x}
                y2={targetNode.y}
                stroke={stroke}
                strokeWidth={isActive ? 3 : 2}
                markerEnd={`url(#${marker})`}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
              />
            );
          })}

          {graphNodes.map(node => {
            const isVisited = step.visit[node.id];
            const isCurrent = step.currentNode === node.id || step.node === node.id || step.cur === node.id;
            const inStack = step.callStack.includes(node.id) || step.queue.includes(node.id);

            let fill = '#f8fafc';
            let stroke = '#cbd5e1';
            let textColor = '#64748b';

            if (isVisited) {
              fill = '#d1fae5';
              stroke = '#10b981';
              textColor = '#047857';
            }
            if (inStack && !isCurrent) {
              fill = '#fef3c7';
              stroke = '#f59e0b';
              textColor = '#b45309';
            }

            return (
              <motion.g key={node.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 20 }}>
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
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b]"></div> Frontier (Stack/Queue)</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#d1fae5] border-2 border-[#10b981]"></div> Visited/Unioned</div>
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
          <VarRow label="res" value={step.res} highlight={step.line >= 19} />

          {selectedMethod === 'method1' && (
            <>
              <VarRow label="node" value={step.node ?? 'None'} highlight={step.line === 16 || step.line === 17} />
              <VarRow label="nei" value={step.nei ?? 'None'} highlight={step.line === 10 || step.line === 11} />
              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">Call Stack (DFS)</span>
                <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
                  {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic px-1">Empty</span> :
                    step.callStack.map((func, idx) => (
                      <div key={idx} className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200 shadow-sm flex items-center gap-2">
                        <span className="text-slate-400">#{idx}</span>
                        <span className="text-indigo-600 font-semibold">dfs({func})</span>
                      </div>
                    ))
                  }
                </div>
              </div>
            </>
          )}

          {selectedMethod === 'method2' && (
            <>
              <VarRow label="node" value={step.node ?? 'None'} highlight={step.line === 20 || step.line === 21} />
              <VarRow label="cur" value={step.cur ?? 'None'} highlight={step.line === 13 || step.line === 14} />
              <VarRow label="nei" value={step.nei ?? 'None'} highlight={step.line === 14 || step.line === 15} />
              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">Queue</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.queue.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> :
                    step.queue.map((qv, idx) => (
                      <span key={`${qv}-${idx}`} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">
                        {qv}
                      </span>
                    ))
                  }
                </div>
              </div>
            </>
          )}

          {selectedMethod === 'method3' && (
            <>
              <VarRow label="u" value={step.u ?? 'None'} highlight={step.line === 28 || step.line === 30} />
              <VarRow label="v" value={step.v ?? 'None'} highlight={step.line === 28 || step.line === 30} />
              <VarRow label="rootU" value={step.rootU ?? 'None'} highlight={step.line === 14} />
              <VarRow label="rootV" value={step.rootV ?? 'None'} highlight={step.line === 14} />

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">parent[]</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.parent.map((p, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded border bg-slate-50 text-slate-700 border-slate-200">
                      {idx}:{p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">rank[]</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.rank.map((r, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded border bg-indigo-50 text-indigo-700 border-indigo-200">
                      {idx}:{r}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="py-3 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-2">visit[]</span>
            <div className="flex flex-wrap gap-1.5 text-xs font-mono">
              {step.visit.map((v, idx) => (
                <span key={idx} className={`px-2 py-0.5 rounded border ${v ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                  {idx}:{v ? 'T' : 'F'}
                </span>
              ))}
            </div>
          </div>

          <div className="py-3">
            <span className="font-mono text-xs text-slate-500 block mb-2">adj</span>
            <div className="flex flex-col gap-1 text-xs font-mono">
              {step.adj.map((neighbors, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="text-slate-500">{idx}:</span>
                  <span className="text-slate-800">[{neighbors.join(', ')}]</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CountComponents() {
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
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length]);

  return (
    <div className="flex flex-col h-full">
      <header className="mb-2 flex items-center justify-end gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="test-case-323" className="text-sm font-medium text-slate-600">Test Case:</label>
          <select
            id="test-case-323"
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
            <GraphView step={currentStep} graphNodes={selectedCase.graphNodes} graphEdges={selectedCase.graphEdges} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView step={currentStep} n={selectedCase.n} selectedMethod={selectedMethod} />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-6 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[400px]">
          <GraphView step={currentStep} graphNodes={selectedCase.graphNodes} graphEdges={selectedCase.graphEdges} />
        </div>
        <div className="h-[430px]">
          <CodeView
            activeLine={currentStep.line}
            selectedMethod={selectedMethod}
            onMethodChange={setSelectedMethod}
          />
        </div>
        <div>
          <VariablesView step={currentStep} n={selectedCase.n} selectedMethod={selectedMethod} />
        </div>
      </div>

      <div className="mt-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setIsPlaying(false); setCurrentStepIndex(0); }}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Reset"
          >
            <RotateCcw size={20} />
          </button>
          <button
            onClick={() => { setIsPlaying(false); setCurrentStepIndex(Math.max(0, currentStepIndex - 1)); }}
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
            onClick={() => { setIsPlaying(false); setCurrentStepIndex(Math.min(steps.length - 1, currentStepIndex + 1)); }}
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
