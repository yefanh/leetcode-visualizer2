import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { Group as PanelGroup, Panel, Separator as PanelResizeHandle } from 'react-resizable-panels';
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

type MethodId = 'backtracking' | 'hierholzer-rec' | 'hierholzer-iter';
type Ticket = [string, string];

type TestCase = {
  id: string;
  name: string;
  tickets: Ticket[];
  expected: string[];
};

type Step = {
  method: MethodId;
  line: number;
  explanation: string;
  src: string | null;
  depth: number;
  i: number | null;
  v: string | null;
  temp: string[];
  res: string[];
  finalPreview: string[];
  adj: Record<string, string[]>;
  activeEdge: { from: string; to: string } | null;
  callStack: string[];
  stack: string[];
};

const CASES_BY_METHOD: Record<MethodId, TestCase[]> = {
  backtracking: [
    {
      id: 'bt1',
      name: 'Example 1 (Given)',
      tickets: [
        ['JFK', 'SFO'],
        ['JFK', 'ATL'],
        ['SFO', 'ATL'],
        ['ATL', 'JFK'],
        ['ATL', 'SFO']
      ],
      expected: ['JFK', 'ATL', 'JFK', 'SFO', 'ATL', 'SFO']
    },
    {
      id: 'bt2',
      name: 'Example 2 (Backtracking Visible)',
      tickets: [
        ['JFK', 'KUL'],
        ['JFK', 'NRT'],
        ['NRT', 'JFK']
      ],
      expected: ['JFK', 'NRT', 'JFK', 'KUL']
    }
  ],
  'hierholzer-rec': [
    {
      id: 'hr1',
      name: 'Dry Run 1',
      tickets: [
        ['JFK', 'SFO'],
        ['JFK', 'ATL'],
        ['SFO', 'ATL'],
        ['ATL', 'JFK'],
        ['ATL', 'SFO']
      ],
      expected: ['JFK', 'ATL', 'JFK', 'SFO', 'ATL', 'SFO']
    },
    {
      id: 'hr2',
      name: 'Dry Run 2',
      tickets: [
        ['JFK', 'B'],
        ['JFK', 'A'],
        ['B', 'JFK']
      ],
      expected: ['JFK', 'B', 'JFK', 'A']
    }
  ],
  'hierholzer-iter': [
    {
      id: 'hi1',
      name: 'Dry Run 1 (Example 2 in Prompt)',
      tickets: [
        ['JFK', 'SFO'],
        ['JFK', 'ATL'],
        ['SFO', 'ATL'],
        ['ATL', 'JFK'],
        ['ATL', 'SFO']
      ],
      expected: ['JFK', 'ATL', 'JFK', 'SFO', 'ATL', 'SFO']
    },
    {
      id: 'hi2',
      name: 'Dry Run 2 (Dead-end First)',
      tickets: [
        ['JFK', 'B'],
        ['JFK', 'A'],
        ['B', 'JFK']
      ],
      expected: ['JFK', 'B', 'JFK', 'A']
    }
  ]
};

