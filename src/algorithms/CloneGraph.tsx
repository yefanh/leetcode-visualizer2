import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from "react-resizable-panels";
import CodeWithNotes from '../components/CodeWithNotes';
import CaseInputsCard from '../components/CaseInputsCard';

const ResizeHandle = () => (
  <PanelResizeHandle className="w-4 flex items-center justify-center cursor-col-resize group">
    <div className="w-1 h-8 bg-slate-300 rounded-full group-hover:bg-indigo-400 transition-colors" />
  </PanelResizeHandle>
);

const TEST_CASES = [
  {
    id: 'case1',
    name: 'Case 1: Standard Square',
    graph: {
      nodes: [
        { id: 1, x: 80, y: 60 },
        { id: 2, x: 220, y: 60 },
        { id: 3, x: 220, y: 200 },
        { id: 4, x: 80, y: 200 }
      ],
      edges: [
        { source: 1, target: 2 },
        { source: 2, target: 3 },
        { source: 3, target: 4 },
        { source: 4, target: 1 }
      ],
      adjList: {
        1: [2, 4],
        2: [1, 3],
        3: [2, 4],
        4: [1, 3]
      } as Record<number, number[]>
    }
  },
  {
    id: 'case2',
    name: 'Case 2: Triangle',
    graph: {
      nodes: [
        { id: 1, x: 150, y: 60 },
        { id: 2, x: 80, y: 200 },
        { id: 3, x: 220, y: 200 }
      ],
      edges: [
        { source: 1, target: 2 },
        { source: 2, target: 3 },
        { source: 3, target: 1 }
      ],
      adjList: {
        1: [2, 3],
        2: [1, 3],
        3: [1, 2]
      } as Record<number, number[]>
    }
  },
  {
    id: 'case3',
    name: 'Case 3: Line',
    graph: {
      nodes: [
        { id: 1, x: 50, y: 130 },
        { id: 2, x: 150, y: 130 },
        { id: 3, x: 250, y: 130 }
      ],
      edges: [
        { source: 1, target: 2 },
        { source: 2, target: 3 }
      ],
      adjList: {
        1: [2],
        2: [1, 3],
        3: [2]
      } as Record<number, number[]>
    }
  }
];

type Step = {
  line: number;
  explanation: string;
  oldToNew: Record<number, number>;
  clonedNodes: number[];
  clonedEdges: { source: number; target: number }[];
  callStack: string[];
  currentOriginalNode: number | null;
  currentNeighbor: number | null;
  returnValue: number | null;
};

function generateSteps(originalGraph: typeof TEST_CASES[0]['graph']): Step[] {
  const steps: Step[] = [];
  const oldToNew: Record<number, number> = {};
  const clonedNodes: number[] = [];
  const clonedEdges: { source: number; target: number }[] = [];
  const callStack: string[] = [];

  function addStep(line: number, explanation: string, currentOriginalNode: number | null = null, currentNeighbor: number | null = null, returnValue: number | null = null) {
    steps.push({
      line,
      explanation,
      oldToNew: { ...oldToNew },
      clonedNodes: [...clonedNodes],
      clonedEdges: [...clonedEdges],
      callStack: [...callStack],
      currentOriginalNode,
      currentNeighbor,
      returnValue
    });
  }

  addStep(2, "Function cloneGraph is called with the starting node (Node 1).");
  addStep(3, "Initialize an empty dictionary 'oldToNew'. This will map original nodes to their cloned counterparts to avoid infinite loops and duplicate clones.");

  function dfs(nodeId: number): number {
    callStack.push(`dfs(${nodeId})`);
    addStep(5, `Enter dfs function for Node ${nodeId}.`, nodeId);

    addStep(6, `Check if Node ${nodeId} has already been cloned by looking it up in 'oldToNew'.`, nodeId);
    if (oldToNew[nodeId]) {
      addStep(7, `Node ${nodeId} is already in 'oldToNew'. We return the existing clone to connect it.`, nodeId, null, oldToNew[nodeId]);
      callStack.pop();
      return oldToNew[nodeId];
    }

    addStep(9, `Node ${nodeId} is not cloned yet. Create a new Node with value ${nodeId}.`, nodeId);
    clonedNodes.push(nodeId);

    addStep(10, `Add the new clone to 'oldToNew' map: oldToNew[${nodeId}] = Clone(${nodeId}).`, nodeId);
    oldToNew[nodeId] = nodeId; 

    addStep(11, `Iterate through the neighbors of Node ${nodeId}: [${originalGraph.adjList[nodeId].join(', ')}].`, nodeId);

    for (const nei of originalGraph.adjList[nodeId]) {
      addStep(11, `Look at neighbor Node ${nei} of Node ${nodeId}.`, nodeId, nei);
      addStep(12, `Recursively call dfs(${nei}) to get the clone of the neighbor, and append it to the current clone's neighbors.`, nodeId, nei);
      const clonedNei = dfs(nei);
      
      clonedEdges.push({ source: nodeId, target: clonedNei });
      addStep(12, `Appended Clone(${clonedNei}) to Clone(${nodeId})'s neighbors.`, nodeId, nei);
    }

    addStep(13, `Finished processing all neighbors for Node ${nodeId}. Return its clone.`, nodeId);
    callStack.pop();
    return nodeId;
  }

  addStep(15, "Call the inner dfs function starting with the given node.");
  dfs(1);
  addStep(15, "dfs completes. The entire graph is cloned. Return the cloned starting node.");

  return steps;
}

