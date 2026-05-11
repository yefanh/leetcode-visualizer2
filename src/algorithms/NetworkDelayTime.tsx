import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

type GraphNode = {
  id: number;
  x: number;
  y: number;
};

type GraphEdge = {
  source: number;
  target: number;
  w: number;
};

type TestCase = {
  id: string;
  name: string;
  n: number;
  k: number;
  times: number[][];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
};

type Step = {
  line: number;
  explanation: string;
  edges: Record<number, Array<[number, number]>>;
  heap: Array<[number, number]>;
  visit: number[];
  t: number;
  currentDist: number | null;
  currentNode: number | null;
  n2: number | null;
  w2: number | null;
  result: number | null;
  activeEdge: { source: number; target: number } | null;
  status: 'running' | 'done' | 'unreachable';
};

const TEST_CASES: TestCase[] = [
  {
    id: 'case1',
    name: 'Case 1: Basic Reachable Graph',
    n: 4,
    k: 2,
    times: [[2, 1, 1], [2, 3, 1], [3, 4, 1]],
    graphNodes: [
      { id: 1, x: 65, y: 130 },
      { id: 2, x: 145, y: 50 },
      { id: 3, x: 225, y: 130 },
      { id: 4, x: 145, y: 210 }
    ],
    graphEdges: [
      { source: 2, target: 1, w: 1 },
      { source: 2, target: 3, w: 1 },
      { source: 3, target: 4, w: 1 }
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Stale Heap Entry (Continue)',
    n: 4,
    k: 1,
    times: [[1, 2, 5], [1, 3, 1], [3, 2, 1], [2, 4, 1], [3, 4, 5]],
    graphNodes: [
      { id: 1, x: 55, y: 130 },
      { id: 2, x: 160, y: 50 },
      { id: 3, x: 160, y: 210 },
      { id: 4, x: 265, y: 130 }
    ],
    graphEdges: [
      { source: 1, target: 2, w: 5 },
      { source: 1, target: 3, w: 1 },
      { source: 3, target: 2, w: 1 },
      { source: 2, target: 4, w: 1 },
      { source: 3, target: 4, w: 5 }
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Unreachable Node',
    n: 4,
    k: 1,
    times: [[1, 2, 1], [2, 3, 2]],
    graphNodes: [
      { id: 1, x: 55, y: 130 },
      { id: 2, x: 145, y: 85 },
      { id: 3, x: 235, y: 130 },
      { id: 4, x: 145, y: 210 }
    ],
    graphEdges: [
      { source: 1, target: 2, w: 1 },
      { source: 2, target: 3, w: 2 }
    ]
  }
];

const CODE_LINES = [
  'class Solution:',
  '    def networkDelayTime(self, times: List[List[int]], n: int, k: int) -> int:',
  '        edges = collections.defaultdict(list)',
  '        for u, v, w in times:',
  '            edges[u].append((v, w))',
  '',
  '        minHeap = [(0, k)]',
  '        visit = set()',
  '        t = 0',
  '        while minHeap:',
  '            w1, n1 = heapq.heappop(minHeap)',
  '            if n1 in visit:',
  '                continue',
  '            visit.add(n1)',
  '            t = w1',
  '',
  '            for n2, w2 in edges[n1]:',
  '                if n2 not in visit:',
  '                    heapq.heappush(minHeap, (w1 + w2, n2))',
  '        return t if len(visit) == n else -1'
];

const createEdgesMap = (n: number) => {
  const edges: Record<number, Array<[number, number]>> = {};
  for (let i = 1; i <= n; i++) {
    edges[i] = [];
  }
  return edges;
};

const createStep = (n: number): Step => ({
  line: 0,
  explanation: '',
  edges: createEdgesMap(n),
  heap: [],
  visit: [],
  t: 0,
  currentDist: null,
  currentNode: null,
  n2: null,
  w2: null,
  result: null,
  activeEdge: null,
  status: 'running'
});

const pushHeap = (heap: Array<[number, number]>, item: [number, number]) => {
  heap.push(item);
  heap.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
};

const popHeap = (heap: Array<[number, number]>) => {
  heap.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  return heap.shift() as [number, number];
};

const generateSteps = (times: number[][], n: number, k: number) => {
  const steps: Step[] = [];
  const edges = createEdgesMap(n);
  const minHeap: Array<[number, number]> = [];
  const visit = new Set<number>();
  let t = 0;

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const step = createStep(n);
    step.line = line;
    step.explanation = explanation;
    step.edges = JSON.parse(JSON.stringify(edges));
    step.heap = [...minHeap];
    step.visit = Array.from(visit);
    step.t = t;
    Object.assign(step, overrides);
    steps.push(step);
  };

  push(3, 'Initialize edges map (defaultdict(list)).');
  for (const [u, v, w] of times) {
    push(4, `Read directed edge (${u}, ${v}, w=${w}).`, {
      currentNode: u,
      n2: v,
      w2: w,
      activeEdge: { source: u, target: v }
    });
    edges[u].push([v, w]);
    push(5, `Append (${v}, ${w}) into edges[${u}].`, {
      currentNode: u,
      n2: v,
      w2: w,
      activeEdge: { source: u, target: v }
    });
  }

  pushHeap(minHeap, [0, k]);
  push(7, `Initialize minHeap = [(0, ${k})].`);
  push(8, 'Initialize visit set.');
  push(9, 'Initialize t = 0.');

  while (minHeap.length > 0) {
    push(10, `Heap is not empty: [${minHeap.map(([d, node]) => `(${d},${node})`).join(', ')}].`);

    const [w1, n1] = popHeap(minHeap);
    push(11, `Pop smallest pair (${w1}, ${n1}).`, {
      currentDist: w1,
      currentNode: n1
    });

    if (visit.has(n1)) {
      push(12, `Node ${n1} already visited, skip stale heap entry.`, {
        currentDist: w1,
        currentNode: n1
      });
      push(13, 'Continue to next heap pop.', {
        currentDist: w1,
        currentNode: n1
      });
      continue;
    }

    visit.add(n1);
    push(14, `Mark node ${n1} as visited.`, {
      currentDist: w1,
      currentNode: n1
    });

    t = w1;
    push(15, `Update t = ${w1}.`, {
      currentDist: w1,
      currentNode: n1
    });

    for (const [n2, w2] of edges[n1]) {
      push(17, `Inspect outgoing edge ${n1} -> ${n2} (w=${w2}).`, {
        currentDist: w1,
        currentNode: n1,
        n2,
        w2,
        activeEdge: { source: n1, target: n2 }
      });

      if (!visit.has(n2)) {
        push(18, `Node ${n2} not visited, push (${w1 + w2}, ${n2}) to heap.`, {
          currentDist: w1,
          currentNode: n1,
          n2,
          w2,
          activeEdge: { source: n1, target: n2 }
        });
        pushHeap(minHeap, [w1 + w2, n2]);
        push(19, `Heap now: [${minHeap.map(([d, node]) => `(${d},${node})`).join(', ')}].`, {
          currentDist: w1,
          currentNode: n1,
          n2,
          w2,
          activeEdge: { source: n1, target: n2 }
        });
      }
    }
  }

  const ok = visit.size === n;
  push(20, ok
    ? `All nodes reached (${visit.size}/${n}). Return t = ${t}.`
    : `Only ${visit.size}/${n} nodes reached. Return -1.`, {
    result: ok ? t : -1,
    status: ok ? 'done' : 'unreachable'
  });

  return steps;
};

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc743:method1"
      renderHighlightedLine={(line) => line
        .replace(/\b(class|def|if|in|return|for|not|while|else|continue)\b/g, m => `<span class=\"text-[#ff7b72]\">${m}</span>`)
        .replace(/\b(times|n|k|u|v|w|edges|minHeap|visit|t|w1|n1|n2|w2|heapq|collections|len)\b/g, m => `<span class=\"text-[#79c0ff]\">${m}</span>`)
        .replace(/\b(List|int|set|list|defaultdict|append|heappop|heappush|False|True)\b/g, m => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
    />
  );
};

const GraphView = ({ step, graphNodes, graphEdges }: { step: Step; graphNodes: GraphNode[]; graphEdges: GraphEdge[] }) => {
  const heapNodes = new Set(step.heap.map(([, node]) => node));
  const visitedNodes = new Set(step.visit);

  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
        <svg className="w-full h-full" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrowhead-743" markerWidth="10" markerHeight="7" refX="24" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#cbd5e1" />
            </marker>
            <marker id="arrowhead-active-743" markerWidth="10" markerHeight="7" refX="24" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
            </marker>
          </defs>

          {graphEdges.map((edge, idx) => {
            const sourceNode = graphNodes.find(n => n.id === edge.source);
            const targetNode = graphNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isActive = step.activeEdge?.source === edge.source && step.activeEdge?.target === edge.target;
            const stroke = isActive ? '#f59e0b' : '#cbd5e1';
            const marker = isActive ? 'arrowhead-active-743' : 'arrowhead-743';

            const labelX = (sourceNode.x + targetNode.x) / 2;
            const labelY = (sourceNode.y + targetNode.y) / 2 - 6;

            return (
              <g key={`${edge.source}-${edge.target}-${idx}`}>
                <motion.line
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
                <text x={labelX} y={labelY} textAnchor="middle" className="text-[11px] fill-slate-500 font-mono">
                  {edge.w}
                </text>
              </g>
            );
          })}

          {graphNodes.map((node) => {
            const isCurrent = step.currentNode === node.id;
            const isVisited = visitedNodes.has(node.id);
            const isInHeap = heapNodes.has(node.id);

            let fill = '#f8fafc';
            let stroke = '#cbd5e1';
            let textColor = '#64748b';

            if (isVisited) {
              fill = '#d1fae5';
              stroke = '#10b981';
              textColor = '#047857';
            } else if (isInHeap) {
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
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b]"></div> In Heap</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#d1fae5] border-2 border-[#10b981]"></div> Visited</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full border-4 border-[#cbd5e1]"></div> Current Pop</div>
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

const VariablesView = ({ step, n, k }: { step: Step; n: number; k: number }) => {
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
          <VarRow label="k" value={k} />
          <VarRow label="t" value={step.t} highlight={step.line === 15 || step.line === 20} />
          <VarRow label="(w1, n1)" value={step.currentNode !== null ? `(${step.currentDist}, ${step.currentNode})` : 'None'} highlight={step.line === 11} />
          <VarRow label="(n2, w2)" value={step.n2 !== null ? `(${step.n2}, ${step.w2})` : 'None'} highlight={step.line === 17 || step.line === 18} />
          <VarRow label="result" value={step.result === null ? 'Pending' : step.result} highlight={step.result !== null} />

          <div className="py-3 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-2">visit set</span>
            <div className="flex flex-wrap gap-1.5 min-h-[28px]">
              {step.visit.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.visit.map((v) => (
                <span key={v} className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md text-xs font-bold border border-emerald-200">{v}</span>
              ))}
            </div>
          </div>

          <div className="py-3 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-2">minHeap</span>
            <div className="flex flex-col gap-1 text-xs font-mono">
              {step.heap.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.heap.map((pair, idx) => (
                <div key={`${pair[0]}-${pair[1]}-${idx}`} className="text-slate-700">({pair[0]}, {pair[1]})</div>
              ))}
            </div>
          </div>

          <div className="py-3">
            <span className="font-mono text-xs text-slate-500 block mb-2">edges map</span>
            <div className="flex flex-col gap-1 text-xs font-mono">
              {Object.entries(step.edges).map(([node, list]) => (
                <div key={node} className="flex gap-2">
                  <span className="text-slate-500">{node}:</span>
                  <span className="text-slate-800">[{list.map(([to, w]) => `(${to},${w})`).join(', ')}]</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function NetworkDelayTime() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const selectedCase = TEST_CASES.find((tc) => tc.id === selectedCaseId) || TEST_CASES[0];

  const steps = useRef(generateSteps(selectedCase.times, selectedCase.n, selectedCase.k)).current;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const newSteps = generateSteps(selectedCase.times, selectedCase.n, selectedCase.k);
    steps.length = 0;
    steps.push(...newSteps);
    setCurrentStepIndex(0);
    setIsPlaying(false);
  }, [selectedCaseId, selectedCase, steps]);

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
      }, 950);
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
          <label htmlFor="test-case-743" className="text-sm font-medium text-slate-600">Test Case:</label>
          <select
            id="test-case-743"
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 outline-none shadow-sm cursor-pointer"
          >
            {TEST_CASES.map((tc) => (
              <option key={tc.id} value={tc.id}>{tc.name}</option>
            ))}
          </select>
          <CaseInputsCard
            className="ml-2"
            data={{
              times: selectedCase.times,
              n: selectedCase.n,
              k: selectedCase.k
            }}
          />
        </div>
      </header>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={33} minSize={22}>
            <CodeView activeLine={currentStep.line} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={42} minSize={30}>
            <GraphView step={currentStep} graphNodes={selectedCase.graphNodes} graphEdges={selectedCase.graphEdges} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView step={currentStep} n={selectedCase.n} k={selectedCase.k} />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-6 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[400px]">
          <GraphView step={currentStep} graphNodes={selectedCase.graphNodes} graphEdges={selectedCase.graphEdges} />
        </div>
        <div className="h-[420px]">
          <CodeView activeLine={currentStep.line} />
        </div>
        <div>
          <VariablesView step={currentStep} n={selectedCase.n} k={selectedCase.k} />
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
