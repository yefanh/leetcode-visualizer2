import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from "react-resizable-panels";
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-200 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

type Step = {
  line: number;
  explanation: string;
  grid: number[][];
  pac: [number, number][];
  atl: [number, number][];
  res: [number, number][];
  callStack: string[];
  r: number | null;
  c: number | null;
  visitName: string | null;
  prevHeight: number | null;
};

const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Standard',
    grid: [
      [1, 2, 2, 3],
      [3, 2, 3, 4],
      [2, 4, 5, 3],
      [6, 7, 1, 4]
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: All Reachable',
    grid: [
      [1, 1],
      [1, 1]
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: Ridge',
    grid: [
      [1, 2, 1],
      [1, 3, 1],
      [1, 2, 1]
    ]
  }
];

function generateSteps(initialGrid: number[][]): Step[] {
  const steps: Step[] = [];
  const grid = initialGrid.map(row => [...row]);
  const ROWS = grid.length;
  const COLS = grid[0].length;
  
  const pac: [number, number][] = [];
  const atl: [number, number][] = [];
  const res: [number, number][] = [];
  const callStack: string[] = [];
  
  let currentR: number | null = null;
  let currentC: number | null = null;
  let currentVisitName: string | null = null;
  let currentPrevHeight: number | null = null;

  function addStep(line: number, explanation: string) {
    steps.push({
      line,
      explanation,
      grid,
      pac: [...pac],
      atl: [...atl],
      res: [...res],
      callStack: [...callStack],
      r: currentR,
      c: currentC,
      visitName: currentVisitName,
      prevHeight: currentPrevHeight
    });
  }

  addStep(3, "Initialize ROWS and COLS.");
  addStep(4, "Initialize empty sets 'pac' (Pacific) and 'atl' (Atlantic).");

  function dfs(r: number, c: number, visit: [number, number][], visitName: string, prevHeight: number) {
    const callStr = `dfs(${r}, ${c}, ${visitName}, ${prevHeight})`;
    callStack.push(callStr);
    
    currentR = r;
    currentC = c;
    currentVisitName = visitName;
    currentPrevHeight = prevHeight;
    
    addStep(7, `Enter ${callStr}. Check base cases and height condition.`);
    
    const isVisited = visit.some(v => v[0] === r && v[1] === c);
    
    if (isVisited || r < 0 || c < 0 || r === ROWS || c === COLS || grid[r][c] < prevHeight) {
      addStep(12, `Condition met (out of bounds, visited, or height < prevHeight). Return.`);
      callStack.pop();
      return;
    }
    
    visit.push([r, c]);
    addStep(13, `Add (${r}, ${c}) to ${visitName} set.`);
    
    const currentHeight = grid[r][c];
    
    addStep(14, `DFS Down from (${r}, ${c})`);
    dfs(r + 1, c, visit, visitName, currentHeight);
    
    currentR = r; currentC = c; currentVisitName = visitName; currentPrevHeight = prevHeight;
    addStep(15, `DFS Up from (${r}, ${c})`);
    dfs(r - 1, c, visit, visitName, currentHeight);
    
    currentR = r; currentC = c; currentVisitName = visitName; currentPrevHeight = prevHeight;
    addStep(16, `DFS Right from (${r}, ${c})`);
    dfs(r, c + 1, visit, visitName, currentHeight);
    
    currentR = r; currentC = c; currentVisitName = visitName; currentPrevHeight = prevHeight;
    addStep(17, `DFS Left from (${r}, ${c})`);
    dfs(r, c - 1, visit, visitName, currentHeight);
    
    currentR = r; currentC = c; currentVisitName = visitName; currentPrevHeight = prevHeight;
    addStep(17, `Finished all DFS directions for (${r}, ${c}).`);
    callStack.pop();
  }

  addStep(19, "Start DFS from top and bottom rows.");
  for (let c = 0; c < COLS; c++) {
    addStep(20, `DFS from top row (Pacific) at col ${c}.`);
    dfs(0, c, pac, 'pac', grid[0][c]);
    currentR = null; currentC = null; currentVisitName = null; currentPrevHeight = null;
    
    addStep(21, `DFS from bottom row (Atlantic) at col ${c}.`);
    dfs(ROWS - 1, c, atl, 'atl', grid[ROWS - 1][c]);
    currentR = null; currentC = null; currentVisitName = null; currentPrevHeight = null;
  }

  addStep(23, "Start DFS from left and right columns.");
  for (let r = 0; r < ROWS; r++) {
    addStep(24, `DFS from left col (Pacific) at row ${r}.`);
    dfs(r, 0, pac, 'pac', grid[r][0]);
    currentR = null; currentC = null; currentVisitName = null; currentPrevHeight = null;
    
    addStep(25, `DFS from right col (Atlantic) at row ${r}.`);
    dfs(r, COLS - 1, atl, 'atl', grid[r][COLS - 1]);
    currentR = null; currentC = null; currentVisitName = null; currentPrevHeight = null;
  }

  addStep(27, "Initialize empty result list 'res'.");
  
  addStep(28, "Iterate through all cells to find intersection of 'pac' and 'atl'.");
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      currentR = r; currentC = c;
      addStep(30, `Check if cell (${r}, ${c}) is in both 'pac' and 'atl'.`);
      
      const inPac = pac.some(v => v[0] === r && v[1] === c);
      const inAtl = atl.some(v => v[0] === r && v[1] === c);
      
      if (inPac && inAtl) {
        res.push([r, c]);
        addStep(31, `Cell (${r}, ${c}) can reach both oceans. Add to 'res'.`);
      }
    }
  }
  
  currentR = null; currentC = null;
  addStep(32, "Return the final result list.");

  return steps;
}

