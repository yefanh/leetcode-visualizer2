import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import CodeWithNotes from '../components/CodeWithNotes';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

type MethodId = 'method2' | 'method3';

type Point = { x: number; y: number };
type Edge = { source: number; target: number; cost: number };

type TestCase = {
  id: string;
  name: string;
  points: Point[];
};

type Method2Trace = {
  N: number;
  i: number | null;
  j: number | null;
  x1: number | null;
  y1: number | null;
  x2: number | null;
  y2: number | null;
  dist: number | null;
  res: number;
  cost: number | null;
  node: number | null;
  neiCost: number | null;
  nei: number | null;
  visit: number[];
  minH: Array<[number, number]>;
  adjSnapshot: Array<Array<[number, number]>>;
  adjFocusIndex: number | null;
  adjFocusList: Array<[number, number]>;
  adjEdgeCount: number;
};

type Method3Trace = {
  N: number;
  round: number | null;
  i: number | null;
  u: number | null;
  v: number | null;
  dist: number | null;
  res: number;
  inMST: number[];
  minDist: number[];
  parent: number[];
};

type Step = {
  method: MethodId;
  line: number;
  explanation: string;
  method2Trace: Method2Trace | null;
  method3Trace: Method3Trace | null;
  totalCost: number;
  visited: number[];
  heap: Array<[number, number]>;
  minDist: number[];
  parent: number[];
  mstEdges: Edge[];
  activeEdge: Edge | null;
  pickedNode: number | null;
  result: number | null;
};