const CODE_BY_METHOD: Record<MethodId, string[]> = {
  backtracking: [
    'class Solution:',
    '    def findItinerary(self, tickets: List[List[str]]) -> List[str]:',
    '        adj = {src: [] for src, dst in tickets}',
    '        tickets.sort()',
    '        for src, dst in tickets:',
    '            adj[src].append(dst)',
    '',
    '        res = ["JFK"]',
    '        def dfs(src):',
    '            if len(res) == len(tickets) + 1:',
    '                return True',
    '            if src not in adj:',
    '                return False',
    '            temp = list(adj[src])',
    '            for i, v in enumerate(temp):',
    '                adj[src].pop(i)',
    '                res.append(v)',
    '                if dfs(v): return True',
    '                adj[src].insert(i, v)',
    '                res.pop()',
    '            return False',
    '        dfs("JFK")',
    '        return res'
  ],
  'hierholzer-rec': [
    'class Solution:',
    '    def findItinerary(self, tickets: List[List[str]]) -> List[str]:',
    '        adj = defaultdict(list)',
    '        for src, dst in sorted(tickets)[::-1]:',
    '            adj[src].append(dst)',
    '        res = []',
    '        def dfs(src):',
    '            while adj[src]:',
    '                dst = adj[src].pop()',
    '                dfs(dst)',
    '            res.append(src)',
    '        dfs("JFK")',
    '        return res[::-1]'
  ],
  'hierholzer-iter': [
    'class Solution:',
    '    def findItinerary(self, tickets: List[List[str]]) -> List[str]:',
    '        adj = defaultdict(list)',
    '        for src, dst in sorted(tickets)[::-1]:',
    '            adj[src].append(dst)',
    '        stack = ["JFK"]',
    '        res = []',
    '        while stack:',
    '            curr = stack[-1]',
    '            if not adj[curr]:',
    '                res.append(stack.pop())',
    '            else:',
    '                stack.append(adj[curr].pop())',
    '        return res[::-1]'
  ]
};

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

function cloneAdj(adj: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const k of Object.keys(adj)) out[k] = [...adj[k]];
  return out;
}

function buildReversedAdj(tickets: Ticket[]): Record<string, string[]> {
  const adj: Record<string, string[]> = {};
  const sorted = [...tickets].sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0]))).reverse();
  for (const [src, dst] of sorted) {
    if (!adj[src]) adj[src] = [];
    adj[src].push(dst);
  }
  return adj;
}

function generateBacktrackingSteps(testCase: TestCase): Step[] {
  const steps: Step[] = [];
  const tickets = testCase.tickets.map((t) => [t[0], t[1]] as Ticket);
  const adj: Record<string, string[]> = {};
  const res: string[] = ['JFK'];
  const callStack: string[] = [];

  const push = (line: number, explanation: string, src: string | null, depth: number, i: number | null = null, v: string | null = null, temp: string[] = [], activeEdge: { from: string; to: string } | null = null) => {
    steps.push({
      method: 'backtracking',
      line,
      explanation,
      src,
      depth,
      i,
      v,
      temp: [...temp],
      res: [...res],
      finalPreview: [...res],
      adj: cloneAdj(adj),
      activeEdge,
      callStack: [...callStack],
      stack: []
    });
  };

  for (const [src] of tickets) if (!adj[src]) adj[src] = [];
  push(3, 'Build adjacency map keys from sources.', null, 0);

  tickets.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
  push(4, 'Sort tickets lexicographically.', null, 0);

  for (const [src, dst] of tickets) {
    adj[src].push(dst);
    push(6, `Append ${src}->${dst}.`, src, 0, null, dst, [], { from: src, to: dst });
  }

  const dfs = (src: string, depth: number): boolean => {
    callStack.push(src);
    push(9, `Enter dfs(${src}).`, src, depth);

    if (res.length === tickets.length + 1) {
      push(11, 'All tickets used; return True.', src, depth);
      callStack.pop();
      return true;
    }

    if (!(src in adj)) {
      push(13, `${src} not in adj; return False.`, src, depth);
      callStack.pop();
      return false;
    }

    const temp = [...adj[src]];
    push(14, `temp = list(adj[${src}]) => [${temp.join(', ')}]`, src, depth, null, null, temp);

    for (let i = 0; i < temp.length; i++) {
      const v = temp[i];
      push(15, `Try i=${i}, v=${v}.`, src, depth, i, v, temp, { from: src, to: v });
      adj[src].splice(i, 1);
      push(16, `Use edge ${src}->${v}.`, src, depth, i, v, temp, { from: src, to: v });
      res.push(v);
      push(17, `Append ${v} to path.`, src, depth, i, v, temp, { from: src, to: v });
      if (dfs(v, depth + 1)) {
        push(18, `dfs(${v}) True; keep branch.`, src, depth, i, v, temp, { from: src, to: v });
        callStack.pop();
        return true;
      }
      adj[src].splice(i, 0, v);
      push(19, `Backtrack restore ${src}->${v}.`, src, depth, i, v, temp, { from: src, to: v });
      res.pop();
      push(20, `Backtrack pop ${v}.`, src, depth, i, v, temp, { from: src, to: v });
    }

    push(21, `All choices from ${src} failed.`, src, depth);
    callStack.pop();
    return false;
  };

  push(22, 'Start dfs("JFK").', 'JFK', 0);
  dfs('JFK', 0);
  push(23, `Return [${res.join(', ')}].`, null, 0);
  return steps;
}

