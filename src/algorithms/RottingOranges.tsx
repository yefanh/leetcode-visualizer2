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

const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Standard',
    grid: [
      [2, 1, 1],
      [1, 1, 0],
      [0, 1, 1]
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: Unreachable',
    grid: [
      [2, 1, 1],
      [0, 1, 1],
      [1, 0, 1]
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Already Rotten',
    grid: [
      [0, 2]
    ]
  }
];

type Step = {
  line: number;
  explanation: string;
  grid: number[][];
  q: [number, number][];
  fresh: number;
  time: number;
  r: number | null;
  c: number | null;
  length: number | null;
  i: number | null;
  dr: number | null;
  dc: number | null;
  row: number | null;
  col: number | null;
  returnValue: number | null;
};

function generateSteps(initialGrid: number[][]): Step[] {
  const steps: Step[] = [];
  
  const copyGrid = (g: number[][]) => g.map(row => [...row]);
  
  let grid = copyGrid(initialGrid);
  let q: [number, number][] = [];
  let fresh = 0;
  let time = 0;
  
  let currentR: number | null = null;
  let currentC: number | null = null;
  let currentLength: number | null = null;
  let currentI: number | null = null;
  let currentDr: number | null = null;
  let currentDc: number | null = null;
  let currentRow: number | null = null;
  let currentCol: number | null = null;
  let returnValue: number | null = null;

  function addStep(line: number, explanation: string) {
    steps.push({
      line,
      explanation,
      grid: copyGrid(grid),
      q: [...q],
      fresh,
      time,
      r: currentR,
      c: currentC,
      length: currentLength,
      i: currentI,
      dr: currentDr,
      dc: currentDc,
      row: currentRow,
      col: currentCol,
      returnValue
    });
  }

  addStep(3, "Initialize an empty queue 'q' for BFS.");
  addStep(4, "Initialize 'fresh' count to 0.");
  addStep(5, "Initialize 'time' to 0.");

  addStep(7, "Iterate through the grid to count fresh oranges and find initial rotten ones.");
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      currentR = r;
      currentC = c;
      addStep(9, `Check cell (${r}, ${c}).`);
      
      if (grid[r][c] === 1) {
        fresh += 1;
        addStep(10, `Found a fresh orange. Increment 'fresh' to ${fresh}.`);
      }
      if (grid[r][c] === 2) {
        q.push([r, c]);
        addStep(12, `Found a rotten orange. Add (${r}, ${c}) to queue.`);
      }
    }
  }
  
  currentR = null;
  currentC = null;

  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  addStep(14, "Define 4 directions for adjacent cells (right, left, down, up).");

  addStep(15, `Start BFS: while fresh > 0 (${fresh}) and q is not empty (${q.length}).`);
  while (fresh > 0 && q.length > 0) {
    currentLength = q.length;
    addStep(16, `Get current queue length: ${currentLength}. This is the number of rotten oranges in the current minute.`);
    
    for (let i = 0; i < currentLength; i++) {
      currentI = i;
      addStep(17, `Process orange ${i + 1} of ${currentLength} in this minute.`);
      
      const [r, c] = q.shift()!;
      currentR = r;
      currentC = c;
      addStep(18, `Pop rotten orange at (${r}, ${c}) from queue.`);
      
      addStep(20, "Check all 4 adjacent directions.");
      for (const [dr, dc] of directions) {
        currentDr = dr;
        currentDc = dc;
        currentRow = r + dr;
        currentCol = c + dc;
        addStep(21, `Calculate adjacent cell: (${currentRow}, ${currentCol}) using direction [${dr}, ${dc}].`);
        
        addStep(22, `Check if (${currentRow}, ${currentCol}) is within bounds and has a fresh orange (1).`);
        if (
          currentRow >= 0 && currentRow < grid.length &&
          currentCol >= 0 && currentCol < grid[0].length &&
          grid[currentRow][currentCol] === 1
        ) {
          grid[currentRow][currentCol] = 2;
          addStep(26, `Fresh orange found! Make it rotten (2).`);
          
          q.push([currentRow, currentCol]);
          addStep(27, `Add newly rotten orange at (${currentRow}, ${currentCol}) to queue for the next minute.`);
          
          fresh -= 1;
          addStep(28, `Decrement 'fresh' count to ${fresh}.`);
        } else {
          addStep(22, `Cell (${currentRow}, ${currentCol}) is out of bounds or not a fresh orange. Skip.`);
        }
      }
    }
    
    currentI = null;
    currentR = null;
    currentC = null;
    currentDr = null;
    currentDc = null;
    currentRow = null;
    currentCol = null;
    
    time += 1;
    addStep(29, `Minute passed. Increment 'time' to ${time}.`);
    addStep(15, `Check loop condition: fresh > 0 (${fresh}) and q is not empty (${q.length}).`);
  }
  
  returnValue = fresh === 0 ? time : -1;
  addStep(30, `BFS finished. fresh == ${fresh}. Return ${returnValue}.`);

  return steps;
}