const TEST_CASES: TestCase[] = [
  {
    id: 'case1',
    name: 'Case 1: LeetCode Example',
    points: [
      { x: 0, y: 0 },
      { x: 2, y: 2 },
      { x: 3, y: 10 },
      { x: 5, y: 2 },
      { x: 7, y: 0 }
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Symmetric Shape',
    points: [
      { x: 0, y: 0 },
      { x: 2, y: 1 },
      { x: 4, y: 0 },
      { x: 2, y: -2 },
      { x: 6, y: 1 }
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Small Triangle',
    points: [
      { x: 1, y: 1 },
      { x: 3, y: 4 },
      { x: 6, y: 2 }
    ]
  }
];

const METHOD_SNIPPETS: Record<MethodId, { title: string; codeLines: string[] }> = {
  method2: {
    title: "Method 2: Prim's Algorithm (Heap + Full Graph)",
    codeLines: [
      'class Solution:',
      '    def minCostConnectPoints(self, points: List[List[int]]) -> int:',
      '        N = len(points)',
      '        adj = {i: [] for i in range(N)}',
      '        for i in range(N):',
      '            x1, y1 = points[i]',
      '            for j in range(i + 1, N):',
      '                x2, y2 = points[j]',
      '                dist = abs(x1 - x2) + abs(y1 - y2)',
      '                adj[i].append([dist, j])',
      '                adj[j].append([dist, i])',
      '',
      '        res = 0',
      '        visit = set()',
      '        minH = [[0, 0]]',
      '        while len(visit) < N:',
      '            cost, i = heapq.heappop(minH)',
      '            if i in visit:',
      '                continue',
      '            res += cost',
      '            visit.add(i)',
      '            for neiCost, nei in adj[i]:',
      '                if nei not in visit:',
      '                    heapq.heappush(minH, [neiCost, nei])',
      '        return res'
    ]
  },
  method3: {
    title: "Method 3: Prim's Algorithm (Optimal)",
    codeLines: [
      'class Solution:',
      '    def minCostConnectPoints(self, points: List[List[int]]) -> int:',
      '        N = len(points)',
      '        inMST = [False] * N',
      '        minDist = [float("inf")] * N',
      '        parent = [-1] * N',
      '        minDist[0] = 0',
      '        res = 0',
      '',
      '        for _ in range(N):',
      '            u = -1',
      '            for i in range(N):',
      '                if not inMST[i] and (u == -1 or minDist[i] < minDist[u]):',
      '                    u = i',
      '',
      '            inMST[u] = True',
      '            res += minDist[u]',
      '',
      '            for v in range(N):',
      '                if not inMST[v]:',
      '                    dist = abs(points[u][0] - points[v][0]) + abs(points[u][1] - points[v][1])',
      '                    if dist < minDist[v]:',
      '                        minDist[v] = dist',
      '                        parent[v] = u',
      '        return res'
    ]
  }
};

const manhattan = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const formatPointsInput = (points: Point[]) => `points = [${points.map((p) => `[${p.x},${p.y}]`).join(',')}]`;

function generateMethod2Steps(points: Point[]): Step[] {
  const N = points.length;
  const steps: Step[] = [];
  const adj: Array<Array<[number, number]>> = Array.from({ length: N }, () => []);
  const visit = new Set<number>();
  const heap: Array<[number, number]> = [[0, 0]];
  const mstEdges: Edge[] = [];
  let totalCost = 0;
  let iVar: number | null = null;
  let jVar: number | null = null;
  let x1Var: number | null = null;
  let y1Var: number | null = null;
  let x2Var: number | null = null;
  let y2Var: number | null = null;
  let distVar: number | null = null;
  let costVar: number | null = null;
  let nodeVar: number | null = null;
  let neiCostVar: number | null = null;
  let neiVar: number | null = null;

  const snapshotTrace = (): Method2Trace => {
    const sortedHeap = [...heap].sort((a, b) => a[0] - b[0]);
    const adjFocusList = iVar === null ? [] : [...adj[iVar]];
    const adjEdgeCount = adj.reduce((sum, row) => sum + row.length, 0) / 2;

    return {
      N,
      i: iVar,
      j: jVar,
      x1: x1Var,
      y1: y1Var,
      x2: x2Var,
      y2: y2Var,
      dist: distVar,
      res: totalCost,
      cost: costVar,
      node: nodeVar,
      neiCost: neiCostVar,
      nei: neiVar,
      visit: [...visit],
      minH: sortedHeap,
      adjSnapshot: adj.map((row) => [...row]),
      adjFocusIndex: iVar,
      adjFocusList,
      adjEdgeCount
    };
  };

  const pushStep = (line: number, explanation: string, activeEdge: Edge | null = null, pickedNode: number | null = null, result: number | null = null) => {
    steps.push({
      method: 'method2',
      line,
      explanation,
      method2Trace: snapshotTrace(),
      method3Trace: null,
      totalCost,
      visited: [...visit],
      heap: [...heap].sort((a, b) => a[0] - b[0]),
      minDist: Array(N).fill(Number.POSITIVE_INFINITY),
      parent: Array(N).fill(-1),
      mstEdges: [...mstEdges],
      activeEdge,
      pickedNode,
      result
    });
  };

  pushStep(3, 'Initialize N and prepare an empty adjacency list for complete graph construction.');
  for (let i = 0; i < N; i++) {
    iVar = i;
    jVar = null;
    x1Var = points[i].x;
    y1Var = points[i].y;
    x2Var = null;
    y2Var = null;
    distVar = null;
    pushStep(5, `Outer loop at i=${i}; start creating edges from point ${i}.`);
    for (let j = i + 1; j < N; j++) {
      jVar = j;
      x2Var = points[j].x;
      y2Var = points[j].y;
      const dist = manhattan(points[i], points[j]);
      distVar = dist;
      adj[i].push([dist, j]);
      adj[j].push([dist, i]);
      pushStep(9, `Compute Manhattan distance between ${i} and ${j}: ${dist}. Add bidirectional edge.`, { source: i, target: j, cost: dist });
    }
  }

  pushStep(13, 'Initialize result=0, visited set, and min heap with start node [0,0].');

  while (visit.size < N) {
    heap.sort((a, b) => a[0] - b[0]);
    const [cost, i] = heap.shift() as [number, number];
    iVar = i;
    jVar = null;
    x1Var = points[i].x;
    y1Var = points[i].y;
    x2Var = null;
    y2Var = null;
    distVar = null;
    costVar = cost;
    nodeVar = i;
    neiCostVar = null;
    neiVar = null;
    pushStep(17, `Pop heap top: cost=${cost}, node=${i}.`, null, i);

    if (visit.has(i)) {
      pushStep(19, `Node ${i} already visited. Skip stale heap entry.`);
      continue;
    }

    totalCost += cost;
    visit.add(i);
    pushStep(21, `Accept node ${i} into MST. Add cost ${cost}; total is now ${totalCost}.`, null, i);

    for (const [neiCost, nei] of adj[i]) {
      neiCostVar = neiCost;
      neiVar = nei;
      if (!visit.has(nei)) {
        heap.push([neiCost, nei]);
        pushStep(24, `Push candidate edge ${i} -> ${nei} (cost ${neiCost}) to heap.`, { source: i, target: nei, cost: neiCost }, i);
      }
    }
  }

  pushStep(25, `All points connected. Return total cost ${totalCost}.`, null, null, totalCost);
  return steps;
}

function generateMethod3Steps(points: Point[]): Step[] {
  const N = points.length;
  const steps: Step[] = [];
  const inMST = Array(N).fill(false);
  const minDist = Array(N).fill(Number.POSITIVE_INFINITY);
  const parent = Array(N).fill(-1);
  const mstEdges: Edge[] = [];
  let totalCost = 0;
  let roundVar: number | null = null;
  let iVar: number | null = null;
  let uVar: number | null = null;
  let vVar: number | null = null;
  let distVar: number | null = null;

  const snapshotTrace = (): Method3Trace => ({
    N,
    round: roundVar === null ? null : roundVar + 1,
    i: iVar,
    u: uVar,
    v: vVar,
    dist: distVar,
    res: totalCost,
    inMST: inMST.map((flag, idx) => (flag ? idx : -1)).filter((v) => v !== -1),
    minDist: [...minDist],
    parent: [...parent]
  });

  minDist[0] = 0;

  const pushStep = (line: number, explanation: string, activeEdge: Edge | null = null, pickedNode: number | null = null, result: number | null = null) => {
    steps.push({
      method: 'method3',
      line,
      explanation,
      method2Trace: null,
      method3Trace: snapshotTrace(),
      totalCost,
      visited: inMST
        .map((v, idx) => (v ? idx : -1))
        .filter((v) => v !== -1),
      heap: [],
      minDist: [...minDist],
      parent: [...parent],
      mstEdges: [...mstEdges],
      activeEdge,
      pickedNode,
      result
    });
  };

  pushStep(3, 'Initialize inMST, minDist, and parent arrays. Set minDist[0]=0 as Prim start.');

  for (let round = 0; round < N; round++) {
    roundVar = round;
    let u = -1;
    pushStep(10, `Round ${round + 1}: scan minDist to choose next unvisited node with smallest key.`);
    for (let i = 0; i < N; i++) {
      iVar = i;
      if (!inMST[i] && (u === -1 || minDist[i] < minDist[u])) {
        u = i;
        uVar = u;
        pushStep(12, `Current best candidate becomes node ${u} with key ${minDist[u]}.`, null, u);
      }
    }

    inMST[u] = true;
    totalCost += minDist[u];
    pushStep(15, `Pick node ${u}. Add minDist[${u}]=${minDist[u]} to total. total=${totalCost}.`, null, u);

    if (parent[u] !== -1) {
      mstEdges.push({ source: parent[u], target: u, cost: minDist[u] });
      pushStep(16, `Fix MST edge (${parent[u]} -> ${u}) cost=${minDist[u]}.`, { source: parent[u], target: u, cost: minDist[u] }, u);
    }

    for (let v = 0; v < N; v++) {
      if (!inMST[v]) {
        vVar = v;
        const dist = manhattan(points[u], points[v]);
        distVar = dist;
        pushStep(19, `Check edge ${u} -> ${v}. Manhattan distance=${dist}.`, { source: u, target: v, cost: dist }, u);
        if (dist < minDist[v]) {
          minDist[v] = dist;
          parent[v] = u;
          pushStep(22, `Update minDist[${v}] to ${dist} and parent[${v}] to ${u}.`, { source: u, target: v, cost: dist }, u);
        }
      }
    }
  }

  pushStep(24, `All nodes joined by optimal Prim. Return total cost ${totalCost}.`, null, null, totalCost);
  return steps;
}

const GraphView = ({ points, step }: { points: Point[]; step: Step }) => {
  const width = 320;
  const height = 240;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const mapX = (x: number) => 35 + ((x - minX) / Math.max(1, maxX - minX)) * (width - 70);
  const mapY = (y: number) => 35 + ((y - minY) / Math.max(1, maxY - minY)) * (height - 70);

  const isVisited = new Set(step.visited);

  return (
    <div className="flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="text-xs text-slate-500 mb-2">MST Edges: {step.mstEdges.length} | Total Cost: {step.totalCost}</div>
      <div className="relative w-full h-full min-h-[260px] bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner">
        <div className="absolute left-3 top-2 right-3 z-10 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[11px] text-slate-700 font-mono overflow-x-auto no-scrollbar whitespace-nowrap">
          Input: {formatPointsInput(points)}
        </div>
        <svg className="w-full h-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
          {step.mstEdges.map((e, idx) => {
            const a = points[e.source];
            const b = points[e.target];
            return (
              <g key={`mst-${idx}`}>
                <motion.line
                  x1={mapX(a.x)}
                  y1={mapY(a.y)}
                  x2={mapX(b.x)}
                  y2={mapY(b.y)}
                  stroke="#10b981"
                  strokeWidth={3}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                />
                <text
                  x={(mapX(a.x) + mapX(b.x)) / 2}
                  y={(mapY(a.y) + mapY(b.y)) / 2 - 4}
                  textAnchor="middle"
                  className="text-[10px] fill-emerald-700 font-mono"
                >
                  {e.cost}
                </text>
              </g>
            );
          })}

          {step.activeEdge && (() => {
            const a = points[step.activeEdge.source];
            const b = points[step.activeEdge.target];
            return (
              <g>
                <line
                  x1={mapX(a.x)}
                  y1={mapY(a.y)}
                  x2={mapX(b.x)}
                  y2={mapY(b.y)}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  opacity={0.9}
                />
              </g>
            );
          })()}

          {points.map((p, idx) => {
            const picked = step.pickedNode === idx;
            const visited = isVisited.has(idx);
            let fill = '#ffffff';
            let stroke = '#94a3b8';
            let text = '#334155';

            if (visited) {
              fill = '#d1fae5';
              stroke = '#10b981';
              text = '#047857';
            }
            if (picked) {
              fill = '#fef3c7';
              stroke = '#f59e0b';
              text = '#92400e';
            }

            return (
              <g key={idx}>
                <text
                  x={mapX(p.x)}
                  y={mapY(p.y) - 20}
                  textAnchor="middle"
                  className="text-[10px] font-mono"
                  fill="#94a3b8"
                >
                  [{p.x},{p.y}]
                </text>
                <circle cx={mapX(p.x)} cy={mapY(p.y)} r={13} fill={fill} stroke={stroke} strokeWidth={2.2} />
                <text x={mapX(p.x)} y={mapY(p.y) + 1} textAnchor="middle" dominantBaseline="middle" className="text-[11px] font-bold" fill={text}>
                  {idx}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

const VariablesView = ({
  step,
  method,
  prevStep,
  stepIndex,
  totalSteps
}: {
  step: Step;
  method: MethodId;
  prevStep: Step | null;
  stepIndex: number;
  totalSteps: number;
}) => {
  const pretty = (v: number | null) => (v === null ? '-' : String(v));
  const method2Trace = step.method2Trace;
  const method3Trace = step.method3Trace;
  const prevMethod2 = prevStep?.method2Trace ?? null;
  const prevMethod3 = prevStep?.method3Trace ?? null;

  const compactHeap = method2Trace ? method2Trace.minH.slice(0, 8) : [];

  const formatArr = (arr: number[]) => `[${arr.join(', ')}]`;

  let dryRunGoal = '';
  let dryRunStatement = '';
  let dryRunWhy = '';
  let dryRunChanges: string[] = [];

  if (method === 'method2' && method2Trace) {
    const prevRes = prevMethod2?.res ?? method2Trace.res;
    const prevVisit = prevMethod2?.visit ?? method2Trace.visit;
    const prevEdges = prevMethod2?.adjEdgeCount ?? method2Trace.adjEdgeCount;
    const prevHeapSize = prevMethod2?.minH.length ?? method2Trace.minH.length;

    if (step.line <= 9) {
      dryRunGoal = `Build graph: i=${pretty(method2Trace.i)}, j=${pretty(method2Trace.j)}`;
      dryRunStatement = 'Compute Manhattan distance and append to adj[i], adj[j]';
      dryRunWhy = 'Create candidate edges for Prim.';
      dryRunChanges = [
        `i=${pretty(method2Trace.i)}, j=${pretty(method2Trace.j)}, dist=${pretty(method2Trace.dist)}`,
        `adj edgesBuilt: ${prevEdges} -> ${method2Trace.adjEdgeCount}`
      ];
    } else if (step.line === 13) {
      dryRunGoal = 'Initialize Prim state.';
      dryRunStatement = 'res = 0, visit = set(), minH = [[0, 0]]';
      dryRunWhy = 'Start from node 0 with zero connection cost.';
      dryRunChanges = [
        `res=${method2Trace.res}`,
        `visit=${formatArr(method2Trace.visit)}`,
        `minH=${JSON.stringify(method2Trace.minH.slice(0, 3))}`
      ];
    } else if (step.line === 17) {
      dryRunGoal = 'Pop minimum edge from heap';
      dryRunStatement = 'cost, i = heapq.heappop(minH)';
      dryRunWhy = 'Greedy step of Prim.';
      dryRunChanges = [
        `popped: [${pretty(method2Trace.cost)}, ${pretty(method2Trace.node)}]`,
        `heap size: ${prevHeapSize} -> ${method2Trace.minH.length}`
      ];
    } else if (step.line === 19) {
      dryRunGoal = 'Skip stale heap entries.';
      dryRunStatement = 'if i in visit: continue';
      dryRunWhy = 'A node may appear multiple times in minH; only first accepted one is valid.';
      dryRunChanges = [
        `visit unchanged: ${formatArr(method2Trace.visit)}`
      ];
    } else if (step.line === 21) {
      dryRunGoal = 'Accept node into MST';
      dryRunStatement = 'res += cost; visit.add(i)';
      dryRunWhy = 'This edge is the cheapest valid expansion.';
      dryRunChanges = [
        `res: ${prevRes} -> ${method2Trace.res}`,
        `visit: ${formatArr(prevVisit)} -> ${formatArr(method2Trace.visit)}`
      ];
    } else if (step.line === 24) {
      dryRunGoal = 'Push all valid outgoing candidates from current node.';
      dryRunStatement = 'for neiCost, nei in adj[i]: if nei not in visit: heappush(minH, [neiCost, nei])';
      dryRunWhy = 'Expose new crossing edges for next greedy pick.';
      dryRunChanges = [
        `pushed candidate: [${pretty(method2Trace.neiCost)}, ${pretty(method2Trace.nei)}]`,
        `heap size: ${prevHeapSize} -> ${method2Trace.minH.length}`
      ];
    } else {
      dryRunGoal = 'Algorithm finished.';
      dryRunStatement = 'return res';
      dryRunWhy = 'All nodes are connected, so res is MST total weight.';
      dryRunChanges = [`final res = ${method2Trace.res}`];
    }
  }

  if (method === 'method3' && method3Trace) {
    const prevRes = prevMethod3?.res ?? method3Trace.res;
    if (step.line <= 12) {
      dryRunGoal = 'Scan minDist to choose u';
      dryRunStatement = 'scan i and update u when minDist[i] is smaller';
      dryRunWhy = 'Equivalent to extract-min in array form.';
      dryRunChanges = [
        `round=${pretty(method3Trace.round)}, i=${pretty(method3Trace.i)}, u=${pretty(method3Trace.u)}`
      ];
    } else if (step.line <= 16) {
      dryRunGoal = 'Accept u into MST';
      dryRunStatement = 'inMST[u] = True; res += minDist[u]';
      dryRunWhy = 'u has minimum connection cost this round.';
      dryRunChanges = [
        `res: ${prevRes} -> ${method3Trace.res}`,
        `inMST=${formatArr(method3Trace.inMST)}`
      ];
    } else if (step.line <= 22) {
      dryRunGoal = 'Relax v from current u';
      dryRunStatement = 'dist = manhattan(u, v); if dist < minDist[v]: update minDist[v], parent[v]';
      dryRunWhy = 'Keep best known connection to MST.';
      dryRunChanges = [
        `u=${pretty(method3Trace.u)}, v=${pretty(method3Trace.v)}, dist=${pretty(method3Trace.dist)}`,
        `minDist=${formatArr(method3Trace.minDist.map((x) => (Number.isFinite(x) ? x : -1)))}`
      ];
    } else {
      dryRunGoal = 'Algorithm finished.';
      dryRunStatement = 'return res';
      dryRunWhy = 'After N rounds, all nodes are in MST.';
      dryRunChanges = [`final res = ${method3Trace.res}`];
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 h-full overflow-auto shadow-sm">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 mb-3">
        <div className="flex items-center gap-2 text-slate-800 font-semibold mb-2">
          <span className="inline-block w-2 h-2 rounded-full bg-indigo-500" />
          Explanation
        </div>
        <div className="text-sm text-slate-700 leading-6">{dryRunGoal}</div>
        <div className="text-xs text-slate-500 mt-1">{dryRunStatement}</div>
        <div className="text-xs text-slate-500">Step {stepIndex + 1}/{totalSteps}</div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-slate-800 font-semibold mb-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          Variables
        </div>

      {method === 'method2' && method2Trace && (
        <div className="space-y-3 text-xs font-mono">
          <div className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <div className="text-slate-500">N</div><div className="text-slate-800">{method2Trace.N}</div>
            <div className="text-slate-500">res</div><div className="text-slate-800">{method2Trace.res}</div>
            {step.line <= 9 ? (
              <>
                <div className="text-slate-500">i</div><div className="text-slate-800">{pretty(method2Trace.i)}</div>
                <div className="text-slate-500">j</div><div className="text-slate-800">{pretty(method2Trace.j)}</div>
                <div className="text-slate-500">dist</div><div className="text-slate-800">{pretty(method2Trace.dist)}</div>
              </>
            ) : (
              <>
                <div className="text-slate-500">cost</div><div className="text-slate-800">{pretty(method2Trace.cost)}</div>
                <div className="text-slate-500">node(i)</div><div className="text-slate-800">{pretty(method2Trace.node)}</div>
              </>
            )}
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">adj (Adjacency List)</div>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-2 max-h-28 overflow-auto leading-6">
              {method2Trace.adjSnapshot.map((row, idx) => (
                <div key={idx}>{idx}: [{row.map((x) => `[${x[0]},${x[1]}]`).join(', ')}]</div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">visit (Set)</div>
            <div className="text-slate-700">{method2Trace.visit.length ? formatArr(method2Trace.visit) : 'Empty'}</div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">minH (Heap)</div>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-2 max-h-24 overflow-auto">
              {compactHeap.length === 0
                ? '[]'
                : compactHeap.map((h, idx) => <div key={`${h[1]}-${idx}`}>[{h[0]}, {h[1]}]</div>)}
            </div>
          </div>
        </div>
      )}

      {method === 'method3' && method3Trace && (
        <div className="space-y-3 text-xs font-mono">
          <div className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
            <div className="text-slate-500">N</div><div className="text-slate-800">{method3Trace.N}</div>
            <div className="text-slate-500">res</div><div className="text-slate-800">{method3Trace.res}</div>
            <div className="text-slate-500">round</div><div className="text-slate-800">{pretty(method3Trace.round)}</div>
            <div className="text-slate-500">u</div><div className="text-slate-800">{pretty(method3Trace.u)}</div>
            <div className="text-slate-500">v</div><div className="text-slate-800">{pretty(method3Trace.v)}</div>
            <div className="text-slate-500">dist</div><div className="text-slate-800">{pretty(method3Trace.dist)}</div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">inMST</div>
            <div className="text-slate-700">{formatArr(method3Trace.inMST)}</div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">minDist</div>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-2 overflow-auto">[{method3Trace.minDist.map((v) => (Number.isFinite(v) ? v : 'inf')).join(', ')}]</div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <div className="text-slate-500 mb-1">parent</div>
            <div className="rounded-md bg-slate-50 border border-slate-200 p-2 overflow-auto">[{method3Trace.parent.join(', ')}]</div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default function MinCostConnectPoints() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const [method, setMethod] = useState<MethodId>('method2');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const timerRef = useRef<number | null>(null);

  const selectedCase = useMemo(
    () => TEST_CASES.find((tc) => tc.id === selectedCaseId) || TEST_CASES[0],
    [selectedCaseId]
  );

  const steps = useMemo(() => {
    if (method === 'method2') return generateMethod2Steps(selectedCase.points);
    return generateMethod3Steps(selectedCase.points);
  }, [selectedCase, method]);

  const currentStep = steps[Math.min(currentStepIdx, steps.length - 1)] || steps[0];

  useEffect(() => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  }, [selectedCaseId, method]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = window.setInterval(() => {
        setCurrentStepIdx((prev) => {
          if (prev < steps.length - 1) return prev + 1;
          setIsPlaying(false);
          return prev;
        });
      }, 900);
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

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setCurrentStepIdx((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setCurrentStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const snippet = METHOD_SNIPPETS[method];

  return (
    <div className="flex flex-col h-full">
      <div className="mb-3 flex items-center gap-3 min-w-0">
        <div className="w-1/2 min-w-0">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1">
            {(Object.keys(METHOD_SNIPPETS) as MethodId[]).map((id) => {
              const isActive = method === id;
              return (
                <button
                  key={id}
                  onClick={() => setMethod(id)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-colors shrink-0 ${isActive ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {METHOD_SNIPPETS[id].title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-1/2 min-w-0">
          <div className="flex items-center justify-end gap-2 min-w-0 pb-1">
            <label htmlFor="test-case-1584" className="text-sm font-medium text-slate-600 shrink-0">Test Case:</label>
            <select
              id="test-case-1584"
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 outline-none shadow-sm cursor-pointer shrink-0 w-64"
            >
              {TEST_CASES.map((tc) => (
                <option key={tc.id} value={tc.id}>{tc.name}</option>
              ))}
            </select>
            <div className="min-w-0 flex-1 max-w-[520px] rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 font-mono overflow-x-auto no-scrollbar whitespace-nowrap">
              Input: {formatPointsInput(selectedCase.points)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={35} minSize={22}>
            <CodeWithNotes
              codeLines={snippet.codeLines}
              activeLine={currentStep.line}
              noteScope={`lc1584:${method}`}
              renderHighlightedLine={(line) => line
                .replace(/\b(class|def|if|in|return|for|while|not|and|or|pass|continue)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
                .replace(/\b(points|N|adj|i|j|x1|y1|x2|y2|dist|res|visit|minH|cost|parent|neiCost|nei|inMST|minDist|u|v)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
                .replace(/\b(List|int|set|len|range|abs|heapq|float|True|False)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={40} minSize={28}>
            <GraphView points={selectedCase.points} step={currentStep} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView
              step={currentStep}
              method={method}
              prevStep={currentStepIdx > 0 ? steps[currentStepIdx - 1] : null}
              stepIndex={currentStepIdx}
              totalSteps={steps.length}
            />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-4 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[380px] min-h-0">
          <CodeWithNotes
            codeLines={snippet.codeLines}
            activeLine={currentStep.line}
            noteScope={`lc1584:${method}`}
            renderHighlightedLine={(line) => line
              .replace(/\b(class|def|if|in|return|for|while|not|and|or|pass|continue)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
              .replace(/\b(points|N|adj|i|j|x1|y1|x2|y2|dist|res|visit|minH|cost|parent|neiCost|nei|inMST|minDist|u|v)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
              .replace(/\b(List|int|set|len|range|abs|heapq|float|True|False)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
          />
        </div>
        <div className="h-[380px] min-h-0">
          <GraphView points={selectedCase.points} step={currentStep} />
        </div>
        <div className="h-[320px] min-h-0">
          <VariablesView
            step={currentStep}
            method={method}
            prevStep={currentStepIdx > 0 ? steps[currentStepIdx - 1] : null}
            stepIndex={currentStepIdx}
            totalSteps={steps.length}
          />
        </div>
      </div>

      <div className="mt-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={handleReset} className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-full transition-colors" title="Reset">
            <RotateCcw size={20} />
          </button>
          <button onClick={handlePrev} disabled={currentStepIdx === 0} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipBack size={20} />
          </button>
          <button onClick={() => setIsPlaying((v) => !v)} className="p-3.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-full transition-all shadow-md shadow-indigo-200 active:scale-95">
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={handleNext} disabled={currentStepIdx === steps.length - 1} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipForward size={20} />
          </button>
        </div>

        <div className="flex-1 w-full flex items-center gap-4">
          <span className="text-xs font-mono font-medium text-slate-400 w-16 text-right">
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
