import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from "react-resizable-panels";
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

const INF = 2147483647;
const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Standard',
    grid: [
      [INF, -1, 0, INF],
      [INF, INF, INF, -1],
      [INF, -1, INF, -1],
      [0, -1, INF, INF]
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Blocked Room',
    grid: [
      [INF, -1, 0],
      [-1, -1, -1],
      [INF, -1, 0]
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Empty Rooms',
    grid: [
      [INF, INF],
      [INF, 0]
    ]
  }
];

type Step = {
  line: number;
  explanation: string;
  grid: number[][];
  q: [number, number][];
  visit: [number, number][];
  dist: number;
  r: number | null;
  c: number | null;
  length: number | null;
  i: number | null;
  addCellArgs: [number, number] | null;
};

function generateSteps(initialGrid: number[][]): Step[] {
  const steps: Step[] = [];
  
  const copyGrid = (g: number[][]) => g.map(row => [...row]);
  
  let grid = copyGrid(initialGrid);
  let q: [number, number][] = [];
  let visit: [number, number][] = [];
  let dist = 0;
  
  let currentR: number | null = null;
  let currentC: number | null = null;
  let currentLength: number | null = null;
  let currentI: number | null = null;
  let addCellArgs: [number, number] | null = null;

  const ROWS = grid.length;
  const COLS = grid[0].length;

  function addStep(line: number, explanation: string) {
    steps.push({
      line,
      explanation,
      grid: copyGrid(grid),
      q: [...q],
      visit: [...visit],
      dist,
      r: currentR,
      c: currentC,
      length: currentLength,
      i: currentI,
      addCellArgs
    });
  }

  addStep(6, "Initialize ROWS and COLS.");
  addStep(7, "Initialize empty set 'visit' to keep track of visited cells.");
  addStep(8, "Initialize empty queue 'q' for BFS.");

  addStep(14, "Iterate through the grid to find all gates (0).");
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      currentR = r;
      currentC = c;
      addStep(16, `Check cell (${r}, ${c}).`);
      
      if (grid[r][c] === 0) {
        q.push([r, c]);
        visit.push([r, c]);
        addStep(17, `Found a gate at (${r}, ${c}). Add to queue and visit set.`);
      }
    }
  }
  
  currentR = null;
  currentC = null;

  addStep(20, "Initialize 'dist' to 0.");

  addStep(21, `Start BFS: while q is not empty (${q.length}).`);
  while (q.length > 0) {
    currentLength = q.length;
    addStep(22, `Get current queue length: ${currentLength}. This is the number of cells at distance ${dist}.`);
    
    for (let i = 0; i < currentLength; i++) {
      currentI = i;
      addStep(23, `Process cell ${i + 1} of ${currentLength} at distance ${dist}.`);
      
      const [r, c] = q.shift()!;
      currentR = r;
      currentC = c;
      addStep(24, `Pop cell at (${r}, ${c}) from queue.`);
      
      grid[r][c] = dist;
      addStep(25, `Set distance of cell (${r}, ${c}) to ${dist}.`);
      
      const addCell = (newR: number, newC: number, dirName: string) => {
        addCellArgs = [newR, newC];
        addStep(9, `Call addCell(${newR}, ${newC}) for ${dirName} direction.`);
        
        const isVisited = visit.some(v => v[0] === newR && v[1] === newC);
        addStep(10, `Check bounds, visited set, and if it's a wall (-1).`);
        
        if (Math.min(newR, newC) < 0 || newR === ROWS || newC === COLS || isVisited || grid[newR][newC] === -1) {
          addStep(11, `Cell (${newR}, ${newC}) is invalid or already visited. Return.`);
          return;
        }
        
        visit.push([newR, newC]);
        addStep(12, `Add (${newR}, ${newC}) to visit set.`);
        
        q.push([newR, newC]);
        addStep(13, `Add (${newR}, ${newC}) to queue.`);
      };

      addStep(26, "Check adjacent cell: Down");
      addCell(r + 1, c, "Down");
      
      addStep(27, "Check adjacent cell: Up");
      addCell(r - 1, c, "Up");
      
      addStep(28, "Check adjacent cell: Right");
      addCell(r, c + 1, "Right");
      
      addStep(29, "Check adjacent cell: Left");
      addCell(r, c - 1, "Left");
      
      addCellArgs = null;
    }
    
    currentI = null;
    currentR = null;
    currentC = null;
    
    dist += 1;
    addStep(30, `Increment 'dist' to ${dist}.`);
    addStep(21, `Check loop condition: q is not empty (${q.length}).`);
  }
  
  addStep(31, `BFS finished. All reachable rooms have been updated.`);

  return steps;
}

