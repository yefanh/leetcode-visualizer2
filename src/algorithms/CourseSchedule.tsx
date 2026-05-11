import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, ChevronDown, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from "react-resizable-panels";
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

type Step = {
  method: MethodId;
  line: number;
  explanation: string;
  visiting: number[];
  preMap: Record<number, number[]>;
  indegree: number[];
  adj: Record<number, number[]>;
  queue: number[];
  processed: number[];
  finish: number | null;
  c: number | null;
  crs: number | null;
  pre: number | null;
  node: number | null;
  nei: number | null;
  callStack: number[];
  returnValue: boolean | null;
  status: 'running' | 'cycle' | 'safe' | 'done';
  activeEdge: { source: number, target: number } | null;
  cycleEdge: { source: number, target: number } | null;
};

type MethodId = 'method1' | 'method2';

const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Cycle Detected',
    numCourses: 5,
    prerequisites: [[0, 1], [1, 2], [2, 3], [3, 1], [4, 0]],
    graphNodes: [
      { id: 0, x: 150, y: 80 },
      { id: 1, x: 150, y: 150 },
      { id: 2, x: 230, y: 220 },
      { id: 3, x: 70, y: 220 },
      { id: 4, x: 150, y: 10 },
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 3 },
      { source: 3, target: 1 },
      { source: 4, target: 0 },
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Layered Multi-Prerequisite DAG (Safe)',
    numCourses: 6,
    prerequisites: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 5]],
    graphNodes: [
      { id: 0, x: 150, y: 30 },
      { id: 1, x: 70, y: 105 },
      { id: 2, x: 150, y: 105 },
      { id: 3, x: 230, y: 105 },
      { id: 4, x: 105, y: 195 },
      { id: 5, x: 205, y: 195 },
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 0, target: 2 },
      { source: 0, target: 3 },
      { source: 1, target: 4 },
      { source: 2, target: 4 },
      { source: 3, target: 5 },
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Disconnected Graphs',
    numCourses: 4,
    prerequisites: [[0, 1], [2, 3]],
    graphNodes: [
      { id: 0, x: 80, y: 80 },
      { id: 1, x: 80, y: 180 },
      { id: 2, x: 220, y: 80 },
      { id: 3, x: 220, y: 180 },
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 2, target: 3 },
    ]
  }
];

const buildAdjFromEdges = (numCourses: number, prerequisites: number[][]) => {
  const adj: Record<number, number[]> = {};
  for (let i = 0; i < numCourses; i++) {
    adj[i] = [];
  }
  for (const [src, dst] of prerequisites) {
    adj[src].push(dst);
  }
  return adj;
};

