import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { Group as PanelGroup, Panel, Separator as PanelResizeHandle } from 'react-resizable-panels';
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

type TestCase = {
  id: string;
  name: string;
  numArrows: number;
  aliceArrows: number[];
  expected: number[];
};

type BranchType = 'skip' | 'take' | null;

type Step = {
  line: number;
  explanation: string;
  k: number | null;
  depth: number;
  arrowsLeft: number;
  score: number;
  bestScore: number;
  bob: number[];
  bestBob: number[];
  callStack: string[];
  branch: BranchType;
  activeZone: number | null;
  cost: number | null;
};

const TEST_CASES: TestCase[] = [
  {
    id: 'ex1',
    name: 'Example 1 (LeetCode)',
    numArrows: 9,
    aliceArrows: [1, 1, 0, 1, 0, 0, 2, 1, 0, 1, 2, 0],
    expected: [0, 0, 0, 0, 1, 1, 0, 0, 1, 2, 3, 1]
  },
  {
    id: 'ex2',
    name: 'Example 2 (LeetCode)',
    numArrows: 3,
    aliceArrows: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2],
    expected: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0]
  },
  {
    id: 'extreme',
    name: 'Extreme: Only 1 Arrow',
    numArrows: 1,
    aliceArrows: [0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0],
    expected: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]
  }
];

const CODE_LINES = [
  'class Solution:',
  '    def maximumBobPoints(self, numArrows, aliceArrows):',
  '        best_score = 0',
  '        best_bob = [0] * 12',
  '        bob = [0] * 12',
  '',
  '        def dfs(k, arrows_left, score):',
  '            nonlocal best_score, best_bob',
  '            if k == 12:',
  '                if score > best_score:',
  '                    best_score = score',
  '                    best_bob = bob[:]',
  '                    best_bob[0] += arrows_left',
  '                return',
  '',
  '            dfs(k + 1, arrows_left, score)',
  '            cost = aliceArrows[k] + 1',
  '            if arrows_left >= cost:',
  '                bob[k] = cost',
  '                dfs(k + 1, arrows_left - cost, score + k)',
  '                bob[k] = 0',
  '',
  '        dfs(0, numArrows, 0)',
  '        return best_bob'
];

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

function calcScore(bob: number[], alice: number[]): number {
  let total = 0;
  for (let i = 0; i < 12; i++) {
    if (bob[i] > alice[i]) total += i;
  }
  return total;
}