const CODE_LINES = [
  "class Solution:",
  "    def wallsAndGates(self, rooms: List[List[int]]) -> None:",
  "        \"\"\"",
  "        Do not return anything, modify rooms in-place instead.",
  "        \"\"\"",
  "        ROWS, COLS = len(rooms), len(rooms[0])",
  "        visit = set()",
  "        q = deque()",
  "        def addCell(r, c):",
  "            if (min(r, c) < 0 or r == ROWS or c == COLS or (r, c) in visit or rooms[r][c] == -1):",
  "                return",
  "            visit.add((r, c))",
  "            q.append([r, c])",
  "        for r in range(ROWS):",
  "            for c in range(COLS):",
  "                if rooms[r][c] == 0:",
  "                    q.append([r, c])",
  "                    visit.add((r, c))",
  "        dist = 0",
  "        while q:",
  "            for i in range(len(q)):",
  "                r, c = q.popleft()",
  "                rooms[r][c] = dist",
  "                addCell(r + 1, c)",
  "                addCell(r - 1, c)",
  "                addCell(r, c + 1)",
  "                addCell(r, c - 1)",
  "            dist += 1"
];

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc286:method1"
      renderHighlightedLine={(line) => line
        .replace(/\b(class|def|if|in|return|for|while|or)\b/g, match => `<span class=\"text-[#ff7b72]\">${match}</span>`)
        .replace(/\b(self|rooms|ROWS|COLS|visit|q|r|c|dist|i)\b/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)
        .replace(/\b(List|int|set|deque|len|range|min)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/\b(add|append|popleft)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/\b(addCell)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)}
    />
  );
};

const GridView = ({ step }: { step: Step }) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="grid grid-cols-4 gap-3 sm:gap-4">
        {step.grid.map((row, rIdx) => (
          row.map((cell, cIdx) => {
            const isCurrent = step.r === rIdx && step.c === cIdx;
            const isTarget = step.addCellArgs && step.addCellArgs[0] === rIdx && step.addCellArgs[1] === cIdx;
            const isVisited = step.visit.some(v => v[0] === rIdx && v[1] === cIdx);
            
            let bgColor = "bg-slate-100";
            let textColor = "text-slate-600";
            let text = "";
            let shadow = "";
            let border = "border border-slate-200";
            
            if (cell === -1) {
              bgColor = "bg-slate-800";
              textColor = "text-slate-300";
              text = "Wall";
              border = "border-slate-900";
            } else if (cell === 0) {
              bgColor = "bg-emerald-500";
              textColor = "text-white";
              text = "Gate";
              shadow = "shadow-md shadow-emerald-200";
              border = "border-emerald-600";
            } else if (cell === INF) {
              bgColor = "bg-slate-50";
              textColor = "text-slate-400";
              text = "INF";
            } else {
              bgColor = "bg-sky-100";
              textColor = "text-sky-700";
              text = cell.toString();
              border = "border-sky-200";
            }

            return (
              <div 
                key={`${rIdx}-${cIdx}`}
                className={`relative w-16 h-16 sm:w-20 sm:h-20 flex flex-col items-center justify-center rounded-xl font-bold text-sm transition-all duration-300 ${bgColor} ${textColor} ${shadow} ${border}
                  ${isCurrent ? 'ring-4 ring-amber-400 ring-offset-2 z-10 scale-110' : ''}
                  ${isTarget ? 'ring-4 ring-fuchsia-400 ring-offset-2 border-dashed z-10 scale-110' : ''}
                  ${isVisited && cell === INF ? 'bg-indigo-50 border-indigo-200 text-indigo-400' : ''}
                `}
              >
                <span className="text-lg sm:text-xl">{text}</span>
                
                <div className="absolute bottom-1 left-1.5 text-[9px] opacity-50 font-mono">
                  {rIdx},{cIdx}
                </div>
              </div>
            );
          })
        ))}
      </div>
      
      <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm font-medium text-slate-600">
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-amber-400 shadow-sm"></div> Current Cell (r, c)</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded border-2 border-dashed border-fuchsia-400 shadow-sm"></div> Target addCell(r, c)</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-indigo-50 border border-indigo-200"></div> Visited</div>
      </div>
    </div>
  );
};

