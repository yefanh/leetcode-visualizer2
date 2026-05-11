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
  numCourses: number;
  prerequisites: number[][];
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
};

type Step = {
  method: MethodId;
  line: number;
  explanation: string;
  visitSet: number[];
  cycleSet: number[];
  indegree: number[];
  prereqMap: Record<number, number[]>;
  adj: Record<number, number[]>;
  queue: number[];
  callStack: number[];
  output: number[];
  result: number[] | null;
  c: number | null;
  crs: number | null;
  pre: number | null;
  src: number | null;
  dst: number | null;
  node: number | null;
  nei: number | null;
  finish: number;
  returnOk: boolean | null;
  status: 'running' | 'cycle' | 'safe' | 'done';
  activeEdge: GraphEdge | null;
  cycleEdge: GraphEdge | null;
};

const TEST_CASES: TestCase[] = [
  {
    id: 'case1',
    name: 'Case 1: Linear Chain',
    numCourses: 4,
    prerequisites: [[1, 0], [2, 1], [3, 2]],
    graphNodes: [
      { id: 0, x: 50, y: 130 },
      { id: 1, x: 120, y: 130 },
      { id: 2, x: 190, y: 130 },
      { id: 3, x: 260, y: 130 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 3 }
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Branch + Merge DAG',
    numCourses: 5,
    prerequisites: [[1, 0], [2, 0], [3, 1], [3, 2], [4, 2]],
    graphNodes: [
      { id: 0, x: 150, y: 35 },
      { id: 1, x: 90, y: 105 },
      { id: 2, x: 210, y: 105 },
      { id: 3, x: 110, y: 195 },
      { id: 4, x: 230, y: 195 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 0, target: 2 },
      { source: 1, target: 3 },
      { source: 2, target: 3 },
      { source: 2, target: 4 }
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Cycle (No Valid Order)',
    numCourses: 3,
    prerequisites: [[1, 0], [2, 1], [0, 2]],
    graphNodes: [
      { id: 0, x: 150, y: 40 },
      { id: 1, x: 80, y: 180 },
      { id: 2, x: 220, y: 180 }
    ],
    graphEdges: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 0 }
    ]
  }
];

const METHOD_SNIPPETS: Record<MethodId, { title: string; codeLines: string[] }> = {
  method1: {
    title: 'Method 1: DFS + Postorder',
    codeLines: [
      'class Solution:',
      '    def findOrder(self, numCourses: int, prerequisites: List[List[int]]) -> List[int]:',
      '        prereq = {c: [] for c in range(numCourses)}',
      '        for crs, pre in prerequisites:',
      '            prereq[crs].append(pre)',
      '',
      '        output = []',
      '        visit, cycle = set(), set()',
      '',
      '        def dfs(crs):',
      '            if crs in cycle:',
      '                return False',
      '            if crs in visit:',
      '                return True',
      '',
      '            cycle.add(crs)',
      '            for pre in prereq[crs]:',
      '                if dfs(pre) == False:',
      '                    return False',
      '            cycle.remove(crs)',
      '            visit.add(crs)',
      '            output.append(crs)',
      '            return True',
      '',
      '        for c in range(numCourses):',
      '            if dfs(c) == False:',
      '                return []',
      '        return output'
    ]
  },
  method2: {
    title: 'Method 2: Kahn BFS + Reverse',
    codeLines: [
      'class Solution:',
      '    def findOrder(self, numCourses: int, prerequisites: List[List[int]]) -> List[int]:',
      '        indegree = [0] * numCourses',
      '        adj = [[] for i in range(numCourses)]',
      '        for src, dst in prerequisites:',
      '            indegree[dst] += 1',
      '            adj[src].append(dst)',
      '',
      '        q = deque()',
      '        for n in range(numCourses):',
      '            if indegree[n] == 0:',
      '                q.append(n)',
      '',
      '        finish, output = 0, []',
      '        while q:',
      '            node = q.popleft()',
      '            output.append(node)',
      '            finish += 1',
      '            for nei in adj[node]:',
      '                indegree[nei] -= 1',
      '                if indegree[nei] == 0:',
      '                    q.append(nei)',
      '',
      '        if finish != numCourses:',
      '            return []',
      '        return output[::-1]'
    ]
  },
  method3: {
    title: 'Method 3: DFS Triggered By Zero Indegree',
    codeLines: [
      'class Solution:',
      '    def findOrder(self, numCourses: int, prerequisites: List[List[int]]) -> List[int]:',
      '        adj = [[] for i in range(numCourses)]',
      '        indegree = [0] * numCourses',
      '        for nxt, pre in prerequisites:',
      '            indegree[nxt] += 1',
      '            adj[pre].append(nxt)',
      '',
      '        output = []',
      '',
      '        def dfs(node):',
      '            output.append(node)',
      '            indegree[node] -= 1',
      '            for nei in adj[node]:',
      '                indegree[nei] -= 1',
      '                if indegree[nei] == 0:',
      '                    dfs(nei)',
      '',
      '        for i in range(numCourses):',
      '            if indegree[i] == 0:',
      '                dfs(i)',
      '',
      '        return output if len(output) == numCourses else []'
    ]
  }
};

