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
  board: string[][];
  callStack: string[];
  r: number | null;
  c: number | null;
};

const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Standard',
    board: [
      ["X", "X", "X", "X", "X"],
      ["X", "O", "O", "X", "X"],
      ["X", "X", "O", "X", "X"],
      ["X", "O", "X", "O", "X"],
      ["O", "X", "X", "X", "X"]
    ]
  },
  {
    id: 'case2',
    name: 'Case 2: No Surrounded',
    board: [
      ["X", "O", "X"],
      ["O", "X", "O"],
      ["X", "O", "X"]
    ]
  },
  {
    id: 'case3',
    name: 'Case 3: All Surrounded',
    board: [
      ["X", "X", "X", "X"],
      ["X", "O", "O", "X"],
      ["X", "O", "O", "X"],
      ["X", "X", "X", "X"]
    ]
  }
];

function generateSteps(initialBoard: string[][]): Step[] {
  const steps: Step[] = [];
  const board = initialBoard.map(row => [...row]);
  const ROWS = board.length;
  const COLS = board[0].length;
  
  const callStack: string[] = [];
  let currentR: number | null = null;
  let currentC: number | null = null;

  function addStep(line: number, explanation: string) {
    steps.push({
      line,
      explanation,
      board: board.map(row => [...row]),
      callStack: [...callStack],
      r: currentR,
      c: currentC
    });
  }

  addStep(3, "Initialize ROWS and COLS.");

  function capture(r: number, c: number) {
    const callStr = `capture(${r}, ${c})`;
    callStack.push(callStr);
    currentR = r; currentC = c;
    
    addStep(6, `Enter ${callStr}. Check bounds and if cell is "O".`);
    
    if (r < 0 || c < 0 || r === ROWS || c === COLS || board[r][c] !== "O") {
      addStep(9, `Condition met (out of bounds or not "O"). Return.`);
      callStack.pop();
      return;
    }
    
    board[r][c] = "T";
    addStep(10, `Mark cell (${r}, ${c}) as "T" (safe from capture).`);
    
    addStep(11, `DFS Down from (${r}, ${c})`);
    capture(r + 1, c);
    
    currentR = r; currentC = c;
    addStep(12, `DFS Up from (${r}, ${c})`);
    capture(r - 1, c);
    
    currentR = r; currentC = c;
    addStep(13, `DFS Right from (${r}, ${c})`);
    capture(r, c + 1);
    
    currentR = r; currentC = c;
    addStep(14, `DFS Left from (${r}, ${c})`);
    capture(r, c - 1);
    
    currentR = r; currentC = c;
    addStep(14, `Finished all DFS directions for (${r}, ${c}).`);
    callStack.pop();
  }

  addStep(16, "Phase 1: Capture unsurrounded regions starting from left and right borders.");
  for (let r = 0; r < ROWS; r++) {
    currentR = r; currentC = 0;
    addStep(17, `Check left border at row ${r}.`);
    if (board[r][0] === "O") {
      addStep(18, `Found "O" at (${r}, 0). Start capture DFS.`);
      capture(r, 0);
    }
    
    currentR = r; currentC = COLS - 1;
    addStep(19, `Check right border at row ${r}.`);
    if (board[r][COLS - 1] === "O") {
      addStep(20, `Found "O" at (${r}, ${COLS - 1}). Start capture DFS.`);
      capture(r, COLS - 1);
    }
  }

  addStep(22, "Phase 2: Capture unsurrounded regions starting from top and bottom borders.");
  for (let c = 0; c < COLS; c++) {
    currentR = 0; currentC = c;
    addStep(23, `Check top border at col ${c}.`);
    if (board[0][c] === "O") {
      addStep(24, `Found "O" at (0, ${c}). Start capture DFS.`);
      capture(0, c);
    }
    
    currentR = ROWS - 1; currentC = c;
    addStep(25, `Check bottom border at col ${c}.`);
    if (board[ROWS - 1][c] === "O") {
      addStep(26, `Found "O" at (${ROWS - 1}, ${c}). Start capture DFS.`);
      capture(ROWS - 1, c);
    }
  }

  addStep(28, "Phase 3: Flip remaining 'O's to 'X' and 'T's back to 'O'.");
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      currentR = r; currentC = c;
      addStep(30, `Check cell (${r}, ${c}) value: "${board[r][c]}".`);
      
      if (board[r][c] === "O") {
        board[r][c] = "X";
        addStep(31, `Cell was "O" (surrounded). Flipped to "X".`);
      } else if (board[r][c] === "T") {
        board[r][c] = "O";
        addStep(33, `Cell was "T" (unsurrounded). Reverted to "O".`);
      }
    }
  }

  currentR = null; currentC = null;
  addStep(33, "Algorithm complete.");

  return steps;
}