const CODE_LINES = [
  "class Solution:",
  "    def pacificAtlantic(self, heights: List[List[int]]) -> List[List[int]]:",
  "        ROWS, COLS = len(heights), len(heights[0])",
  "        pac, atl = set(), set()",
  "",
  "        def dfs(r, c, visit, prevHeight):",
  "            if ((r, c) in visit or",
  "                r < 0 or c < 0 or",
  "                r == ROWS or c == COLS or",
  "                heights[r][c] < prevHeight",
  "            ):",
  "                return",
  "            visit.add((r, c))",
  "            dfs(r + 1, c, visit, heights[r][c])",
  "            dfs(r - 1, c, visit, heights[r][c])",
  "            dfs(r, c + 1, visit, heights[r][c])",
  "            dfs(r, c - 1, visit, heights[r][c])",
  "",
  "        for c in range(COLS):",
  "            dfs(0, c, pac, heights[0][c])",
  "            dfs(ROWS - 1, c, atl, heights[ROWS - 1][c])",
  "",
  "        for r in range(ROWS):",
  "            dfs(r, 0, pac, heights[r][0])",
  "            dfs(r, COLS - 1, atl, heights[r][COLS - 1])",
  "",
  "        res = []",
  "        for r in range(ROWS):",
  "            for c in range(COLS):",
  "                if (r, c) in pac and (r, c) in atl:",
  "                    res.append([r, c])",
  "        return res"
];

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc417:method1"
      renderHighlightedLine={(line) => line
        .replace(/\b(class|def|if|in|return|for|and|or)\b/g, match => `<span class=\"text-[#ff7b72]\">${match}</span>`)
        .replace(/\b(self|heights|ROWS|COLS|pac|atl|r|c|visit|prevHeight|res)\b/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)
        .replace(/\b(List|int|set|len|range)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/\b(add|append|dfs)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)}
    />
  );
};