const createAdj = (numCourses: number) => {
  const adj: Record<number, number[]> = {};
  for (let i = 0; i < numCourses; i++) adj[i] = [];
  return adj;
};

const createPrereqMap = (numCourses: number) => {
  const prereqMap: Record<number, number[]> = {};
  for (let i = 0; i < numCourses; i++) prereqMap[i] = [];
  return prereqMap;
};

const baseStep = (
  method: MethodId,
  numCourses: number,
  prereqMap: Record<number, number[]>,
  adj: Record<number, number[]>
): Step => ({
  method,
  line: 0,
  explanation: '',
  visitSet: [],
  cycleSet: [],
  indegree: Array(numCourses).fill(0),
  prereqMap: JSON.parse(JSON.stringify(prereqMap)),
  adj: JSON.parse(JSON.stringify(adj)),
  queue: [],
  callStack: [],
  output: [],
  result: null,
  c: null,
  crs: null,
  pre: null,
  src: null,
  dst: null,
  node: null,
  nei: null,
  finish: 0,
  returnOk: null,
  status: 'running',
  activeEdge: null,
  cycleEdge: null
});

const generateStepsMethod1 = (numCourses: number, prerequisites: number[][]): Step[] => {
  const prereqMap = createPrereqMap(numCourses);
  const adj = createAdj(numCourses);

  for (const [crs, pre] of prerequisites) {
    prereqMap[crs].push(pre);
    adj[pre].push(crs);
  }

  const visit = new Set<number>();
  const cycle = new Set<number>();
  const output: number[] = [];
  const callStack: number[] = [];
  const steps: Step[] = [];

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = baseStep('method1', numCourses, prereqMap, adj);
    s.line = line;
    s.explanation = explanation;
    s.visitSet = Array.from(visit);
    s.cycleSet = Array.from(cycle);
    s.output = [...output];
    s.callStack = [...callStack];
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(3, 'Initialize prereq map for each course.');
  push(4, 'Build prereq map from prerequisites.');

  const dfs = (crs: number, parent: number | null): boolean => {
    callStack.push(crs);
    push(10, `Enter dfs(${crs}).`, {
      crs,
      activeEdge: parent !== null ? { source: crs, target: parent } : null
    });

    push(11, `Check whether ${crs} is already in cycle set.`, { crs });
    if (cycle.has(crs)) {
      push(12, `Course ${crs} is in cycle set, return False.`, {
        crs,
        status: 'cycle',
        returnOk: false,
        cycleEdge: parent !== null ? { source: parent, target: crs } : null
      });
      callStack.pop();
      return false;
    }

    push(13, `Check whether ${crs} was already fully processed.`, { crs });
    if (visit.has(crs)) {
      push(14, `Course ${crs} is already visited, return True.`, {
        crs,
        status: 'safe',
        returnOk: true
      });
      callStack.pop();
      return true;
    }

    cycle.add(crs);
    push(16, `Add ${crs} into cycle set for current DFS path.`, { crs });

    for (const pre of prereqMap[crs]) {
      push(17, `Iterate prerequisite ${pre} of course ${crs}.`, {
        crs,
        pre,
        activeEdge: { source: pre, target: crs }
      });
      push(18, `Call dfs(${pre}).`, {
        crs,
        pre,
        activeEdge: { source: pre, target: crs }
      });

      if (!dfs(pre, crs)) {
        push(19, `dfs(${pre}) is False, propagate failure.`, {
          crs,
          pre,
          status: 'cycle',
          returnOk: false,
          activeEdge: { source: pre, target: crs }
        });
        callStack.pop();
        return false;
      }
    }

    cycle.delete(crs);
    push(20, `Remove ${crs} from cycle set.`, { crs });

    visit.add(crs);
    push(21, `Mark ${crs} as visited.`, {
      crs,
      status: 'safe'
    });

    output.push(crs);
    push(22, `Append ${crs} to output in postorder.`, {
      crs,
      status: 'safe'
    });

    push(23, `dfs(${crs}) returns True.`, {
      crs,
      returnOk: true,
      status: 'safe'
    });
    callStack.pop();
    return true;
  };

  for (let c = 0; c < numCourses; c++) {
    push(25, `Try starting DFS from course ${c}.`, { c });
    push(26, `Call dfs(${c}).`, { c });
    if (!dfs(c, null)) {
      push(27, 'Cycle found, return empty order [].', {
        c,
        result: [],
        status: 'cycle',
        returnOk: false
      });
      return steps;
    }
  }

  push(28, `All courses processed, return output [${output.join(', ')}].`, {
    result: [...output],
    status: 'done',
    returnOk: true
  });

  return steps;
};

