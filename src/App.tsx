import React, { useEffect, useRef, useState } from 'react';
import { Menu, X, Code2, Network, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import RottingOranges from './algorithms/RottingOranges';
import WallsAndGates from './algorithms/WallsAndGates';
import CloneGraph from './algorithms/CloneGraph';
import PacificAtlantic from './algorithms/PacificAtlantic';
import SurroundedRegions from './algorithms/SurroundedRegions';
import CourseSchedule from './algorithms/CourseSchedule';
import CourseScheduleII from './algorithms/CourseScheduleII';
import ValidTree from './algorithms/ValidTree';
import CountComponents from './algorithms/CountComponents';
import NetworkDelayTime from './algorithms/NetworkDelayTime';
import MinCostConnectPoints from './algorithms/MinCostConnectPoints';
import ReconstructItinerary from './algorithms/ReconstructItinerary';
import MaximumBobPoints from './algorithms/MaximumBobPoints';
import ComplexityAnalysisCard from './components/ComplexityAnalysisCard';
import type { MethodComplexity } from './components/ComplexityAnalysisCard';

type AlgorithmItem = {
  id: string;
  number: number;
  title: string;
  difficulty: string;
  component: React.ComponentType;
};

type Category = {
  id: string;
  name: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  algorithms: AlgorithmItem[];
};

type SidebarOrderMap = Record<string, string[]>;

type ComplexityMeta = {
  methods: MethodComplexity[];
};

const SIDEBAR_ORDER_STORAGE_KEY = 'leetcode-visualizer.sidebar-order.v1';

const initialCategories: Category[] = [
  {
    id: 'graph',
    name: 'Graph',
    icon: Network,
    algorithms: [
      { id: 'lc-130', number: 130, title: 'Surrounded Regions', difficulty: 'Medium', component: SurroundedRegions },
      { id: 'lc-133', number: 133, title: 'Clone Graph', difficulty: 'Medium', component: CloneGraph },
      { id: 'lc-207', number: 207, title: 'Course Schedule', difficulty: 'Medium', component: CourseSchedule },
      { id: 'lc-210', number: 210, title: 'Course Schedule II', difficulty: 'Medium', component: CourseScheduleII },
      { id: 'lc-261', number: 261, title: 'Graph Valid Tree', difficulty: 'Medium', component: ValidTree },
      { id: 'lc-286', number: 286, title: 'Walls and Gates', difficulty: 'Medium', component: WallsAndGates },
      { id: 'lc-323', number: 323, title: 'Number of Connected Components', difficulty: 'Medium', component: CountComponents },
      { id: 'lc-417', number: 417, title: 'Pacific Atlantic', difficulty: 'Medium', component: PacificAtlantic },
      { id: 'lc-994', number: 994, title: 'Rotting Oranges', difficulty: 'Medium', component: RottingOranges },
    ]
  },
  {
    id: 'advanced-graph',
    name: 'Advanced Graph',
    icon: Network,
    algorithms: [
      { id: 'lc-743', number: 743, title: 'Network Delay Time', difficulty: 'Medium', component: NetworkDelayTime },
      { id: 'lc-332', number: 332, title: 'Reconstruct Itinerary', difficulty: 'Hard', component: ReconstructItinerary },
      { id: 'lc-1584', number: 1584, title: 'Min Cost to Connect All Points', difficulty: 'Medium', component: MinCostConnectPoints },
    ]
  },
  {
    id: 'backtracking',
    name: 'Backtracking',
    icon: Code2,
    algorithms: [
      { id: 'lc-2212', number: 2212, title: 'Maximum Points in an Archery Competition', difficulty: 'Medium', component: MaximumBobPoints }
    ]
  }
];

const complexityByAlgoId: Record<string, ComplexityMeta> = {
  'lc-130': {
    methods: [
      {
        name: 'DFS From Borders',
        timeLatex: 'O(mn)',
        spaceLatex: 'O(mn)',
        timeDetails: [
          'Phase 1 runs DFS only from border $O$ cells; each cell can be marked at most once across all DFS calls.',
          'Phase 2 scans the whole board once to flip inner $O$ and restore temporary marks, adding another linear pass.',
          'So the total remains linear in grid size: $O(mn)$. '
        ]
      }
    ]
  },
  'lc-133': {
    methods: [
      {
        name: 'DFS + Hash Map',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V)',
        timeDetails: [
          'Each original node triggers clone creation once because the hash map prevents duplicate cloning.',
          'Neighbor iteration across DFS covers every edge relation once in traversal accounting.',
          'Node work + edge work gives $O(V+E)$ total time.'
        ]
      }
    ]
  },
  'lc-207': {
    methods: [
      {
        name: 'Method 1: DFS Cycle Detection',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Building adjacency from prerequisites costs $O(E)$.',
          'DFS with states (unvisited/visiting/done) visits each course once and explores each dependency edge once.',
          'Therefore overall runtime is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 2: Kahn BFS',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Graph + indegree construction from prerequisites is $O(E)$.',
          'Each node can enter/leave the queue at most once; each edge causes one indegree decrement.',
          'Total processing remains $O(V+E)$. '
        ]
      }
    ]
  },
  'lc-210': {
    methods: [
      {
        name: 'Method 1: DFS Postorder',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Constructing adjacency list is $O(E)$.',
          'DFS traverses each course once and each edge once; push-to-order happens once per node.',
          'Combined time is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 2: Kahn BFS',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Indegree and adjacency initialization is $O(E)$.',
          'BFS topological process dequeues each node once and processes outgoing edges once.',
          'Hence total runtime is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 3: Layered BFS Variant',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Layer grouping changes output style but not counting: node operations are still once per node.',
          'All indegree updates still correspond one-to-one with graph edges.',
          'So complexity is still $O(V+E)$. '
        ]
      }
    ]
  },
  'lc-261': {
    methods: [
      {
        name: 'Method 1: DFS',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Undirected adjacency build from edge list costs $O(E)$.',
          'DFS touches each node once and scans each undirected edge through adjacency iteration.',
          'Total runtime is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 2: BFS',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Queue traversal enqueues each node at most once thanks to visited checks.',
          'Neighbor loops across all dequeues account for edge-level work $O(E)$.',
          'So BFS total is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 3: Union-Find',
        timeLatex: 'O(E\\,\\alpha(V))',
        spaceLatex: 'O(V)',
        timeDetails: [
          'Each edge performs up to two finds and one union attempt.',
          'With path compression + union by rank, each operation is amortized $\\alpha(V)$.',
          'Across all edges, time is $O(E\\,\\alpha(V))$. '
        ]
      }
    ]
  },
  'lc-286': {
    methods: [
      {
        name: 'Multi-source BFS',
        timeLatex: 'O(mn)',
        spaceLatex: 'O(mn)',
        timeDetails: [
          'Initialization scans the grid once and seeds all gates into the queue.',
          'Each valid room can be visited/updated once at its shortest distance frontier.',
          'Total work across scan + BFS is $O(mn)$. '
        ]
      }
    ]
  },
  'lc-323': {
    methods: [
      {
        name: 'Method 1: DFS Components',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Build adjacency in $O(E)$ from the edge list.',
          'Each DFS start corresponds to a new component, but node visits never repeat.',
          'Total node+edge processing is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 2: BFS Components',
        timeLatex: 'O(V+E)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'For each unvisited node, BFS explores exactly its connected component.',
          'Across all component BFS runs, each node and edge contributes once overall.',
          'Hence runtime is $O(V+E)$. '
        ]
      },
      {
        name: 'Method 3: Union-Find',
        timeLatex: 'O(E\\,\\alpha(V))',
        spaceLatex: 'O(V)',
        timeDetails: [
          'Each edge triggers find/union operations on endpoints.',
          'Amortized cost per op is $\\alpha(V)$ with compressed parent chains.',
          'So processing all edges costs $O(E\\,\\alpha(V))$. '
        ]
      }
    ]
  },
  'lc-332': {
    methods: [
      {
        name: 'DFS + Backtracking (Lexical)',
        timeLatex: 'O(E\\log E + E!)',
        spaceLatex: 'O(E)',
        timeDetails: [
          'Sorting tickets for lexical order is $O(E\\log E)$.',
          'DFS explores candidate choices and may backtrack across permutations in worst-case, leading to factorial branching.',
          'Path storage, recursion stack, and mutable adjacency use linear space in edge count.'
        ]
      },
      {
        name: 'Hierholzer (Recursive)',
        timeLatex: 'O(E\\log E)',
        spaceLatex: 'O(E)',
        timeDetails: [
          'Sort tickets once and build adjacency in reverse lexical order for O(1) pop from tail.',
          'Each ticket (edge) is popped exactly once during DFS; each node is appended on unwind.',
          'Final reverse of result is linear, so overall dominated by sorting: $O(E\\log E)$.'
        ]
      },
      {
        name: 'Hierholzer (Iteration)',
        timeLatex: 'O(E\\log E)',
        spaceLatex: 'O(E)',
        timeDetails: [
          'Same graph construction as recursive Hierholzer: reverse-sorted adjacency for lexical pop.',
          'Use explicit stack to simulate DFS; each edge is consumed once and each node is appended once.',
          'Reverse postorder result to obtain final itinerary.'
        ]
      }
    ]
  },
  'lc-417': {
    methods: [
      {
        name: 'Dual DFS Reachability',
        timeLatex: 'O(mn)',
        spaceLatex: 'O(mn)',
        timeDetails: [
          'Run DFS/BFS from Pacific borders to mark reachable cells, then similarly from Atlantic borders.',
          'Each traversal set marks each cell at most once; final intersection scan is linear.',
          'Overall complexity is $O(mn)$. '
        ]
      }
    ]
  },
  'lc-743': {
    methods: [
      {
        name: 'Dijkstra + Min Heap',
        timeLatex: 'O((V+E)\\log V)',
        spaceLatex: 'O(V+E)',
        timeDetails: [
          'Building adjacency from the input edge list costs $O(E)$.',
          'Each effective relax operation interacts with the heap, and each pop/push costs $\\log V$.',
          'Combining node extraction and edge relaxations gives $O((V+E)\\log V)$. '
        ]
      }
    ]
  },
  'lc-994': {
    methods: [
      {
        name: 'Multi-source BFS',
        timeLatex: 'O(mn)',
        spaceLatex: 'O(mn)',
        timeDetails: [
          'Initial matrix scan costs $O(mn)$ and identifies all initial rotten sources plus fresh count.',
          'During BFS layers, each orange can turn rotten once and be queued once.',
          'So total traversal work stays linear in grid size: $O(mn)$. '
        ]
      }
    ]
  },
  'lc-1584': {
    methods: [
      {
        name: 'Method 2: Prim (Heap + Full Graph)',
        timeLatex: 'O(n^2\\log n)',
        spaceLatex: 'O(n^2)',
        timeDetails: [
          'Complete-graph construction computes all pair Manhattan distances, costing $O(n^2)$.',
          'Prim expansion keeps candidate edges in a heap, with push/pop cost $\\log n$.',
          'Dense candidate processing dominates, so total time is $O(n^2\\log n)$. '
        ]
      },
      {
        name: 'Method 3: Prim (Optimal)',
        timeLatex: 'O(n^2)',
        spaceLatex: 'O(n)',
        timeDetails: [
          'Each round linearly scans all nodes to choose the next minimum key node ($O(n)$).',
          'Then it linearly relaxes distances to the remaining nodes ($O(n)$).',
          'Repeating for $n$ rounds yields $O(n^2)$ total. '
        ]
      }
    ]
  },
  'lc-2212': {
    methods: [
      {
        name: 'DFS + Backtracking (2^12 states)',
        timeLatex: 'O(2^{12})',
        spaceLatex: 'O(12)',
        timeDetails: [
          'Each score zone (0..11) has two choices: skip it, or spend $alice[i]+1$ arrows to win it if affordable.',
          'So the decision tree has at most $2^{12}$ branches, and each leaf does only constant-size update/copy work.',
          'The recursion depth is fixed to 12, so stack usage is linear in zone count: $O(12)$. '
        ]
      }
    ]
  }
};