const CODE_LINES = [
  "class Solution:",
  "    def cloneGraph(self, node: Optional['Node']) -> Optional['Node']:",
  "        oldToNew = {}",
  "",
  "        def dfs(node):",
  "            if node in oldToNew:",
  "                return oldToNew[node]",
  "",
  "            copy = Node(node.val)",
  "            oldToNew[node] = copy",
  "            for nei in node.neighbors:",
  "                copy.neighbors.append(dfs(nei))",
  "            return copy",
  "",
  "        return dfs(node) if node else None"
];

const CodeView = ({ activeLine }: { activeLine: number }) => {
  return (
    <CodeWithNotes
      codeLines={CODE_LINES}
      activeLine={activeLine}
      noteScope="lc133:method1"
      renderHighlightedLine={(line) => line
        .replace(/class|def|if|in|return|for|else/g, match => `<span class=\"text-[#ff7b72]\">${match}</span>`)
        .replace(/self|node|nei|copy|oldToNew/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)
        .replace(/Node|Optional/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/val|neighbors|append/g, match => `<span class=\"text-[#d2a8ff]\">${match}</span>`)
        .replace(/None/g, match => `<span class=\"text-[#79c0ff]\">${match}</span>`)}
    />
  );
};

const GraphView = ({ 
  nodes, 
  edges, 
  currentOriginalNode, 
  currentNeighbor, 
  isCloned, 
  oldToNew,
  originalGraph
}: { 
  nodes: typeof TEST_CASES[0]['graph']['nodes'], 
  edges: {source: number, target: number}[], 
  currentOriginalNode?: number | null, 
  currentNeighbor?: number | null, 
  isCloned: boolean, 
  oldToNew?: Record<number, number>,
  originalGraph: typeof TEST_CASES[0]['graph']
}) => {
  return (
    <div className="relative w-full h-64 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden shadow-inner flex-1">
      <div className="absolute top-3 left-4 text-xs font-bold text-slate-400 uppercase tracking-wider">
        {isCloned ? 'Cloned Graph' : 'Original Graph'}
      </div>
      <svg className="w-full h-full" viewBox="0 0 300 260" preserveAspectRatio="xMidYMid meet">
        {/* Edges */}
        {edges.map((edge, idx) => {
          const sourceNode = originalGraph.nodes.find(n => n.id === edge.source);
          const targetNode = originalGraph.nodes.find(n => n.id === edge.target);
          if (!sourceNode || !targetNode) return null;
          
          const isHighlighted = !isCloned && currentOriginalNode === edge.source && currentNeighbor === edge.target;
          
          return (
            <motion.line
              key={`${edge.source}-${edge.target}-${idx}`}
              x1={sourceNode.x}
              y1={sourceNode.y + 20}
              x2={targetNode.x}
              y2={targetNode.y + 20}
              stroke={isHighlighted ? '#f59e0b' : (isCloned ? '#10b981' : '#cbd5e1')}
              strokeWidth={isHighlighted ? 4 : 2}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
            />
          );
        })}
        
        {/* Nodes */}
        {nodes.map(node => {
          const isCurrent = !isCloned && currentOriginalNode === node.id;
          const isNeighbor = !isCloned && currentNeighbor === node.id;
          const isProcessed = !isCloned && oldToNew && oldToNew[node.id] !== undefined;
          
          let fill = isCloned ? '#10b981' : '#f8fafc';
          let stroke = isCloned ? '#059669' : '#cbd5e1';
          let textColor = isCloned ? 'white' : '#64748b';
          
          if (!isCloned) {
            if (isCurrent) {
              fill = '#f59e0b'; 
              stroke = '#d97706';
              textColor = 'white';
            } else if (isNeighbor) {
              fill = '#38bdf8'; 
              stroke = '#0284c7';
              textColor = 'white';
            } else if (isProcessed) {
              fill = '#e2e8f0'; 
              stroke = '#94a3b8';
            }
          }

          return (
            <motion.g key={node.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <circle
                cx={node.x}
                cy={node.y + 20}
                r={18}
                fill={fill}
                stroke={stroke}
                strokeWidth={2}
              />
              <text
                x={node.x}
                y={node.y + 20}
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
      
      <div className="absolute bottom-3 left-4 flex gap-4 text-[10px] font-medium text-slate-500">
        {!isCloned ? (
          <>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]"></div> Current</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]"></div> Neighbor</div>
            <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#e2e8f0] border border-[#94a3b8]"></div> Cloned</div>
          </>
        ) : (
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-[#10b981]"></div> Cloned Node</div>
        )}
      </div>
    </div>
  );
};

const StateView = ({ oldToNew, callStack, explanation }: { oldToNew: Record<number, number>, callStack: string[], explanation: string }) => {
  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
          Explanation
        </h3>
        <p className="text-slate-600 text-sm leading-relaxed min-h-[60px]">{explanation}</p>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          oldToNew Map
        </h3>
        <div className="flex flex-wrap gap-2 min-h-[32px]">
          {Object.keys(oldToNew).length === 0 ? (
            <span className="text-slate-400 text-sm italic">Empty</span>
          ) : (
            Object.entries(oldToNew).map(([key, val]) => (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={key} 
                className="flex items-center bg-emerald-50 rounded-md px-2.5 py-1 border border-emerald-100"
              >
                <span className="font-mono text-xs text-slate-600">Node {key}</span>
                <span className="mx-2 text-emerald-400">→</span>
                <span className="font-mono text-xs text-emerald-700 font-bold">Clone {val}</span>
              </motion.div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col min-h-[200px]">
        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          Call Stack
        </h3>
        <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 pr-2">
          {callStack.length === 0 ? (
            <span className="text-slate-400 text-sm italic">Empty</span>
          ) : (
            <AnimatePresence>
              {[...callStack].reverse().map((call, idx) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  key={`${call}-${callStack.length - idx}`} 
                  className={`font-mono text-xs px-3 py-2 rounded-md border ${idx === 0 ? 'bg-amber-50 border-amber-200 text-amber-800 font-bold shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                >
                  {call}
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
};

export default function CloneGraph() {
  const [selectedCaseId, setSelectedCaseId] = useState(TEST_CASES[0].id);
  const selectedCase = TEST_CASES.find(tc => tc.id === selectedCaseId) || TEST_CASES[0];
  const originalGraph = selectedCase.graph;
  
  const steps = useRef(generateSteps(originalGraph)).current;
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Regenerate steps when case changes
  useEffect(() => {
    const newSteps = generateSteps(originalGraph);
    steps.length = 0;
    steps.push(...newSteps);
    setCurrentStepIdx(0);
    setIsPlaying(false);
  }, [selectedCaseId, steps, originalGraph]);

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
      }, 1500);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, steps.length]);

  const clonedGraphNodes = originalGraph.nodes.filter(n => currentStep.clonedNodes.includes(n.id));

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
              adjacencyList: selectedCase.graph.adjList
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
          <Panel defaultSize={33} minSize={20}>
            <div className="flex flex-col gap-6 h-full min-h-0">
              <GraphView 
                nodes={originalGraph.nodes} 
                edges={originalGraph.edges} 
                currentOriginalNode={currentStep.currentOriginalNode}
                currentNeighbor={currentStep.currentNeighbor}
                isCloned={false}
                oldToNew={currentStep.oldToNew}
                originalGraph={originalGraph}
              />
              <GraphView 
                nodes={clonedGraphNodes} 
                edges={currentStep.clonedEdges} 
                isCloned={true}
                originalGraph={originalGraph}
              />
            </div>
          </Panel>
          <ResizeHandle />
          <Panel defaultSize={34} minSize={20}>
            <StateView 
              oldToNew={currentStep.oldToNew} 
              callStack={currentStep.callStack} 
              explanation={currentStep.explanation} 
            />
          </Panel>
        </PanelGroup>
      </div>

      <div className="flex-1 grid grid-cols-1 gap-6 min-h-0 lg:hidden overflow-y-auto">
        <div className="h-[400px] min-h-0">
          <CodeView activeLine={currentStep.line} />
        </div>
        <div className="flex flex-col gap-6 h-[600px] min-h-0">
          <GraphView 
            nodes={originalGraph.nodes} 
            edges={originalGraph.edges} 
            currentOriginalNode={currentStep.currentOriginalNode}
            currentNeighbor={currentStep.currentNeighbor}
            isCloned={false}
            oldToNew={currentStep.oldToNew}
            originalGraph={originalGraph}
          />
          <GraphView 
            nodes={clonedGraphNodes} 
            edges={currentStep.clonedEdges} 
            isCloned={true}
            originalGraph={originalGraph}
          />
        </div>
        <div className="h-[600px] min-h-0">
          <StateView 
            oldToNew={currentStep.oldToNew} 
            callStack={currentStep.callStack} 
            explanation={currentStep.explanation} 
          />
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