function generateSteps(testCase: TestCase): Step[] {
  const steps: Step[] = [];
  const bob = new Array(12).fill(0);
  let bestScore = 0;
  let bestBob = new Array(12).fill(0);
  const callStack: string[] = [];

  const push = (
    line: number,
    explanation: string,
    k: number | null,
    depth: number,
    arrowsLeft: number,
    score: number,
    branch: BranchType = null,
    activeZone: number | null = null,
    cost: number | null = null
  ) => {
    steps.push({
      line,
      explanation,
      k,
      depth,
      arrowsLeft,
      score,
      bestScore,
      bob: [...bob],
      bestBob: [...bestBob],
      callStack: [...callStack],
      branch,
      activeZone,
      cost
    });
  };

  push(3, 'Initialize best_score = 0.', null, 0, testCase.numArrows, 0);
  push(4, 'Initialize best_bob = [0] * 12.', null, 0, testCase.numArrows, 0);
  push(5, 'Initialize bob (current path assignment).', null, 0, testCase.numArrows, 0);
  push(23, 'Start dfs(0, numArrows, 0).', 0, 0, testCase.numArrows, 0);

  const dfs = (k: number, arrowsLeft: number, score: number, depth: number) => {
    callStack.push(`dfs(${k}, ${arrowsLeft}, ${score})`);
    push(7, `Enter dfs(k=${k}, arrows_left=${arrowsLeft}, score=${score}).`, k, depth, arrowsLeft, score, null, k);

    if (k === 12) {
      push(9, 'Reached leaf (k == 12). Compare score with best_score.', k, depth, arrowsLeft, score);
      if (score > bestScore) {
        push(10, `score=${score} is better than best_score=${bestScore}. Update best result.`, k, depth, arrowsLeft, score);
        bestScore = score;
        bestBob = [...bob];
        bestBob[0] += arrowsLeft;
        push(13, 'Copy bob to best_bob, and put remaining arrows into index 0.', k, depth, arrowsLeft, score);
      } else {
        push(10, `score=${score} is not better than best_score=${bestScore}. Keep old best.`, k, depth, arrowsLeft, score);
      }
      push(14, 'Return from this leaf.', k, depth, arrowsLeft, score);
      callStack.pop();
      return;
    }

    push(16, `Branch 1: skip zone ${k} (do not spend arrows).`, k, depth, arrowsLeft, score, 'skip', k);
    dfs(k + 1, arrowsLeft, score, depth + 1);

    const cost = testCase.aliceArrows[k] + 1;
    push(17, `Compute cost = aliceArrows[${k}] + 1 = ${cost}.`, k, depth, arrowsLeft, score, null, k, cost);

    if (arrowsLeft >= cost) {
      bob[k] = cost;
      push(19, `Branch 2: take zone ${k}. Set bob[${k}] = ${cost}.`, k, depth, arrowsLeft, score, 'take', k, cost);
      dfs(k + 1, arrowsLeft - cost, score + k, depth + 1);
      bob[k] = 0;
      push(21, `Backtrack: reset bob[${k}] = 0 after exploring take-branch.`, k, depth, arrowsLeft, score, 'take', k, cost);
    } else {
      push(18, `Cannot take zone ${k}: arrows_left=${arrowsLeft} < cost=${cost}.`, k, depth, arrowsLeft, score, null, k, cost);
    }

    push(21, `Finish dfs at k=${k}; return to previous depth.`, k, depth, arrowsLeft, score, null, k, cost);
    callStack.pop();
  };

  dfs(0, testCase.numArrows, 0, 0);
  push(24, `Return best_bob = [${bestBob.join(', ')}].`, null, 0, 0, bestScore);

  return steps;
}

function formatDryRunLine(step: Step, idx: number): string {
  const depthGuides = `${'|   '.repeat(step.depth)}`;
  const zoneText = step.k === null ? '-' : String(step.k);
  const branchText = step.branch ? ` branch=${step.branch}` : '';
  const costText = step.cost === null ? '' : ` cost=${step.cost}`;
  return `${String(idx + 1).padStart(4, '0')} ${depthGuides}[L${step.line}] dfs(k=${zoneText}, left=${step.arrowsLeft}, score=${step.score})${branchText}${costText} -> ${step.explanation}`;
}

type TreeNode = {
  id: string;
  level: number;
  index: number;
  x: number;
  y: number;
  label: string;
};

type TreeEdge = {
  from: string;
  to: string;
  label: string;
};

function buildTreeData(levels: number) {
  const safeLevels = Math.max(1, Math.min(6, levels));
  const leafCount = 2 ** safeLevels;
  const width = Math.max(980, leafCount * 120);
  const rowGap = 120;
  const height = (safeLevels + 1) * rowGap + 20;

  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];

  for (let lvl = 0; lvl <= safeLevels; lvl++) {
    const count = 2 ** lvl;
    for (let idx = 0; idx < count; idx++) {
      const id = `${lvl}-${idx}`;
      const x = ((idx + 0.5) / count) * width;
      const y = 46 + lvl * rowGap;
      const label = lvl < safeLevels ? `dfs(${lvl})` : `leaf ${idx + 1}`;
      nodes.push({ id, level: lvl, index: idx, x, y, label });

      if (lvl < safeLevels) {
        edges.push({ from: id, to: `${lvl + 1}-${idx * 2}`, label: `skip ${lvl}` });
        edges.push({ from: id, to: `${lvl + 1}-${idx * 2 + 1}`, label: `take ${lvl}` });
      }
    }
  }

  return { nodes, edges, width, height, levels: safeLevels };
}