const subtitleByAlgoId: Record<string, string> = {
  'lc-130': 'Flip all O regions fully surrounded by X. Mark border-connected O cells as safe first, then flip the remaining O cells.',
  'lc-133': 'Clone an undirected graph that may contain cycles. Use a map from original node to cloned node to avoid duplicates and infinite recursion.',
  'lc-207': 'Decide whether all courses can be finished. This is equivalent to checking whether the prerequisite graph contains a cycle.',
  'lc-210': 'Return one valid course order if possible. This is a topological ordering problem; if a cycle exists, return an empty list.',
  'lc-261': 'Check whether an undirected graph is a valid tree. It must be connected and acyclic at the same time.',
  'lc-286': 'Run multi-source BFS from all gates (0) and fill each room with its shortest distance to a gate; walls and unreachable rooms stay unchanged.',
  'lc-323': 'Count connected components in an undirected graph. Each new DFS/BFS start (or final DSU group) corresponds to one component.',
  'lc-332': 'Use all tickets exactly once from JFK. You can learn both DFS-backtracking and Hierholzer (Euler path) with dry runs.',
  'lc-417': 'Find cells that can flow to both oceans. Reverse the direction: expand from Pacific and Atlantic borders, then take the intersection.',
  'lc-743': 'Find the shortest signal time from the source to every node, then take the maximum of those shortest times (Dijkstra).',
  'lc-994': 'Rot spreads to neighbors layer by layer each minute. Multi-source BFS models this process until all fresh oranges rot or progress stops.',
  'lc-1584': 'Connect all points with minimum total Manhattan distance. This is a Minimum Spanning Tree problem (typically Prim or Kruskal).',
  'lc-2212': 'Bob maximizes his own total points only. For each zone, DFS branches into skip/take (take needs alice[i]+1 arrows), then backtracks to explore all valid allocations.'
};