const generateStepsMethod2 = (numCourses: number, prerequisites: number[][]): Step[] => {
  const indegree = Array(numCourses).fill(0);
  const adj = createAdj(numCourses);
  const prereqMap = createPrereqMap(numCourses);
  const queue: number[] = [];
  const output: number[] = [];
  const steps: Step[] = [];
  let finish = 0;

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = baseStep('method2', numCourses, prereqMap, adj);
    s.line = line;
    s.explanation = explanation;
    s.indegree = [...indegree];
    s.queue = [...queue];
    s.output = [...output];
    s.finish = finish;
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(3, 'Initialize indegree array.');
  push(4, 'Initialize adjacency list.');

  for (const [src, dst] of prerequisites) {
    push(5, `Process relation [${src}, ${dst}].`, { src, dst });
    indegree[dst] += 1;
    push(6, `Increase indegree[${dst}] to ${indegree[dst]}.`, {
      src,
      dst,
      activeEdge: { source: dst, target: src }
    });
    adj[src].push(dst);
    push(7, `Add ${dst} to adj[${src}].`, {
      src,
      dst,
      activeEdge: { source: dst, target: src }
    });
  }

  push(9, 'Initialize deque q.');

  for (let n = 0; n < numCourses; n++) {
    push(10, `Check indegree of ${n}.`, { c: n });
    if (indegree[n] === 0) {
      push(11, `indegree[${n}] is 0, enqueue it.`, { c: n });
      queue.push(n);
      push(12, `Queue is now [${queue.join(', ')}].`, { c: n });
    }
  }

  push(14, 'Initialize finish and output.', { finish: 0 });

  while (queue.length > 0) {
    push(15, `Queue not empty: [${queue.join(', ')}].`);
    const node = queue.shift() as number;
    push(16, `Pop ${node} from queue.`, { node });

    output.push(node);
    push(17, `Append ${node} to output.`, {
      node,
      status: 'safe'
    });

    finish += 1;
    push(18, `Increase finish to ${finish}.`, { node, finish });

    for (const nei of adj[node]) {
      push(19, `Visit neighbor ${nei} of ${node}.`, {
        node,
        nei,
        activeEdge: { source: nei, target: node }
      });
      indegree[nei] -= 1;
      push(20, `Decrease indegree[${nei}] to ${indegree[nei]}.`, {
        node,
        nei,
        activeEdge: { source: nei, target: node }
      });
      if (indegree[nei] === 0) {
        push(21, `${nei} becomes zero indegree, enqueue it.`, {
          node,
          nei,
          activeEdge: { source: nei, target: node }
        });
        queue.push(nei);
        push(22, `Queue is now [${queue.join(', ')}].`, {
          node,
          nei,
          activeEdge: { source: nei, target: node }
        });
      }
    }
  }

  push(24, `Check finish (${finish}) against numCourses (${numCourses}).`);
  if (finish !== numCourses) {
    push(25, 'Not all courses processed, return [].', {
      result: [],
      status: 'cycle',
      returnOk: false
    });
    return steps;
  }

  const reversed = [...output].reverse();
  push(26, `Return reversed output [${reversed.join(', ')}].`, {
    output: reversed,
    result: reversed,
    status: 'done',
    returnOk: true
  });

  return steps;
};