const VariablesView = ({ step }: { step: Step }) => {
  const VarRow = ({ label, value, highlight = false }: { label: string, value: React.ReactNode, highlight?: boolean }) => (
    <div className={`flex items-start justify-between py-2.5 border-b border-slate-100 last:border-0 transition-colors duration-300 ${highlight ? 'bg-amber-50 -mx-3 px-3 rounded-lg' : ''}`}>
      <span className="font-mono text-sm text-slate-500">{label}</span>
      <span className="font-mono text-sm font-semibold text-slate-800 text-right break-all">{value}</span>
    </div>
  );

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
          <VarRow label="ROWS" value={4} highlight={step.line === 6} />
          <VarRow label="COLS" value={4} highlight={step.line === 6} />
          <VarRow label="dist" value={step.dist} highlight={step.line === 20 || step.line === 30} />
          <VarRow label="r" value={step.r !== null ? step.r : 'None'} highlight={step.line === 14 || step.line === 24} />
          <VarRow label="c" value={step.c !== null ? step.c : 'None'} highlight={step.line === 15 || step.line === 24} />
          <VarRow label="i" value={step.i !== null ? step.i : 'None'} highlight={step.line === 22} />
          <VarRow label="addCell(r, c)" value={step.addCellArgs ? `(${step.addCellArgs[0]}, ${step.addCellArgs[1]})` : 'None'} highlight={step.line >= 26 && step.line <= 29} />
          
          <div className="py-3 border-b border-slate-100">
            <span className="font-mono text-sm text-slate-500 block mb-2">q (Queue)</span>
            <div className="flex flex-wrap gap-1.5">
              {step.q.length === 0 ? <span className="text-sm text-slate-400 italic">Empty</span> : 
                step.q.map((item, idx) => (
                  <span key={idx} className="bg-sky-100 text-sky-700 px-2 py-1 rounded-md text-xs font-mono font-bold shadow-sm">
                    ({item[0]}, {item[1]})
                  </span>
                ))
              }
            </div>
          </div>
          
          <div className="py-3">
            <span className="font-mono text-sm text-slate-500 block mb-2">visit (Set)</span>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
              {step.visit.length === 0 ? <span className="text-sm text-slate-400 italic">Empty</span> : 
                step.visit.map((item, idx) => (
                  <span key={idx} className="bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-1 rounded-md text-xs font-mono font-medium">
                    ({item[0]}, {item[1]})
                  </span>
                ))
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function WallsAndGates() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];
  
  const steps = useRef(generateSteps(selectedCase.grid)).current;
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Regenerate steps when case changes
  useEffect(() => {
    const newSteps = generateSteps(selectedCase.grid);
    steps.length = 0;
    steps.push(...newSteps);
    setCurrentStepIdx(0);
    setIsPlaying(false);
  }, [selectedCaseId, steps]);

  const currentStep = steps[currentStepIdx] || steps[0];

  const handlePlayPause = () => {
    if (currentStepIdx === steps.length - 1 && !isPlaying) {
      setCurrentStepIdx(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    if (currentStepIdx < steps.length - 1) {
      setCurrentStepIdx(prev => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handlePrev = () => {
    if (currentStepIdx > 0) {
      setCurrentStepIdx(prev => prev - 1);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
  };

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStepIdx(prev => {
          if (prev < steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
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
              rooms: selectedCase.grid
            }}
          />
        </div>
      </header>

      <div className="flex-1 min-h-0 hidden lg:block">
        <PanelGroup orientation="horizontal">
          <Panel defaultSize={33} minSize={20}>
            <CodeView activeLine={currentStep.line} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={42} minSize={30}>
            <GridView step={currentStep} />
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={25} minSize={20}>
            <VariablesView step={currentStep} />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-6 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[400px] min-h-0">
          <CodeView activeLine={currentStep.line} />
        </div>
        <div className="h-[400px] min-h-0">
          <GridView step={currentStep} />
        </div>
        <div className="h-[400px] min-h-0">
          <VariablesView step={currentStep} />
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mt-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={handleReset} className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-full transition-colors" title="Reset">
            <RotateCcw size={20} />
          </button>
          <button onClick={handlePrev} disabled={currentStepIdx === 0} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipBack size={20} />
          </button>
          <button onClick={handlePlayPause} className="p-3.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-full transition-all shadow-md shadow-indigo-200 active:scale-95">
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </button>
          <button onClick={handleNext} disabled={currentStepIdx === steps.length - 1} className="p-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent rounded-full transition-colors">
            <SkipForward size={20} />
          </button>
        </div>

        <div className="flex-1 w-full flex items-center gap-4">
          <span className="text-xs font-mono font-medium text-slate-400 w-12 text-right">
            {currentStepIdx + 1} / {steps.length}
          </span>
          <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden relative cursor-pointer group" onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const percent = (e.clientX - rect.left) / rect.width;
            setCurrentStepIdx(Math.min(steps.length - 1, Math.max(0, Math.floor(percent * steps.length))));
          }}>
            <motion.div 
              className="absolute top-0 left-0 h-full bg-indigo-500 group-hover:bg-indigo-600 transition-colors"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStepIdx + 1) / steps.length) * 100}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