const CODE_LINES = [
  "class Solution:",
  "    def orangesRotting(self, grid: List[List[int]]) -> int:",
  "        q = collections.deque()",
  "        fresh = 0",
  "        time = 0",
  "",
  "        for r in range(len(grid)):",
  "            for c in range(len(grid[0])):",
  "                if grid[r][c] == 1:",
  "                    fresh += 1",
  "                if grid[r][c] == 2:",
  "                    q.append((r, c))",
  "",
  "        directions = [[0, 1], [0, -1], [1, 0], [-1, 0]]",
  "        while fresh > 0 and q:",
  "            length = len(q)",
  "            for i in range(length):",
  "                r, c = q.popleft()",
  "",
  "                for dr, dc in directions:",
  "                    row, col = r + dr, c + dc",
  "                    if (row in range(len(grid))",
  "                        and col in range(len(grid[0]))",
  "                        and grid[row][col] == 1",
  "                    ):",
  "                        grid[row][col] = 2",
  "                        q.append((row, col))",
  "                        fresh -= 1",
  "            time += 1",
  "        return time if fresh == 0 else -1"
];

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc994:method1"
      renderHighlightedLine={(line) => line
        .replace(/\b(class|def|if|in|return|for|while|and|else)\b/g, match => `<span class=\"text-[#ff7b72]\">${match}</span>`)
        .replace(/\b(self|grid|q|fresh|time|r|c|directions|length|i|dr|dc|row|col)\b/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)
        .replace(/\b(List|int|collections|deque|len|range)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/\b(append|popleft)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)}
    />
  );
};

const GridView = ({ step }: { step: Step }) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="grid grid-cols-3 gap-4">
        {step.grid.map((row, rIdx) => (
          row.map((cell, cIdx) => {
            const isCurrent = step.r === rIdx && step.c === cIdx;
            const isTarget = step.row === rIdx && step.col === cIdx;
            
            let bgColor = "bg-slate-100";
            let textColor = "text-slate-400";
            let text = "";
            let shadow = "";
            
            if (cell === 0) {
              bgColor = "bg-slate-100";
              textColor = "text-slate-300";
              text = "Empty";
            } else if (cell === 1) {
              bgColor = "bg-orange-400";
              textColor = "text-white";
              text = "Fresh";
              shadow = "shadow-md shadow-orange-200";
            } else if (cell === 2) {
              bgColor = "bg-stone-600";
              textColor = "text-stone-200";
              text = "Rotten";
              shadow = "shadow-md shadow-stone-300";
            }

            return (
              <div 
                key={`${rIdx}-${cIdx}`}
                className={`relative w-20 h-20 sm:w-24 sm:h-24 flex flex-col items-center justify-center rounded-2xl font-bold text-sm transition-all duration-300 ${bgColor} ${textColor} ${shadow}
                  ${isCurrent ? 'ring-4 ring-amber-400 ring-offset-2 z-10 scale-110' : ''}
                  ${isTarget ? 'ring-4 ring-fuchsia-400 ring-offset-2 border-dashed z-10 scale-110' : ''}
                `}
              >
                {cell === 1 && <span className="text-3xl mb-1">🍊</span>}
                {cell === 2 && <span className="text-3xl mb-1 opacity-80 grayscale">🍊</span>}
                {cell === 0 && <span className="text-3xl mb-1 opacity-20">⬜</span>}
                <span className="text-[10px] uppercase tracking-wider">{text}</span>
                
                <div className="absolute bottom-1.5 left-2 text-[10px] opacity-60 font-mono">
                  {rIdx},{cIdx}
                </div>
              </div>
            );
          })
        ))}
      </div>
      
      <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm font-medium text-slate-600">
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-amber-400 shadow-sm"></div> Current Rotten (r, c)</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded border-2 border-dashed border-fuchsia-400 shadow-sm"></div> Target Cell (row, col)</div>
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
          <VarRow label="fresh" value={step.fresh} highlight={step.line === 4 || step.line === 10 || step.line === 28} />
          <VarRow label="time" value={step.time} highlight={step.line === 5 || step.line === 29} />
          <VarRow label="length" value={step.length !== null ? step.length : 'None'} highlight={step.line === 16} />
          <VarRow label="r" value={step.r !== null ? step.r : 'None'} highlight={step.line === 7 || step.line === 18} />
          <VarRow label="c" value={step.c !== null ? step.c : 'None'} highlight={step.line === 8 || step.line === 18} />
          <VarRow label="dr" value={step.dr !== null ? step.dr : 'None'} highlight={step.line === 20} />
          <VarRow label="dc" value={step.dc !== null ? step.dc : 'None'} highlight={step.line === 20} />
          <VarRow label="row" value={step.row !== null ? step.row : 'None'} highlight={step.line === 21} />
          <VarRow label="col" value={step.col !== null ? step.col : 'None'} highlight={step.line === 21} />
          {step.returnValue !== null && (
            <VarRow label="return" value={step.returnValue} highlight={step.line === 30} />
          )}
          
          <div className="py-3">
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
        </div>
      </div>
    </div>
  );
};

export default function RottingOranges() {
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
              grid: selectedCase.grid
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