const generateStepsMethod3 = (numCourses: number, prerequisites: number[][]): Step[] => {
  const indegree = Array(numCourses).fill(0);
  const adj = createAdj(numCourses);
  const prereqMap = createPrereqMap(numCourses);
  const output: number[] = [];
  const callStack: number[] = [];
  const steps: Step[] = [];

  const push = (line: number, explanation: string, overrides: Partial<Step> = {}) => {
    const s = baseStep('method3', numCourses, prereqMap, adj);
    s.line = line;
    s.explanation = explanation;
    s.indegree = [...indegree];
    s.output = [...output];
    s.callStack = [...callStack];
    Object.assign(s, overrides);
    steps.push(s);
  };

  push(3, 'Initialize adjacency list.');
  push(4, 'Initialize indegree array.');

  for (const [nxt, pre] of prerequisites) {
    push(5, `Process relation nxt=${nxt}, pre=${pre}.`, { c: nxt, pre });
    indegree[nxt] += 1;
    push(6, `Increase indegree[${nxt}] to ${indegree[nxt]}.`, {
      c: nxt,
      pre,
      activeEdge: { source: pre, target: nxt }
    });
    adj[pre].push(nxt);
    push(7, `Add ${nxt} into adj[${pre}].`, {
      c: nxt,
      pre,
      activeEdge: { source: pre, target: nxt }
    });
  }

  push(9, 'Initialize output list.');

  const dfs = (node: number, parent: number | null) => {
    callStack.push(node);
    push(11, `Enter dfs(${node}).`, {
      node,
      activeEdge: parent !== null ? { source: parent, target: node } : null
    });

    output.push(node);
    push(12, `Append ${node} to output.`, {
      node,
      status: 'safe'
    });

    indegree[node] -= 1;
    push(13, `Decrease indegree[${node}] to ${indegree[node]}.`, {
      node
    });

    for (const nei of adj[node]) {
      push(14, `Visit neighbor ${nei} from ${node}.`, {
        node,
        nei,
        activeEdge: { source: node, target: nei }
      });
      indegree[nei] -= 1;
      push(15, `Decrease indegree[${nei}] to ${indegree[nei]}.`, {
        node,
        nei,
        activeEdge: { source: node, target: nei }
      });
      if (indegree[nei] === 0) {
        push(16, `${nei} becomes zero indegree, recurse dfs(${nei}).`, {
          node,
          nei,
          activeEdge: { source: node, target: nei }
        });
        dfs(nei, node);
      }
    }

    callStack.pop();
  };

  for (let i = 0; i < numCourses; i++) {
    push(19, `Check course ${i} for zero indegree.`, { c: i });
    if (indegree[i] === 0) {
      push(20, `${i} has zero indegree, call dfs(${i}).`, { c: i });
      dfs(i, null);
    }
  }

  const ok = output.length === numCourses;
  push(23, ok
    ? `All courses included. Return output [${output.join(', ')}].`
    : `Only ${output.length}/${numCourses} courses included. Return [].`, {
    result: ok ? [...output] : [],
    status: ok ? 'done' : 'cycle',
    returnOk: ok
  });

  return steps;
};