const GridView = ({ step }: { step: Step }) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative p-2 border-t-4 border-l-4 border-b-4 border-r-4 border-t-blue-400 border-l-blue-400 border-b-emerald-400 border-r-emerald-400 rounded-lg">
        <div className="absolute -top-6 -left-6 text-blue-500 font-bold text-xs uppercase tracking-wider">Pacific</div>
        <div className="absolute -bottom-6 -right-6 text-emerald-500 font-bold text-xs uppercase tracking-wider">Atlantic</div>
        
        <div className="grid grid-cols-4 gap-2">
          {step.grid.map((row, rIdx) => (
            row.map((cell, cIdx) => {
              const isCurrent = step.r === rIdx && step.c === cIdx;
              const inPac = step.pac.some(v => v[0] === rIdx && v[1] === cIdx);
              const inAtl = step.atl.some(v => v[0] === rIdx && v[1] === cIdx);
              const inRes = step.res.some(v => v[0] === rIdx && v[1] === cIdx);
              
              let bgColor = "bg-slate-50";
              if (inRes) bgColor = "bg-teal-200";
              else if (inPac) bgColor = "bg-blue-100";
              else if (inAtl) bgColor = "bg-emerald-100";
              
              return (
                <div 
                  key={`${rIdx}-${cIdx}`}
                  className={`relative w-12 h-12 sm:w-16 sm:h-16 flex flex-col items-center justify-center rounded-lg font-bold text-sm transition-all duration-300 ${bgColor} border border-slate-200
                    ${isCurrent ? 'ring-4 ring-amber-400 ring-offset-2 z-10 scale-110' : ''}
                  `}
                >
                  <span className="text-lg text-slate-700">{cell}</span>
                  
                  {/* Indicators for pac and atl if not in res */}
                  <div className="absolute top-1 right-1 flex gap-0.5">
                    {inPac && !inRes && <div className="w-2 h-2 rounded-full bg-blue-400"></div>}
                    {inAtl && !inRes && <div className="w-2 h-2 rounded-full bg-emerald-400"></div>}
                  </div>
                  
                  <div className="absolute bottom-1 left-1 text-[8px] opacity-40 font-mono">
                    {rIdx},{cIdx}
                  </div>
                </div>
              );
            })
          ))}
        </div>
      </div>
      
      <div className="mt-8 flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-amber-400"></div> Current Cell</div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-blue-100 border border-blue-300"></div> Pacific</div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300"></div> Atlantic</div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-teal-200 border border-teal-400"></div> Both (Result)</div>
      </div>
    </div>
  );
};

const VariablesView = ({ step }: { step: Step }) => {
  const VarRow = ({ label, value, highlight = false }: { label: string, value: React.ReactNode, highlight?: boolean }) => (
    <div className={`flex items-start justify-between py-2 border-b border-slate-100 last:border-0 transition-colors duration-300 ${highlight ? 'bg-amber-50 -mx-3 px-3 rounded-lg' : ''}`}>
      <span className="font-mono text-xs text-slate-500">{label}</span>
      <span className="font-mono text-xs font-semibold text-slate-800 text-right break-all">{value}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          Explanation
        </h3>
        <p className="text-slate-600 text-sm leading-relaxed min-h-[40px]">{step.explanation}</p>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex-1 overflow-y-auto">
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          Variables
        </h3>
        
        <div className="flex flex-col">
          <VarRow label="r" value={step.r !== null ? step.r : 'None'} highlight={step.line >= 7 && step.line <= 17} />
          <VarRow label="c" value={step.c !== null ? step.c : 'None'} highlight={step.line >= 7 && step.line <= 17} />
          <VarRow label="visit" value={step.visitName ? step.visitName : 'None'} highlight={step.line >= 7 && step.line <= 17} />
          <VarRow label="prevHeight" value={step.prevHeight !== null ? step.prevHeight : 'None'} highlight={step.line >= 7 && step.line <= 17} />
          
          <div className="py-2 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-1">pac (Set)</span>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {step.pac.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : 
                step.pac.map((item, idx) => (
                  <span key={idx} className="bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded text-[10px] font-mono">
                    ({item[0]},{item[1]})
                  </span>
                ))
              }
            </div>
          </div>
          
          <div className="py-2 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-1">atl (Set)</span>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {step.atl.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : 
                step.atl.map((item, idx) => (
                  <span key={idx} className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 rounded text-[10px] font-mono">
                    ({item[0]},{item[1]})
                  </span>
                ))
              }
            </div>
          </div>

          <div className="py-2 border-b border-slate-100">
            <span className="font-mono text-xs text-slate-500 block mb-1">res (List)</span>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {step.res.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : 
                step.res.map((item, idx) => (
                  <span key={idx} className="bg-teal-50 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold">
                    [{item[0]},{item[1]}]
                  </span>
                ))
              }
            </div>
          </div>

          <div className="py-2">
            <span className="font-mono text-xs text-slate-500 block mb-1">Call Stack</span>
            <div className="flex flex-col gap-1 max-h-24 overflow-y-auto">
              {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic">Empty</span> : 
                <AnimatePresence>
                  {[...step.callStack].reverse().map((call, idx) => (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      key={`${call}-${step.callStack.length - idx}`} 
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-amber-100 text-amber-800 font-bold' : 'bg-slate-100 text-slate-500'}`}
                    >
                      {call}
                    </motion.span>
                  ))}
                </AnimatePresence>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function PacificAtlantic() {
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
      }, 800);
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
              heights: selectedCase.grid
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