function generateHierholzerRecursiveSteps(testCase: TestCase): Step[] {
  const steps: Step[] = [];
  const adj = buildReversedAdj(testCase.tickets);
  const res: string[] = [];
  const callStack: string[] = [];

  const push = (line: number, explanation: string, src: string | null, depth: number, v: string | null = null, activeEdge: { from: string; to: string } | null = null) => {
    steps.push({
      method: 'hierholzer-rec',
      line,
      explanation,
      src,
      depth,
      i: null,
      v,
      temp: src && adj[src] ? [...adj[src]] : [],
      res: [...res],
      finalPreview: [...res].reverse(),
      adj: cloneAdj(adj),
      activeEdge,
      callStack: [...callStack],
      stack: [...callStack]
    });
  };

  push(3, 'Build reversed-sorted adjacency for lexical pop().', null, 0);
  push(6, 'Initialize res = []', null, 0);

  const dfs = (src: string, depth: number) => {
    callStack.push(src);
    push(7, `Enter dfs(${src}).`, src, depth);

    while (adj[src] && adj[src].length > 0) {
      const dst = adj[src].pop() as string;
      push(8, `Pop lexical smallest dst=${dst} from adj[${src}].`, src, depth, dst, { from: src, to: dst });
      dfs(dst, depth + 1);
    }

    res.push(src);
    push(11, `Dead-end at ${src}; append to res (postorder).`, src, depth);
    callStack.pop();
  };

  push(12, 'Start dfs("JFK").', 'JFK', 0);
  dfs('JFK', 0);
  push(13, `Return res[::-1] = [${[...res].reverse().join(', ')}].`, null, 0);
  return steps;
}

function generateHierholzerIterativeSteps(testCase: TestCase): Step[] {
  const steps: Step[] = [];
  const adj = buildReversedAdj(testCase.tickets);
  const stack: string[] = ['JFK'];
  const res: string[] = [];

  const push = (line: number, explanation: string, curr: string | null, v: string | null = null, activeEdge: { from: string; to: string } | null = null) => {
    steps.push({
      method: 'hierholzer-iter',
      line,
      explanation,
      src: curr,
      depth: stack.length - 1,
      i: null,
      v,
      temp: curr && adj[curr] ? [...adj[curr]] : [],
      res: [...res],
      finalPreview: [...res].reverse(),
      adj: cloneAdj(adj),
      activeEdge,
      callStack: [],
      stack: [...stack]
    });
  };

  push(3, 'Build reversed-sorted adjacency so pop() returns lexical smallest.', null);
  push(6, 'Initialize stack=["JFK"], res=[].', 'JFK');

  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    push(8, `curr = stack[-1] = ${curr}.`, curr);

    if (!adj[curr] || adj[curr].length === 0) {
      const popped = stack.pop() as string;
      res.push(popped);
      push(10, `No outgoing flights: res.append(stack.pop()) => append ${popped}.`, curr, popped);
    } else {
      const dst = adj[curr].pop() as string;
      stack.push(dst);
      push(12, `Take edge ${curr}->${dst}: stack.append(adj[curr].pop()).`, curr, dst, { from: curr, to: dst });
    }
  }

  push(13, `Done. res append-order=[${res.join(', ')}], reverse => [${[...res].reverse().join(', ')}].`, null);
  return steps;
}