const applyStoredOrder = (baseCategories: Category[], orderMap: SidebarOrderMap): Category[] => {
  return baseCategories.map((category) => {
    const preferredOrder = orderMap[category.id];
    if (!preferredOrder || preferredOrder.length === 0) {
      return category;
    }

    const byId = new Map(category.algorithms.map((algo) => [algo.id, algo]));
    const preferredSet = new Set(preferredOrder);

    const orderedAlgorithms = preferredOrder
      .map((id) => byId.get(id))
      .filter((algo): algo is AlgorithmItem => Boolean(algo));

    const missingAlgorithms = category.algorithms.filter((algo) => !preferredSet.has(algo.id));

    return {
      ...category,
      algorithms: [...orderedAlgorithms, ...missingAlgorithms]
    };
  });
};

const difficultyStyles: Record<string, string> = {
  Easy: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  Medium: 'bg-amber-100 text-amber-700 border-amber-200',
  Hard: 'bg-rose-100 text-rose-700 border-rose-200'
};

export default function App() {
  const [categories, setCategories] = useState<Category[]>(() => {
    if (typeof window === 'undefined') return initialCategories;

    try {
      const raw = window.localStorage.getItem(SIDEBAR_ORDER_STORAGE_KEY);
      if (!raw) return initialCategories;

      const parsed = JSON.parse(raw) as SidebarOrderMap;
      if (!parsed || typeof parsed !== 'object') return initialCategories;

      return applyStoredOrder(initialCategories, parsed);
    } catch {
      return initialCategories;
    }
  });
  const allAlgorithms = categories.flatMap(c => c.algorithms);
  const [activeAlgo, setActiveAlgo] = useState(allAlgorithms[0].id);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({ graph: true, 'advanced-graph': true, backtracking: true });
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [draggingAlgoId, setDraggingAlgoId] = useState<string | null>(null);
  const resizeStartX = useRef(0);
  const resizeStartWidth = useRef(340);

  const ActiveComponent = allAlgorithms.find(a => a.id === activeAlgo)?.component || RottingOranges;
  const activeComplexity = complexityByAlgoId[activeAlgo];
  const activeSubtitle = subtitleByAlgoId[activeAlgo] || '';

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  useEffect(() => {
    if (!isResizingSidebar) return;

    const onMouseMove = (event: MouseEvent) => {
      const delta = event.clientX - resizeStartX.current;
      const nextWidth = resizeStartWidth.current + delta;
      setSidebarWidth(Math.max(280, Math.min(520, nextWidth)));
    };

    const onMouseUp = () => {
      setIsResizingSidebar(false);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isResizingSidebar]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const orderMap: SidebarOrderMap = {};
    for (const category of categories) {
      orderMap[category.id] = category.algorithms.map((algo) => algo.id);
    }

    window.localStorage.setItem(SIDEBAR_ORDER_STORAGE_KEY, JSON.stringify(orderMap));
  }, [categories]);

  const startResizeSidebar = (event: React.MouseEvent<HTMLDivElement>) => {
    resizeStartX.current = event.clientX;
    resizeStartWidth.current = sidebarWidth;
    setIsResizingSidebar(true);
  };

  const handleDragStart = (algoId: string) => {
    setDraggingAlgoId(algoId);
  };

  const handleDragEnd = () => {
    setDraggingAlgoId(null);
  };

  const handleDropOnAlgo = (categoryId: string, targetAlgoId: string) => {
    if (!draggingAlgoId || draggingAlgoId === targetAlgoId) return;

    setCategories((prev) => prev.map((category) => {
      if (category.id !== categoryId) return category;

      const algorithms = [...category.algorithms];
      const fromIndex = algorithms.findIndex(a => a.id === draggingAlgoId);
      const toIndex = algorithms.findIndex(a => a.id === targetAlgoId);
      if (fromIndex === -1 || toIndex === -1) return category;

      const [dragged] = algorithms.splice(fromIndex, 1);
      algorithms.splice(toIndex, 0, dragged);

      return { ...category, algorithms };
    }));

    setDraggingAlgoId(null);
  };

  return (
    <div className={`flex h-screen bg-slate-100 font-sans overflow-hidden ${isResizingSidebar ? 'select-none' : ''}`}>
      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-20 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-30
        bg-white border-r border-slate-200 shadow-sm
        transform transition-all duration-300 ease-in-out
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:relative lg:translate-x-0
        ${isDesktopSidebarOpen ? 'opacity-100' : 'w-0 border-r-0 opacity-0'}
        flex flex-col overflow-hidden
      `}
      style={{ width: isDesktopSidebarOpen ? sidebarWidth : 0 }}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between whitespace-nowrap overflow-hidden h-[65px]">
          <div className="flex items-center gap-2 text-indigo-600">
            <Code2 size={24} className="shrink-0" />
            <span className="font-bold text-lg tracking-tight text-slate-800">LeetCode Visualizer</span>
          </div>
          <button 
            className="lg:hidden text-slate-400 hover:text-slate-600 shrink-0"
            onClick={() => setIsMobileSidebarOpen(false)}
          >
            <X size={20} />
          </button>
          <button 
            className="hidden lg:block text-slate-400 hover:text-slate-600 shrink-0"
            onClick={() => setIsDesktopSidebarOpen(false)}
            title="Close Sidebar"
          >
            <PanelLeftClose size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-4 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Algorithms
          </div>
          <ul className="space-y-2 px-2">
            {categories.map((category) => {
              const CategoryIcon = category.icon;
              const isExpanded = expandedCategories[category.id];
              
              return (
                <li key={category.id} className="flex flex-col">
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <CategoryIcon size={18} className="text-slate-500" />
                      {category.name}
                    </div>
                    {isExpanded ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                  </button>
                  
                  {isExpanded && (
                    <ul className="mt-1 space-y-1 pl-9 pr-2">
                      {category.algorithms.map((algo) => {
                        const isActive = activeAlgo === algo.id;
                        const difficultyClass = difficultyStyles[algo.difficulty] || difficultyStyles.Medium;

                        return (
                          <li key={algo.id}>
                            <button
                              draggable
                              onDragStart={() => handleDragStart(algo.id)}
                              onDragEnd={handleDragEnd}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => handleDropOnAlgo(category.id, algo.id)}
                              onClick={() => {
                                setActiveAlgo(algo.id);
                                setIsMobileSidebarOpen(false);
                              }}
                              className={`
                                w-full px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-grab active:cursor-grabbing
                                ${isActive 
                                  ? 'bg-indigo-50 text-indigo-700' 
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                                ${draggingAlgoId === algo.id ? 'opacity-50' : ''}
                              `}
                              title="Drag to reorder"
                            >
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold leading-tight">{algo.number}. {algo.title}</span>
                                <span className="text-slate-400 text-xs">-</span>
                                <span className={`px-1.5 py-0.5 rounded border text-xs font-semibold ${difficultyClass}`}>
                                  {algo.difficulty}
                                </span>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        {isDesktopSidebarOpen && (
          <div
            className="hidden lg:block absolute top-0 right-0 h-full w-1.5 cursor-col-resize hover:bg-indigo-200/80 active:bg-indigo-300"
            onMouseDown={startResizeSidebar}
            title="Resize Sidebar"
          />
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between gap-4 shrink-0 h-[65px]">
          <div className="flex items-center gap-4 min-w-0">
          <button 
            className="text-slate-500 hover:text-slate-700 lg:hidden"
            onClick={() => setIsMobileSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>
          {!isDesktopSidebarOpen && (
            <button 
              className="hidden lg:block text-slate-500 hover:text-slate-700"
              onClick={() => setIsDesktopSidebarOpen(true)}
              title="Open Sidebar"
            >
              <PanelLeftOpen size={24} />
            </button>
          )}
          <span className="font-bold text-slate-800 lg:hidden">LeetCode Visualizer</span>
          <div className="hidden lg:flex items-center gap-2 text-slate-600 font-medium">
            {(() => {
              const active = allAlgorithms.find(a => a.id === activeAlgo);
              return active ? `${active.number}. ${active.title}` : '';
            })()}
            {activeSubtitle && (
              <div className="relative group">
                <button
                  type="button"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 text-[11px] text-slate-500 hover:text-slate-700 hover:border-slate-400"
                  aria-label={activeSubtitle}
                >
                  i
                </button>
                <div className="hidden group-hover:block absolute left-1/2 -translate-x-1/2 top-full mt-2 z-40 w-96 max-w-[80vw] rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 shadow-lg">
                  {activeSubtitle}
                </div>
              </div>
            )}
          </div>
          </div>

          {activeComplexity && (
            <div className="hidden xl:block min-w-0">
              <ComplexityAnalysisCard
                className="mb-0"
                usePopover
                methods={activeComplexity.methods}
              />
            </div>
          )}
        </header>

        {/* Algorithm Visualization Area */}
        <div className="flex-1 overflow-hidden px-2 py-3 md:px-3 md:py-4">
          <div className="w-full h-full flex flex-col min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden">
              <ActiveComponent />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