const generateStepsMethod1 = (numCourses: number, prerequisites: number[][]) => {
  const steps: Step[] = [];
  
  const preMap: Record<number, number[]> = {};
  for (let i = 0; i < numCourses; i++) {
    preMap[i] = [];
  }
  const adj = buildAdjFromEdges(numCourses, prerequisites);
  
  const createStep = (overrides: Partial<Step>): Step => ({
    method: 'method1',
    line: 0,
    explanation: "",
    visiting: [],
    preMap: JSON.parse(JSON.stringify(preMap)),
    indegree: Array(numCourses).fill(0),
    adj: JSON.parse(JSON.stringify(adj)),
    queue: [],
    processed: [],
    finish: null,
    c: null, crs: null, pre: null, node: null, nei: null, callStack: [], returnValue: null, status: 'running',
    activeEdge: null, cycleEdge: null,
    ...overrides
  });

  steps.push(createStep({
    line: 4,
    explanation: "Initialize preMap with empty lists for each course.",
  }));

  for (const [crs, pre] of prerequisites) {
    preMap[crs].push(pre);
  }

  steps.push(createStep({
    line: 6,
    explanation: "Populate preMap with prerequisites. Each course maps to a list of courses it depends on.",
  }));

  const visiting = new Set<number>();
  let callStack: number[] = [];
  let cycleDetected = false;

  steps.push(createStep({
    line: 9,
    explanation: "Initialize 'visiting' set to keep track of courses in the current DFS path. This helps detect cycles.",
  }));

  const dfs = (crs: number, c: number, parent: number | null): boolean => {
    callStack.push(crs);
    const currentEdge = parent !== null ? { source: parent, target: crs } : null;
    
    steps.push(createStep({
      line: 11,
      explanation: `Call dfs(${crs}).`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack],
      activeEdge: currentEdge
    }));

    steps.push(createStep({
      line: 12,
      explanation: `Check if course ${crs} is currently in the 'visiting' set.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack],
      activeEdge: currentEdge
    }));

    if (visiting.has(crs)) {
      steps.push(createStep({
        line: 14,
        explanation: `Course ${crs} is already in the 'visiting' set! This means we found a cycle. Return False.`,
        visiting: Array.from(visiting),
        c, crs, callStack: [...callStack], returnValue: false, status: 'cycle',
        cycleEdge: currentEdge
      }));
      callStack.pop();
      return false;
    }

    steps.push(createStep({
      line: 15,
      explanation: `Check if course ${crs} has no prerequisites left.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack],
      activeEdge: currentEdge
    }));

    if (preMap[crs].length === 0) {
      steps.push(createStep({
        line: 16,
        explanation: `Course ${crs} has no prerequisites. It can be finished. Return True.`,
        visiting: Array.from(visiting),
        c, crs, callStack: [...callStack], returnValue: true, status: 'safe',
        activeEdge: currentEdge
      }));
      callStack.pop();
      return true;
    }

    visiting.add(crs);
    steps.push(createStep({
      line: 18,
      explanation: `Add course ${crs} to 'visiting' set to mark it as part of the current path.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack],
      activeEdge: currentEdge
    }));

    for (const pre of preMap[crs]) {
      steps.push(createStep({
        line: 19,
        explanation: `Check prerequisite ${pre} for course ${crs}.`,
        visiting: Array.from(visiting),
        c, crs, pre, callStack: [...callStack],
        activeEdge: { source: crs, target: pre }
      }));

      steps.push(createStep({
        line: 20,
        explanation: `Recursively call dfs(${pre}) to check if the prerequisite can be finished.`,
        visiting: Array.from(visiting),
        c, crs, pre, callStack: [...callStack],
        activeEdge: { source: crs, target: pre }
      }));

      if (!dfs(pre, c, crs)) {
        steps.push(createStep({
          line: 21,
          explanation: `dfs(${pre}) returned False. Propagate False upwards.`,
          visiting: Array.from(visiting),
          c, crs, pre, callStack: [...callStack], returnValue: false, status: 'cycle',
          activeEdge: { source: crs, target: pre }
        }));
        callStack.pop();
        return false;
      }
    }

    visiting.delete(crs);
    steps.push(createStep({
      line: 22,
      explanation: `Remove course ${crs} from 'visiting' set as all its prerequisites can be finished.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack]
    }));

    preMap[crs] = [];
    steps.push(createStep({
      line: 23,
      explanation: `Set preMap[${crs}] to an empty list. This caches the result so we don't repeat work.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack]
    }));

    steps.push(createStep({
      line: 24,
      explanation: `Course ${crs} can be finished. Return True.`,
      visiting: Array.from(visiting),
      c, crs, callStack: [...callStack], returnValue: true, status: 'safe'
    }));

    callStack.pop();
    return true;
  };

  for (let c = 0; c < numCourses; c++) {
    steps.push(createStep({
      line: 26,
      explanation: `Check if course ${c} can be finished.`,
      visiting: Array.from(visiting),
      c, callStack: [...callStack]
    }));

    steps.push(createStep({
      line: 27,
      explanation: `Call dfs(${c}).`,
      visiting: Array.from(visiting),
      c, callStack: [...callStack]
    }));

    if (!dfs(c, c, null)) {
      steps.push(createStep({
        line: 28,
        explanation: `dfs(${c}) returned False. Cycle detected! Cannot finish all courses.`,
        visiting: Array.from(visiting),
        c, callStack: [...callStack], returnValue: false, status: 'cycle'
      }));
      cycleDetected = true;
      break;
    }
  }

  if (!cycleDetected) {
    steps.push(createStep({
      line: 29,
      explanation: `All courses can be finished. Return True.`,
      visiting: Array.from(visiting),
      callStack: [...callStack], returnValue: true, status: 'done'
    }));
  }

  return steps;
};

const generateStepsMethod2 = (numCourses: number, prerequisites: number[][]) => {
  const steps: Step[] = [];

  const indegree = Array(numCourses).fill(0);
  const adj: Record<number, number[]> = {};
  for (let i = 0; i < numCourses; i++) {
    adj[i] = [];
  }

  const queue: number[] = [];
  const processed: number[] = [];

  const createStep = (overrides: Partial<Step>): Step => ({
    method: 'method2',
    line: 0,
    explanation: "",
    visiting: [],
    preMap: {},
    indegree: [...indegree],
    adj: JSON.parse(JSON.stringify(adj)),
    queue: [...queue],
    processed: [...processed],
    finish: null,
    c: null,
    crs: null,
    pre: null,
    node: null,
    nei: null,
    callStack: [],
    returnValue: null,
    status: 'running',
    activeEdge: null,
    cycleEdge: null,
    ...overrides
  });

  steps.push(createStep({
    line: 3,
    explanation: "Initialize indegree array with 0 for each course.",
  }));

  steps.push(createStep({
    line: 4,
    explanation: "Initialize adjacency list for each course.",
  }));

  for (const [src, dst] of prerequisites) {
    steps.push(createStep({
      line: 5,
      explanation: `Process edge ${src} -> ${dst}.`,
      activeEdge: { source: src, target: dst }
    }));

    indegree[dst] += 1;
    steps.push(createStep({
      line: 6,
      explanation: `Increase indegree[${dst}] to ${indegree[dst]}.`,
      activeEdge: { source: src, target: dst }
    }));

    adj[src].push(dst);
    steps.push(createStep({
      line: 7,
      explanation: `Add ${dst} to adj[${src}].`,
      activeEdge: { source: src, target: dst }
    }));
  }

  steps.push(createStep({
    line: 9,
    explanation: "Initialize empty queue for all zero-indegree courses.",
  }));

  for (let n = 0; n < numCourses; n++) {
    steps.push(createStep({
      line: 10,
      explanation: `Check course ${n}.`,
      c: n
    }));

    if (indegree[n] === 0) {
      steps.push(createStep({
        line: 11,
        explanation: `indegree[${n}] is 0, push it into queue.`,
        c: n
      }));
      queue.push(n);
      steps.push(createStep({
        line: 12,
        explanation: `Queue becomes [${queue.join(', ')}].`,
        c: n
      }));
    }
  }

  let finish = 0;
  steps.push(createStep({
    line: 14,
    explanation: "Initialize finish count to 0.",
    finish
  }));

  while (queue.length > 0) {
    steps.push(createStep({
      line: 15,
      explanation: `Queue is not empty: [${queue.join(', ')}].`,
      finish
    }));

    const node = queue.shift() as number;
    steps.push(createStep({
      line: 16,
      explanation: `Pop ${node} from queue.`,
      node,
      finish
    }));

    finish += 1;
    processed.push(node);
    steps.push(createStep({
      line: 17,
      explanation: `Count ${node} as finished. finish = ${finish}.`,
      node,
      finish,
      status: 'safe'
    }));

    for (const nei of adj[node]) {
      steps.push(createStep({
        line: 18,
        explanation: `Visit neighbor ${nei} of ${node}.`,
        node,
        nei,
        finish,
        activeEdge: { source: node, target: nei }
      }));

      indegree[nei] -= 1;
      steps.push(createStep({
        line: 19,
        explanation: `Decrease indegree[${nei}] to ${indegree[nei]}.`,
        node,
        nei,
        finish,
        activeEdge: { source: node, target: nei }
      }));

      if (indegree[nei] === 0) {
        steps.push(createStep({
          line: 20,
          explanation: `indegree[${nei}] becomes 0, enqueue it.`,
          node,
          nei,
          finish,
          activeEdge: { source: node, target: nei }
        }));
        queue.push(nei);
        steps.push(createStep({
          line: 21,
          explanation: `Queue becomes [${queue.join(', ')}].`,
          node,
          nei,
          finish,
          activeEdge: { source: node, target: nei }
        }));
      }
    }
  }

  const ok = finish === numCourses;
  steps.push(createStep({
    line: 23,
    explanation: ok
      ? `All ${numCourses} courses are finished. Return True.`
      : `Only ${finish}/${numCourses} courses finished. Cycle exists. Return False.`,
    finish,
    returnValue: ok,
    status: ok ? 'done' : 'cycle'
  }));

  return steps;
};

const generateSteps = (method: MethodId, numCourses: number, prerequisites: number[][]) => {
  return method === 'method1'
    ? generateStepsMethod1(numCourses, prerequisites)
    : generateStepsMethod2(numCourses, prerequisites);
};

const METHOD_SNIPPETS: Record<MethodId, { title: string; codeLines: string[] }> = {
  method1: {
    title: 'Method 1: DFS + Cycle Detection',
    codeLines: [
    "class Solution:",
    "    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:",
    "        # Map each course to its prerequisites",
    "        preMap = {i: [] for i in range(numCourses)}",
    "        for crs, pre in prerequisites:",
    "            preMap[crs].append(pre)",
    "",
    "        # Store all courses along the current DFS path",
    "        visiting = set()",
    "",
    "        def dfs(crs):",
    "            if crs in visiting:",
    "                # Cycle detected",
    "                return False",
    "            if preMap[crs] == []:",
    "                return True",
    "",
    "            visiting.add(crs)",
    "            for pre in preMap[crs]:",
    "                if not dfs(pre):",
    "                    return False",
    "            visiting.remove(crs)",
    "            preMap[crs] = []",
    "            return True",
    "",
    "        for c in range(numCourses):",
    "            if not dfs(c):",
    "                return False",
    "        return True"
    ]
  },
  method2: {
    title: 'Method 2: Kahn BFS (Topological Sort)',
    codeLines: [
      "class Solution:",
      "    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:",
      "        indegree = [0] * numCourses",
      "        adj = [[] for i in range(numCourses)]",
      "        for src, dst in prerequisites:",
      "            indegree[dst] += 1",
      "            adj[src].append(dst)",
      "",
      "        q = deque()",
      "        for n in range(numCourses):",
      "            if indegree[n] == 0:",
      "                q.append(n)",
      "",
      "        finish = 0",
      "        while q:",
      "            node = q.popleft()",
      "            finish += 1",
      "            for nei in adj[node]:",
      "                indegree[nei] -= 1",
      "                if indegree[nei] == 0:",
      "                    q.append(nei)",
      "",
      "        return finish == numCourses"
    ]
  }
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
  const displayActiveLine = activeLine;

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
        activeLine={displayActiveLine}
        noteScope={`lc207:${selectedMethod}`}
        renderHighlightedLine={(line) => line
          .replace(/\b(class|def|if|in|return|for|not|while)\b/g, match => `<span class="text-[#ff7b72]">${match}</span>`)
          .replace(/\b(self|numCourses|prerequisites|preMap|crs|pre|visiting|c|indegree|adj|src|dst|q|n|finish|node|nei)\b/g, match => `<span class="text-[#79c0ff]">${match}</span>`)
          .replace(/\b(List|int|bool|set|range|deque)\b/g, match => `<span class="text-[#d2a8ff]">${match}</span>`)
          .replace(/\b(append|add|remove|dfs|popleft)\b/g, match => `<span class="text-[#d2a8ff]">${match}</span>`)
          .replace(/\b(True|False)\b/g, match => `<span class="text-[#79c0ff]">${match}</span>`)}
      />
    </div>
  );
};

const GraphView = ({
  step,
  graphNodes,
  graphEdges,
  selectedMethod
}: {
  step: Step,
  graphNodes: any[],
  graphEdges: any[],
  selectedMethod: MethodId
}) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
        <svg className="w-full h-full" viewBox="0 0 300 260" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#cbd5e1" />
            </marker>
            <marker id="arrowhead-active" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
            </marker>
            <marker id="arrowhead-cycle" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#ef4444" />
            </marker>
          </defs>
          
          {/* Edges */}
          {graphEdges.map((edge, idx) => {
            const sourceNode = graphNodes.find(n => n.id === edge.source);
            const targetNode = graphNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;
            
            const isActive = step.activeEdge?.source === edge.source && step.activeEdge?.target === edge.target;
            const isCycle = step.cycleEdge?.source === edge.source && step.cycleEdge?.target === edge.target;
            
            let stroke = "#cbd5e1";
            let marker = "arrowhead";
            let strokeWidth = 2;
            
            if (isCycle) {
              stroke = "#ef4444";
              marker = "arrowhead-cycle";
              strokeWidth = 3;
            } else if (isActive) {
              stroke = "#f59e0b";
              marker = "arrowhead-active";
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
                markerEnd={`url(#${marker})`}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
              />
            );
          })}
          
          {/* Nodes */}
          {graphNodes.map(node => {
            const isMethod2 = selectedMethod === 'method2';
            const isVisiting = isMethod2 ? step.queue.includes(node.id) : step.visiting.includes(node.id);
            const isSafe = isMethod2
              ? step.processed.includes(node.id)
              : step.line > 6 && step.preMap[node.id]?.length === 0;
            const isCurrent = isMethod2 ? step.node === node.id : step.crs === node.id;
            const isCycleNode = isMethod2
              ? step.status === 'cycle' && !step.processed.includes(node.id) && (step.indegree[node.id] || 0) > 0
              : step.status === 'cycle' && step.crs === node.id;
            
            let fill = '#f8fafc';
            let stroke = '#cbd5e1';
            let textColor = '#64748b';
            
            if (isCycleNode) {
              fill = '#fee2e2';
              stroke = '#ef4444';
              textColor = '#b91c1c';
            } else if (isSafe) {
              fill = '#d1fae5';
              stroke = '#10b981';
              textColor = '#047857';
            } else if (isVisiting) {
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
                  className={isCurrent && !isCycleNode ? 'drop-shadow-md' : ''}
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
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b]"></div> Visiting</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#d1fae5] border-2 border-[#10b981]"></div> Safe (Cleared)</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fee2e2] border-2 border-[#ef4444]"></div> Cycle Detected</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-4 border-[#cbd5e1]"></div> Current Node</div>
      </div>
    </div>
  );
};

const VarRow = ({ label, value, highlight = false }: { label: string, value: any, highlight?: boolean }) => (
  <div className={`flex items-start justify-between py-2 border-b border-slate-100 ${highlight ? 'bg-amber-50/50' : ''}`}>
    <span className="font-mono text-xs text-slate-500">{label}</span>
    <span className="font-mono text-sm text-slate-800 text-right break-all">{value}</span>
  </div>
);

const VariablesView = ({
  step,
  numCourses,
  selectedMethod
}: {
  step: Step,
  numCourses: number,
  selectedMethod: MethodId
}) => {
  const isMethod2 = selectedMethod === 'method2';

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
          <VarRow label="numCourses" value={numCourses} />
          {isMethod2 ? (
            <>
              <VarRow label="node" value={step.node !== null ? step.node : 'None'} highlight={step.line === 16} />
              <VarRow label="nei" value={step.nei !== null ? step.nei : 'None'} highlight={step.line === 18} />
              <VarRow label="finish" value={step.finish !== null ? step.finish : 0} highlight={step.line === 17} />
              <VarRow label="returnValue" value={step.returnValue !== null ? (step.returnValue ? 'True' : 'False') : 'None'} highlight={step.returnValue !== null} />
            </>
          ) : (
            <>
              <VarRow label="c" value={step.c !== null ? step.c : 'None'} highlight={step.line === 26} />
              <VarRow label="crs" value={step.crs !== null ? step.crs : 'None'} highlight={step.line === 11} />
              <VarRow label="pre" value={step.pre !== null ? step.pre : 'None'} highlight={step.line === 19} />
              <VarRow label="returnValue" value={step.returnValue !== null ? (step.returnValue ? 'True' : 'False') : 'None'} highlight={step.returnValue !== null} />
            </>
          )}
          
          {isMethod2 ? (
            <>
              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">queue (deque)</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.queue.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> :
                    step.queue.map(v => (
                      <span key={v} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">
                        {v}
                      </span>
                    ))
                  }
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">indegree</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.indegree.map((v, idx) => (
                    <span key={idx} className={`px-2 py-0.5 rounded border ${v === 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                      {idx}:{v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">processed order</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.processed.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> :
                    step.processed.map(v => (
                      <span key={v} className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md text-xs font-bold border border-emerald-200">
                        {v}
                      </span>
                    ))
                  }
                </div>
              </div>

              <div className="py-3">
                <span className="font-mono text-xs text-slate-500 block mb-2">adj</span>
                <div className="flex flex-col gap-1 text-xs font-mono">
                  {Object.entries(step.adj).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-slate-500">{k}:</span>
                      <span className="text-slate-800">[{v.join(', ')}]</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">visiting (Set)</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.visiting.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> :
                    step.visiting.map(v => (
                      <span key={v} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">
                        {v}
                      </span>
                    ))
                  }
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">preMap</span>
                <div className="flex flex-col gap-1 text-xs font-mono">
                  {Object.entries(step.preMap).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-slate-500">{k}:</span>
                      <span className={v.length === 0 && step.line > 6 ? "text-emerald-600 font-bold" : "text-slate-800"}>
                        [{v.join(', ')}]
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="py-3">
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
        </div>
      </div>
    </div>
  );
};

export default function CourseSchedule() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const [selectedMethod, setSelectedMethod] = useState<MethodId>('method1');
  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];
  
  const steps = useRef(generateSteps(selectedMethod, selectedCase.numCourses, selectedCase.prerequisites)).current;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Regenerate steps when case changes
  useEffect(() => {
    const newSteps = generateSteps(selectedMethod, selectedCase.numCourses, selectedCase.prerequisites);
    steps.length = 0;
    steps.push(...newSteps);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [selectedCaseId, selectedMethod, steps, selectedCase]);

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
      }, 1000);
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
          <label htmlFor="test-case" className="text-sm font-medium text-slate-600">Test Case:</label>
          <select
            id="test-case"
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
              numCourses: selectedCase.numCourses,
              prerequisites: selectedCase.prerequisites
            }}
          />
        </div>
      </header>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={33} minSize={20}>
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
              selectedMethod={selectedMethod}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView
              step={currentStep}
              numCourses={selectedCase.numCourses}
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
            selectedMethod={selectedMethod}
          />
        </div>
        <div className="h-[400px]">
          <CodeView
            activeLine={currentStep.line}
            selectedMethod={selectedMethod}
            onMethodChange={setSelectedMethod}
          />
        </div>
        <div>
          <VariablesView
            step={currentStep}
            numCourses={selectedCase.numCourses}
            selectedMethod={selectedMethod}
          />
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
              style={{ width: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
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