const CODE_LINES = [
  "class Solution:",
  "    def solve(self, board: List[List[str]]) -> None:",
  "        ROWS, COLS = len(board), len(board[0])",
  "",
  "        def capture(r, c):",
  "            if (r < 0 or c < 0 or r == ROWS or",
  "                c == COLS or board[r][c] != \"O\"",
  "            ):",
  "                return",
  "            board[r][c] = \"T\"",
  "            capture(r + 1, c)",
  "            capture(r - 1, c)",
  "            capture(r, c + 1)",
  "            capture(r, c - 1)",
  "",
  "        for r in range(ROWS):",
  "            if board[r][0] == \"O\":",
  "                capture(r, 0)",
  "            if board[r][COLS - 1] == \"O\":",
  "                capture(r, COLS - 1)",
  "",
  "        for c in range(COLS):",
  "            if board[0][c] == \"O\":",
  "                capture(0, c)",
  "            if board[ROWS - 1][c] == \"O\":",
  "                capture(ROWS - 1, c)",
  "",
  "        for r in range(ROWS):",
  "            for c in range(COLS):",
  "                if board[r][c] == \"O\":",
  "                    board[r][c] = \"X\"",
  "                elif board[r][c] == \"T\":",
  "                    board[r][c] = \"O\""
];

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc130:method1"
      renderHighlightedLine={(line) => line
        .replace(/\b(class|def|if|elif|return|for|in|or)\b/g, match => `<span class=\"text-[#ff7b72]\">${match}</span>`)
        .replace(/\b(self|board|ROWS|COLS|r|c)\b/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)
        .replace(/\b(List|str|len|range)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/\b(capture)\b/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/(\"O\"|\"X\"|\"T\")/g, match => `<span class=\"text-[#a5d6ff]\">${match}</span>`)}
    />
  );
};

const GridView = ({ step }: { step: Step }) => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full">
      <div className="relative p-4 border-2 border-slate-100 rounded-xl bg-slate-50">
        <div className="grid grid-cols-5 gap-2">
          {step.board.map((row, rIdx) => (
            row.map((cell, cIdx) => {
              const isCurrent = step.r === rIdx && step.c === cIdx;
              
              let bgColor = "bg-slate-200 text-slate-700"; // Default 'X'
              if (cell === "O") bgColor = "bg-blue-100 text-blue-700 border-blue-300";
              else if (cell === "T") bgColor = "bg-emerald-100 text-emerald-700 border-emerald-300";
              
              return (
                <div 
                  key={`${rIdx}-${cIdx}`}
                  className={`relative w-12 h-12 sm:w-16 sm:h-16 flex flex-col items-center justify-center rounded-lg font-bold text-xl transition-all duration-300 ${bgColor} border
                    ${isCurrent ? 'ring-4 ring-amber-400 ring-offset-2 z-10 scale-110 shadow-lg' : ''}
                  `}
                >
                  {cell}
                  <div className="absolute bottom-1 right-1 text-[8px] opacity-40 font-mono">
                    {rIdx},{cIdx}
                  </div>
                </div>
              );
            })
          ))}
        </div>
      </div>
      
      <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-amber-400"></div> Current Cell</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-slate-200 border border-slate-300 flex items-center justify-center font-bold text-[10px] text-slate-500">X</div> Captured / Wall</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-blue-100 border border-blue-300 flex items-center justify-center font-bold text-[10px] text-blue-500">O</div> Uncaptured</div>
        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-[10px] text-emerald-500">T</div> Safe (Border Connected)</div>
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
          <VarRow label="ROWS" value={step.board.length} />
          <VarRow label="COLS" value={step.board[0].length} />
          <VarRow label="r" value={step.r !== null ? step.r : 'None'} highlight={step.r !== null} />
          <VarRow label="c" value={step.c !== null ? step.c : 'None'} highlight={step.c !== null} />
          
          <div className="py-2 mt-2">
            <span className="font-mono text-xs text-slate-500 block mb-2">Call Stack (DFS)</span>
            <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
              {step.callStack.length === 0 ? <span className="text-xs text-slate-400 italic px-1">Empty</span> : 
                <AnimatePresence>
                  {[...step.callStack].reverse().map((call, idx) => (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      key={`${call}-${step.callStack.length - idx}`} 
                      className={`text-[11px] font-mono px-2 py-1 rounded-md border ${idx === 0 ? 'bg-amber-100 text-amber-800 border-amber-200 font-bold shadow-sm' : 'bg-white text-slate-500 border-slate-200'}`}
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

export default function SurroundedRegions() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];
  
  const steps = useRef(generateSteps(selectedCase.board)).current;
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Regenerate steps when case changes
  useEffect(() => {
    const newSteps = generateSteps(selectedCase.board);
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
      }, 600); // Slightly faster for DFS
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
              board: selectedCase.board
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