const generateSteps = (method: MethodId, numCourses: number, prerequisites: number[][]) => {
  if (method === 'method1') return generateStepsMethod1(numCourses, prerequisites);
  if (method === 'method2') return generateStepsMethod2(numCourses, prerequisites);
  return generateStepsMethod3(numCourses, prerequisites);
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
        noteScope={`lc210:${selectedMethod}`}
        renderHighlightedLine={(line) => line
          .replace(/\b(class|def|if|in|return|for|not|while|else)\b/g, match => `<span class="text-[#ff7b72]">${match}</span>`)
          .replace(/\b(self|numCourses|prerequisites|prereq|output|visit|cycle|crs|pre|indegree|adj|src|dst|q|n|finish|node|nei|nxt|i)\b/g, match => `<span class="text-[#79c0ff]">${match}</span>`)
          .replace(/\b(List|int|bool|set|range|deque|len)\b/g, match => `<span class="text-[#d2a8ff]">${match}</span>`)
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
  step: Step;
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  selectedMethod: MethodId;
}) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
        <svg className="w-full h-full" viewBox="0 0 300 260" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrowhead-210" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#cbd5e1" />
            </marker>
            <marker id="arrowhead-active-210" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#f59e0b" />
            </marker>
            <marker id="arrowhead-cycle-210" markerWidth="10" markerHeight="7" refX="25" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#ef4444" />
            </marker>
          </defs>

          {graphEdges.map((edge, idx) => {
            const sourceNode = graphNodes.find(n => n.id === edge.source);
            const targetNode = graphNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            const isActive = step.activeEdge?.source === edge.source && step.activeEdge?.target === edge.target;
            const isCycle = step.cycleEdge?.source === edge.source && step.cycleEdge?.target === edge.target;

            let stroke = '#cbd5e1';
            let marker = 'arrowhead-210';
            let strokeWidth = 2;

            if (isCycle) {
              stroke = '#ef4444';
              marker = 'arrowhead-cycle-210';
              strokeWidth = 3;
            } else if (isActive) {
              stroke = '#f59e0b';
              marker = 'arrowhead-active-210';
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

          {graphNodes.map(node => {
            const isMethod1 = selectedMethod === 'method1';
            const isMethod2 = selectedMethod === 'method2';

            const isCurrent = isMethod1
              ? step.crs === node.id
              : step.node === node.id;

            const isInQueue = step.queue.includes(node.id);
            const isVisited = step.visitSet.includes(node.id);
            const isInCyclePath = step.cycleSet.includes(node.id);
            const isInOutput = step.output.includes(node.id);

            const cycleByIndegree = step.status === 'cycle' && !isInOutput && (step.indegree[node.id] || 0) > 0;

            let fill = '#f8fafc';
            let stroke = '#cbd5e1';
            let textColor = '#64748b';

            if (isInCyclePath || cycleByIndegree) {
              fill = '#fee2e2';
              stroke = '#ef4444';
              textColor = '#b91c1c';
            } else if (isVisited || isInOutput) {
              fill = '#d1fae5';
              stroke = '#10b981';
              textColor = '#047857';
            } else if ((isMethod1 && isInCyclePath) || (isMethod2 && isInQueue) || (!isMethod1 && !isMethod2 && step.callStack.includes(node.id))) {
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
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fef3c7] border-2 border-[#f59e0b]"></div> Active Frontier</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#d1fae5] border-2 border-[#10b981]"></div> Added To Output</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#fee2e2] border-2 border-[#ef4444]"></div> Cycle / Blocked</div>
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

const VariablesView = ({ step, numCourses, selectedMethod }: { step: Step; numCourses: number; selectedMethod: MethodId }) => {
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
          <VarRow label="current line" value={step.line} highlight={true} />
          <VarRow label="returnOk" value={step.returnOk !== null ? (step.returnOk ? 'True' : 'False') : 'None'} highlight={step.returnOk !== null} />

          {selectedMethod === 'method1' && (
            <>
              <VarRow label="c" value={step.c ?? 'None'} highlight={step.line === 25 || step.line === 26} />
              <VarRow label="crs" value={step.crs ?? 'None'} highlight={step.line === 10 || step.line === 11} />
              <VarRow label="pre" value={step.pre ?? 'None'} highlight={step.line === 17 || step.line === 18} />

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">visit set</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.visitSet.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.visitSet.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-md text-xs font-bold border border-emerald-200">{v}</span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">cycle set</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.cycleSet.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.cycleSet.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">{v}</span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">output</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.output.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.output.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-xs font-bold border border-indigo-200">{v}</span>
                  ))}
                </div>
              </div>

              <div className="py-3">
                <span className="font-mono text-xs text-slate-500 block mb-2">Call Stack</span>
                <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
                  {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic px-1">Empty</span> : step.callStack.map((v, idx) => (
                    <div key={idx} className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200 shadow-sm flex items-center gap-2">
                      <span className="text-slate-400">#{idx}</span>
                      <span className="text-indigo-600 font-semibold">dfs({v})</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {selectedMethod === 'method2' && (
            <>
              <VarRow label="node" value={step.node ?? 'None'} highlight={step.line === 16} />
              <VarRow label="nei" value={step.nei ?? 'None'} highlight={step.line === 19 || step.line === 20} />
              <VarRow label="finish" value={step.finish} highlight={step.line === 18 || step.line === 24} />

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">queue</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.queue.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.queue.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-md text-xs font-bold border border-amber-200">{v}</span>
                  ))}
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

              <div className="py-3">
                <span className="font-mono text-xs text-slate-500 block mb-2">output</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.output.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.output.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-xs font-bold border border-indigo-200">{v}</span>
                  ))}
                </div>
              </div>
            </>
          )}

          {selectedMethod === 'method3' && (
            <>
              <VarRow label="node" value={step.node ?? 'None'} highlight={step.line === 11 || step.line === 12} />
              <VarRow label="nei" value={step.nei ?? 'None'} highlight={step.line === 14 || step.line === 15} />
              <VarRow label="i" value={step.c ?? 'None'} highlight={step.line === 19 || step.line === 20} />

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">indegree</span>
                <div className="flex flex-wrap gap-1.5 text-xs font-mono">
                  {step.indegree.map((v, idx) => (
                    <span key={idx} className={`px-2 py-0.5 rounded border ${v <= 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                      {idx}:{v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="py-3 border-b border-slate-100">
                <span className="font-mono text-xs text-slate-500 block mb-2">output</span>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {step.output.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : step.output.map(v => (
                    <span key={v} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-xs font-bold border border-indigo-200">{v}</span>
                  ))}
                </div>
              </div>

              <div className="py-3">
                <span className="font-mono text-xs text-slate-500 block mb-2">Call Stack</span>
                <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
                  {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic px-1">Empty</span> : step.callStack.map((v, idx) => (
                    <div key={idx} className="text-xs font-mono bg-white px-2 py-1 rounded border border-slate-200 shadow-sm flex items-center gap-2">
                      <span className="text-slate-400">#{idx}</span>
                      <span className="text-indigo-600 font-semibold">dfs({v})</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="py-3 border-t border-slate-100 mt-2">
            <span className="font-mono text-xs text-slate-500 block mb-2">final result</span>
            <div className="text-xs font-mono text-slate-800 bg-slate-50 p-2 rounded border border-slate-200">
              {step.result === null ? 'Pending...' : `[${step.result.join(', ')}]`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function CourseScheduleII() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const [selectedMethod, setSelectedMethod] = useState<MethodId>('method1');

  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];

  const steps = useRef(generateSteps(selectedMethod, selectedCase.numCourses, selectedCase.prerequisites)).current;
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const newSteps = generateSteps(selectedMethod, selectedCase.numCourses, selectedCase.prerequisites);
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
          <label htmlFor="test-case-210" className="text-sm font-medium text-slate-600">Test Case:</label>
          <select
            id="test-case-210"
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
            numCourses={selectedCase.numCourses}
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