const GraphView = ({ tickets, step }: { tickets: Ticket[]; step: Step }) => {
  const nodes = useMemo(() => {
    const set = new Set<string>();
    for (const [a, b] of tickets) {
      set.add(a);
      set.add(b);
    }
    return [...set].sort();
  }, [tickets]);

  const positions = useMemo(() => {
    const centerX = 180;
    const centerY = 130;
    const radius = 88;
    const out: Record<string, { x: number; y: number }> = {};
    const n = Math.max(1, nodes.length);
    nodes.forEach((name, idx) => {
      const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
      out[name] = {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle)
      };
    });
    return out;
  }, [nodes]);

  const previewPath = step.method === 'backtracking' ? step.res : step.finalPreview;
  const usedEdges = new Set<string>();
  for (let i = 0; i + 1 < previewPath.length; i++) {
    usedEdges.add(`${previewPath[i]}->${previewPath[i + 1]}`);
  }

  return (
    <div className="flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="text-xs text-slate-500 mb-2">
        {step.method === 'backtracking'
          ? `Current route: ${step.res.join(' -> ')}`
          : `res append-order: [${step.res.join(', ')}] | reverse: [${step.finalPreview.join(', ')}]`}
      </div>
      <div className="relative w-full h-full min-h-[260px] bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner">
        <svg className="w-full h-full" viewBox="0 0 360 260" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="i-arrow-gray" markerWidth="10" markerHeight="7" refX="14" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#cbd5e1" />
            </marker>
            <marker id="i-arrow-green" markerWidth="10" markerHeight="7" refX="14" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#10b981" />
            </marker>
            <marker id="i-arrow-orange" markerWidth="10" markerHeight="7" refX="14" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
            </marker>
          </defs>

          {tickets.map(([a, b], idx) => {
            const p1 = positions[a];
            const p2 = positions[b];
            if (!p1 || !p2) return null;
            const key = `${a}->${b}`;
            const isUsed = usedEdges.has(key);
            const isActive = step.activeEdge?.from === a && step.activeEdge?.to === b;

            return (
              <line
                key={`${a}-${b}-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={isActive ? '#f59e0b' : isUsed ? '#10b981' : '#cbd5e1'}
                strokeWidth={isActive ? 3 : isUsed ? 2.4 : 1.6}
                markerEnd={isActive ? 'url(#i-arrow-orange)' : isUsed ? 'url(#i-arrow-green)' : 'url(#i-arrow-gray)'}
                strokeDasharray={isActive ? '5 3' : undefined}
              />
            );
          })}

          {nodes.map((name) => {
            const p = positions[name];
            const inPath = previewPath.includes(name);
            const isTop = step.src === name;
            return (
              <g key={name}>
                <motion.circle
                  cx={p.x}
                  cy={p.y}
                  r={16}
                  fill={isTop ? '#fef3c7' : inPath ? '#d1fae5' : '#ffffff'}
                  stroke={isTop ? '#f59e0b' : inPath ? '#10b981' : '#94a3b8'}
                  strokeWidth={2.2}
                  animate={{ scale: isTop ? 1.08 : 1 }}
                  transition={{ duration: 0.2 }}
                />
                <text x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="middle" className="text-[10px] font-bold" fill="#334155">
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

const VariablesView = ({ step, expected }: { step: Step; expected: string[] }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 h-full overflow-auto shadow-sm">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 mb-3">
        <div className="flex items-center gap-2 text-slate-800 font-semibold mb-2">
          <span className="inline-block w-2 h-2 rounded-full bg-indigo-500" />
          Explanation
        </div>
        <div className="text-sm text-slate-700 leading-6">{step.explanation}</div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs font-mono space-y-3">
        <div className="flex items-center gap-2 text-slate-800 font-semibold mb-1">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Variables
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <div className="text-slate-500">src/curr</div><div className="text-slate-800">{step.src ?? '-'}</div>
          <div className="text-slate-500">depth</div><div className="text-slate-800">{step.depth}</div>
          <div className="text-slate-500">i</div><div className="text-slate-800">{step.i ?? '-'}</div>
          <div className="text-slate-500">v/dst</div><div className="text-slate-800">{step.v ?? '-'}</div>
          <div className="text-slate-500">line</div><div className="text-slate-800">{step.line}</div>
        </div>

        {step.method === 'hierholzer-iter' && (
          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">stack</div>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-2">[{step.stack.join(' -> ')}]</div>
          </div>
        )}

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">adj (remaining tickets)</div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-2 max-h-32 overflow-auto leading-6">
            {Object.keys(step.adj).sort().map((k) => (
              <div key={k}>{k}: [{step.adj[k].join(', ')}]</div>
            ))}
          </div>
        </div>

        {step.method === 'backtracking' ? (
          <>
            <div className="border-t border-slate-200 pt-2">
              <div className="text-slate-500 mb-1">temp = list(adj[src])</div>
              <div className="rounded-md bg-slate-50 border border-slate-200 p-2">[{step.temp.join(', ')}]</div>
            </div>
            <div className="border-t border-slate-200 pt-2">
              <div className="text-slate-500 mb-1">res (current path)</div>
              <div className="rounded-md bg-slate-50 border border-slate-200 p-2">[{step.res.join(', ')}]</div>
            </div>
          </>
        ) : (
          <>
            <div className="border-t border-slate-200 pt-2">
              <div className="text-slate-500 mb-1">res append-order (postorder)</div>
              <div className="rounded-md bg-slate-50 border border-slate-200 p-2">[{step.res.join(', ')}]</div>
            </div>
            <div className="border-t border-slate-200 pt-2">
              <div className="text-slate-500 mb-1">res[::-1] preview</div>
              <div className="rounded-md bg-emerald-50 border border-emerald-200 p-2 text-emerald-800">[{step.finalPreview.join(', ')}]</div>
            </div>
          </>
        )}

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">callStack</div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-2">[{step.callStack.join(' -> ')}]</div>
        </div>

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">expected output</div>
          <div className="rounded-md bg-emerald-50 border border-emerald-200 p-2 text-emerald-800">[{expected.join(', ')}]</div>
        </div>
      </div>
    </div>
  );
};

export default function ReconstructItinerary() {
  const [method, setMethod] = useState<MethodId>('backtracking');
  const [selectedCaseId, setSelectedCaseId] = useState(CASES_BY_METHOD.backtracking[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const timerRef = useRef<number | null>(null);

  const cases = CASES_BY_METHOD[method];
  const selectedCase = useMemo(() => cases.find((tc) => tc.id === selectedCaseId) || cases[0], [cases, selectedCaseId]);
  const codeLines = CODE_BY_METHOD[method];

  const steps = useMemo(() => {
    if (method === 'backtracking') return generateBacktrackingSteps(selectedCase);
    if (method === 'hierholzer-rec') return generateHierholzerRecursiveSteps(selectedCase);
    return generateHierholzerIterativeSteps(selectedCase);
  }, [method, selectedCase]);

  const currentStep = steps[Math.min(currentStepIdx, steps.length - 1)] || steps[0];

  useEffect(() => {
    setSelectedCaseId(CASES_BY_METHOD[method][0].id);
    setIsPlaying(false);
    setCurrentStepIdx(0);
  }, [method]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  }, [selectedCaseId]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = window.setInterval(() => {
        setCurrentStepIdx((prev) => {
          if (prev < steps.length - 1) return prev + 1;
          setIsPlaying(false);
          return prev;
        });
      }, 950);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, steps.length]);

  return (
    <div className="flex flex-col h-full">
      <header className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-slate-600 shrink-0">Method:</span>
          <button onClick={() => setMethod('backtracking')} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${method === 'backtracking' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            DFS + Backtracking
          </button>
          <button onClick={() => setMethod('hierholzer-rec')} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${method === 'hierholzer-rec' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            Hierholzer (Recursive)
          </button>
          <button onClick={() => setMethod('hierholzer-iter')} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${method === 'hierholzer-iter' ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            Hierholzer (Iteration)
          </button>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <label htmlFor="test-case-332" className="text-sm font-medium text-slate-600 shrink-0">Test Case:</label>
          <select
            id="test-case-332"
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 outline-none shadow-sm cursor-pointer shrink-0"
          >
            {cases.map((tc) => (
              <option key={tc.id} value={tc.id}>{tc.name}</option>
            ))}
          </select>
          <CaseInputsCard className="min-w-0 max-w-[720px]" data={{ tickets: selectedCase.tickets }} />
        </div>
      </header>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={35} minSize={22}>
            <CodeWithNotes
              codeLines={codeLines}
              activeLine={currentStep.line}
              noteScope={`lc332:${method}`}
              renderHighlightedLine={(line) => line
                .replace(/\b(class|def|if|in|return|for|while|not|and|or|continue|else)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
                .replace(/\b(tickets|adj|src|dst|res|dfs|temp|i|v|JFK|True|False|defaultdict|stack|curr)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
                .replace(/\b(List|len|sort|append|pop|insert|enumerate|list)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={40} minSize={28}>
            <GraphView tickets={selectedCase.tickets} step={currentStep} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView step={currentStep} expected={selectedCase.expected} />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-4 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[380px] min-h-0">
          <CodeWithNotes
            codeLines={codeLines}
            activeLine={currentStep.line}
            noteScope={`lc332:${method}`}
            renderHighlightedLine={(line) => line
              .replace(/\b(class|def|if|in|return|for|while|not|and|or|continue|else)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
              .replace(/\b(tickets|adj|src|dst|res|dfs|temp|i|v|JFK|True|False|defaultdict|stack|curr)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
              .replace(/\b(List|len|sort|append|pop|insert|enumerate|list)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
          />
        </div>
        <div className="h-[380px] min-h-0">
          <GraphView tickets={selectedCase.tickets} step={currentStep} />
        </div>
        <div className="h-[320px] min-h-0">
          <VariablesView step={currentStep} expected={selectedCase.expected} />
        </div>
      </div>

      <div className="mt-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => { setIsPlaying(false); setCurrentStepIdx(0); }} className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-full transition-colors" title="Reset">
            <RotateCcw size={20} />
          </button>
          <button onClick={() => { setIsPlaying(false); setCurrentStepIdx((prev) => Math.max(0, prev - 1)); }} disabled={currentStepIdx === 0} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipBack size={20} />
          </button>
          <button onClick={() => setIsPlaying((v) => !v)} className="p-3.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-full transition-all shadow-md shadow-indigo-200 active:scale-95">
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={() => { setIsPlaying(false); setCurrentStepIdx((prev) => Math.min(steps.length - 1, prev + 1)); }} disabled={currentStepIdx === steps.length - 1} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipForward size={20} />
          </button>
        </div>

        <div className="flex-1 w-full flex items-center gap-4">
          <span className="text-xs font-mono font-medium text-slate-400 w-20 text-right">
            {currentStepIdx + 1} / {steps.length}
          </span>
          <div
            className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden relative cursor-pointer group"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const percent = (e.clientX - rect.left) / rect.width;
              setCurrentStepIdx(Math.min(steps.length - 1, Math.max(0, Math.floor(percent * steps.length))));
              setIsPlaying(false);
            }}
          >
            <motion.div
              className="absolute top-0 left-0 h-full bg-indigo-500 group-hover:bg-indigo-600 transition-colors"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStepIdx + 1) / Math.max(1, steps.length)) * 100}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