const BoardView = ({ step, alice }: { step: Step; alice: number[] }) => {
  const currentScore = calcScore(step.bob, alice);
  const bestScoreFromBoard = calcScore(step.bestBob, alice);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-full p-4 overflow-hidden flex flex-col">
      <div className="grid grid-cols-3 gap-2 text-xs mb-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
          <div className="text-slate-500">Current score</div>
          <div className="text-lg font-semibold text-slate-800">{currentScore}</div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2">
          <div className="text-emerald-700">Best score</div>
          <div className="text-lg font-semibold text-emerald-800">{Math.max(step.bestScore, bestScoreFromBoard)}</div>
        </div>
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-2">
          <div className="text-indigo-700">Arrows left</div>
          <div className="text-lg font-semibold text-indigo-800">{step.arrowsLeft}</div>
        </div>
      </div>

      <div className="text-xs text-slate-500 mb-2">Zones 0..11 (active zone highlighted)</div>
      <div className="overflow-auto no-scrollbar rounded-lg border border-slate-200 bg-slate-50 p-2 flex-1">
        <div className="min-w-[880px] grid grid-cols-12 gap-2">
          {Array.from({ length: 12 }, (_, idx) => {
            const isActive = step.activeZone === idx;
            const currentWins = step.bob[idx] > alice[idx];
            const bestWins = step.bestBob[idx] > alice[idx];

            return (
              <div
                key={idx}
                className={`rounded-lg border p-2 text-[11px] leading-4 ${
                  isActive
                    ? 'border-amber-300 bg-amber-50'
                    : currentWins
                      ? 'border-indigo-200 bg-indigo-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="font-semibold text-slate-700 mb-1">{idx} pts</div>
                <div className="text-slate-500">Alice: {alice[idx]}</div>
                <div className={`${currentWins ? 'text-indigo-700 font-semibold' : 'text-slate-600'}`}>Bob(now): {step.bob[idx]}</div>
                <div className={`${bestWins ? 'text-emerald-700 font-semibold' : 'text-slate-500'}`}>Bob(best): {step.bestBob[idx]}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 text-xs text-slate-500">
        重点: Bob 只最大化自己的分数，不要求全局总分超过 Alice。
      </div>
    </div>
  );
};

const VariablesView = ({ step, expected, alice }: { step: Step; expected: number[]; alice: number[] }) => {
  const currentScore = calcScore(step.bob, alice);
  const bestScoreFromBoard = calcScore(step.bestBob, alice);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm h-full p-4 overflow-auto">
      <div className="rounded-xl border border-slate-200 bg-white p-3 mb-3">
        <div className="text-sm font-semibold text-slate-800 mb-2">Traversal Explanation</div>
        <div className="text-sm text-slate-700 leading-6">{step.explanation}</div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-mono space-y-2">
        <div className="grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <div className="text-slate-500">line</div><div className="text-slate-800">{step.line}</div>
          <div className="text-slate-500">depth</div><div className="text-slate-800">{step.depth}</div>
          <div className="text-slate-500">k (zone)</div><div className="text-slate-800">{step.k ?? '-'}</div>
          <div className="text-slate-500">branch</div><div className="text-slate-800">{step.branch ?? '-'}</div>
          <div className="text-slate-500">cost</div><div className="text-slate-800">{step.cost ?? '-'}</div>
          <div className="text-slate-500">arrows_left</div><div className="text-slate-800">{step.arrowsLeft}</div>
          <div className="text-slate-500">score</div><div className="text-slate-800">{step.score}</div>
          <div className="text-slate-500">best_score</div><div className="text-slate-800">{Math.max(step.bestScore, bestScoreFromBoard)}</div>
        </div>

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">bob (current path)</div>
          <div className="rounded-md bg-white border border-slate-200 p-2 break-all">[{step.bob.join(', ')}]</div>
          <div className="text-slate-500 mt-2 mb-1">best_bob (best so far)</div>
          <div className="rounded-md bg-emerald-50 border border-emerald-200 p-2 break-all text-emerald-800">[{step.bestBob.join(', ')}]</div>
        </div>

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">callStack</div>
          <div className="rounded-md bg-white border border-slate-200 p-2 break-all">[{step.callStack.join(' -> ')}]</div>
        </div>

        <div className="border-t border-slate-200 pt-2">
          <div className="text-slate-500 mb-1">expected output</div>
          <div className="rounded-md bg-emerald-50 border border-emerald-200 p-2 text-emerald-800 break-all">[{expected.join(', ')}]</div>
          <div className="text-slate-500 mt-1">current bob score: {currentScore}</div>
        </div>
      </div>
    </div>
  );
};

const DryRunPrintView = ({ steps, currentStepIdx }: { steps: Step[]; currentStepIdx: number }) => {
  const dryRunLines = useMemo(() => steps.map((step, idx) => formatDryRunLine(step, idx)), [steps]);

  return (
    <section className="mt-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
      <div className="text-sm font-semibold text-slate-800">Full Print Dry Run (with depth guides)</div>
      <div className="text-xs text-slate-500 mt-1 mb-3">每一层用竖线表示递归深度，方便你追踪回溯进出。</div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 max-h-96 overflow-auto">
        <div className="text-[12px] leading-6 font-mono text-slate-700 whitespace-pre min-w-max">
          {dryRunLines.map((line, idx) => (
            <div key={idx} className={idx === currentStepIdx ? 'bg-amber-100/60 rounded px-1' : ''}>
              {line}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const RecursionTreeView = ({ levels }: { levels: number }) => {
  const tree = useMemo(() => buildTreeData(levels), [levels]);
  const nodeById = useMemo(() => {
    const map = new Map<string, TreeNode>();
    for (const node of tree.nodes) map.set(node.id, node);
    return map;
  }, [tree.nodes]);

  const displayedLeaves = 2 ** tree.levels;
  const theoreticalLeaves = 2 ** 12;
  const displayedTotalNodes = 2 ** (tree.levels + 1) - 1;
  const theoreticalTotalNodes = 2 ** 13 - 1;

  return (
    <section className="mt-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
      <div className="text-sm font-semibold text-slate-800">Recursion Tree (Complexity Intuition)</div>
      <div className="text-xs text-slate-500 mt-1 mb-3">
        这是一棵二叉分支树：每一层都在做 skip / take 两个决策。层数增加时，叶子按 2^k 增长。
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 overflow-auto">
        <svg width={tree.width} height={tree.height} className="min-w-full">
          {tree.edges.map((edge, idx) => {
            const from = nodeById.get(edge.from);
            const to = nodeById.get(edge.to);
            if (!from || !to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2;
            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line x1={from.x} y1={from.y + 16} x2={to.x} y2={to.y - 16} stroke="#94a3b8" strokeWidth={1.4} />
                <text x={mx} y={my - 6} textAnchor="middle" className="text-[10px] fill-slate-500">
                  {edge.label}
                </text>
              </g>
            );
          })}

          {tree.nodes.map((node) => {
            const isLeaf = node.level === tree.levels;
            return (
              <g key={node.id}>
                <rect
                  x={node.x - 36}
                  y={node.y - 16}
                  width={72}
                  height={32}
                  rx={8}
                  fill={isLeaf ? '#4338ca' : '#065f46'}
                  stroke={isLeaf ? '#6366f1' : '#10b981'}
                  strokeWidth={1.5}
                />
                <text x={node.x} y={node.y + 1} textAnchor="middle" className="text-xs fill-white font-semibold">
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-indigo-800">
          <div>Displayed levels: {tree.levels}</div>
          <div>Displayed leaves: 2^{tree.levels} = {displayedLeaves}</div>
          <div>Displayed total nodes: 2^({tree.levels} + 1) - 1 = {displayedTotalNodes}</div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
          <div>Actual problem levels: 12</div>
          <div>Theoretical leaves upper bound: 2^12 = {theoreticalLeaves}</div>
          <div>Theoretical total nodes upper bound: 2^13 - 1 = {theoreticalTotalNodes}</div>
        </div>
      </div>
    </section>
  );
};

export default function MaximumBobPoints() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [treeLevels, setTreeLevels] = useState(4);
  const timerRef = useRef<number | null>(null);

  const selectedCase = useMemo(
    () => TEST_CASES.find((tc) => tc.id === selectedCaseId) || TEST_CASES[0],
    [selectedCaseId]
  );

  const steps = useMemo(() => generateSteps(selectedCase), [selectedCase]);
  const currentStep = steps[Math.min(currentStepIdx, steps.length - 1)] || steps[0];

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
      }, 280);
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
    <div className="flex flex-col h-full overflow-y-auto pr-1">
      <header className="mb-2 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium text-slate-600 shrink-0">Method:</span>
          <button className="px-3 py-1.5 rounded-lg text-sm border bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold">
            DFS + Backtracking
          </button>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <label htmlFor="test-case-2212" className="text-sm font-medium text-slate-600 shrink-0">Test Case:</label>
          <select
            id="test-case-2212"
            value={selectedCaseId}
            onChange={(e) => setSelectedCaseId(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 outline-none shadow-sm cursor-pointer shrink-0"
          >
            {TEST_CASES.map((tc) => (
              <option key={tc.id} value={tc.id}>{tc.name}</option>
            ))}
          </select>
          <CaseInputsCard
            className="min-w-0 max-w-[860px]"
            data={{ numArrows: selectedCase.numArrows, aliceArrows: selectedCase.aliceArrows }}
          />
        </div>
      </header>

      <div className="hidden lg:block shrink-0 h-[56vh] min-h-[520px]">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={34} minSize={22}>
            <CodeWithNotes
              codeLines={CODE_LINES}
              activeLine={currentStep.line}
              noteScope="lc2212:dfs-backtracking"
              renderHighlightedLine={(line) => line
                .replace(/\b(class|def|if|return|nonlocal)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
                .replace(/\b(best_score|best_bob|bob|dfs|k|arrows_left|score|cost|aliceArrows|numArrows)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
                .replace(/\b(len|range)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
            />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={41} minSize={30}>
            <BoardView step={currentStep} alice={selectedCase.aliceArrows} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView step={currentStep} expected={selectedCase.expected} alice={selectedCase.aliceArrows} />
          </Panel>
        </PanelGroup>
      </div>

      <div className="grid grid-cols-1 gap-4 min-h-0 lg:hidden overflow-y-auto shrink-0">
        <div className="h-[380px] min-h-0">
          <CodeWithNotes
            codeLines={CODE_LINES}
            activeLine={currentStep.line}
            noteScope="lc2212:dfs-backtracking"
            renderHighlightedLine={(line) => line
              .replace(/\b(class|def|if|return|nonlocal)\b/g, (m) => `<span class=\"text-[#ff7b72]\">${m}</span>`)
              .replace(/\b(best_score|best_bob|bob|dfs|k|arrows_left|score|cost|aliceArrows|numArrows)\b/g, (m) => `<span class=\"text-[#79c0ff]\">${m}</span>`)
              .replace(/\b(len|range)\b/g, (m) => `<span class=\"text-[#d2a8ff]\">${m}</span>`)}
          />
        </div>
        <div className="h-[400px] min-h-0">
          <BoardView step={currentStep} alice={selectedCase.aliceArrows} />
        </div>
        <div className="h-[320px] min-h-0">
          <VariablesView step={currentStep} expected={selectedCase.expected} alice={selectedCase.aliceArrows} />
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
          <span className="text-xs font-mono font-medium text-slate-400 w-28 text-right">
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

      <DryRunPrintView steps={steps} currentStepIdx={currentStepIdx} />

      <section className="mt-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <label htmlFor="tree-levels" className="text-sm font-semibold text-slate-700">Tree Preview Levels</label>
          <input
            id="tree-levels"
            type="range"
            min={2}
            max={6}
            value={treeLevels}
            onChange={(e) => setTreeLevels(Number(e.target.value))}
            className="w-52"
          />
          <span className="text-xs text-slate-500">当前: {treeLevels} 层 (示意图), 实际题目深度: 12 层</span>
        </div>
      </section>

      <RecursionTreeView levels={treeLevels} />
    </div>
  );
}
