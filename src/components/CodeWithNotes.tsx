import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, StickyNote } from 'lucide-react';

type NotesState = {
  blockNote: string;
  lineNotes: Record<string, string>;
};

type CodeWithNotesProps = {
  codeLines: string[];
  activeLine: number;
  noteScope: string;
  renderHighlightedLine: (line: string) => string;
  fileLabel?: string;
};

const emptyNotes: NotesState = {
  blockNote: '',
  lineNotes: {}
};

const storageKey = (scope: string) => `leetcode-visualizer.notes.v1:${scope}`;

export default function CodeWithNotes({
  codeLines,
  activeLine,
  noteScope,
  renderHighlightedLine,
  fileLabel = 'solution.py'
}: CodeWithNotesProps) {
  const [notes, setNotes] = useState<NotesState>(emptyNotes);
  const [blockOpen, setBlockOpen] = useState(false);
  const [openLines, setOpenLines] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(noteScope));
      if (!raw) {
        setNotes(emptyNotes);
        return;
      }
      const parsed = JSON.parse(raw) as NotesState;
      setNotes({
        blockNote: parsed.blockNote || '',
        lineNotes: parsed.lineNotes || {}
      });
    } catch {
      setNotes(emptyNotes);
    }
  }, [noteScope]);

  useEffect(() => {
    if (!activeLineRef.current || !containerRef.current) return;
    const container = containerRef.current;
    const element = activeLineRef.current;
    const topPos = element.offsetTop - container.offsetTop;
    container.scrollTo({
      top: topPos - container.clientHeight / 2 + element.clientHeight / 2,
      behavior: 'smooth'
    });
  }, [activeLine]);

  const persist = (next: NotesState) => {
    setNotes(next);
    try {
      window.localStorage.setItem(storageKey(noteScope), JSON.stringify(next));
    } catch {
      // Ignore storage failures silently.
    }
  };

  const setLineNote = (line: number, value: string) => {
    const lineKey = String(line);
    const nextLineNotes = { ...notes.lineNotes, [lineKey]: value };
    if (value.trim() === '') {
      delete nextLineNotes[lineKey];
    }
    persist({ ...notes, lineNotes: nextLineNotes });
  };

  const toggleLineOpen = (line: number) => {
    const lineKey = String(line);
    setOpenLines((prev) => ({ ...prev, [lineKey]: !prev[lineKey] }));
  };

  const lineNotesCount = useMemo(() => Object.keys(notes.lineNotes).length, [notes.lineNotes]);

  return (
    <div className="bg-[#0d1117] text-[#c9d1d9] font-mono text-sm py-4 rounded-xl shadow-lg h-full border border-slate-700 flex flex-col min-h-0">
      <div className="px-4 pb-2 mb-2 border-b border-slate-800 flex items-center gap-2 shrink-0">
        <div className="w-3 h-3 rounded-full bg-red-500"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div className="w-3 h-3 rounded-full bg-green-500"></div>
        <span className="ml-2 text-xs text-slate-500 font-sans">{fileLabel}</span>
      </div>

      <div className="px-3 pb-3 border-b border-slate-800 shrink-0">
        <button
          onClick={() => setBlockOpen((v) => !v)}
          className="w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            <StickyNote size={14} />
            Code Notes ({lineNotesCount})
          </span>
          {blockOpen ? <ChevronDown size={14} className="text-slate-400" /> : <ChevronRight size={14} className="text-slate-400" />}
        </button>

        {blockOpen && (
          <div className="mt-2">
            <label className="text-[11px] text-slate-400 block mb-1">Code Block Note</label>
            <textarea
              value={notes.blockNote}
              onChange={(e) => persist({ ...notes, blockNote: e.target.value })}
              placeholder="Write your own note for this solution block..."
              className="w-full min-h-20 rounded-md bg-slate-900 border border-slate-700 text-slate-200 text-xs p-2 outline-none focus:border-indigo-400 resize-y"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto" ref={containerRef}>
        <div className="pb-4 w-max min-w-full">
          {codeLines.map((line, idx) => {
            const lineNum = idx + 1;
            const isActive = activeLine === lineNum;
            const lineKey = String(lineNum);
            const noteValue = notes.lineNotes[lineKey] || '';
            const isOpen = openLines[lineKey] || false;
            const highlightedLine = renderHighlightedLine(line);

            return (
              <div key={lineNum} className="w-full">
                <div
                  ref={isActive ? activeLineRef : null}
                  className={`flex items-start gap-2 px-2 py-0.5 w-full ${isActive ? 'bg-[#1f6feb]/20 border-l-2 border-[#58a6ff]' : 'border-l-2 border-transparent hover:bg-slate-800/30'}`}
                >
                  <span className="w-8 text-right mr-2 text-[#484f58] select-none text-xs leading-5 shrink-0">{lineNum}</span>
                  <pre className="m-0 p-0 leading-5 whitespace-pre text-[13px] flex-1" dangerouslySetInnerHTML={{ __html: highlightedLine }}></pre>
                  <button
                    onClick={() => toggleLineOpen(lineNum)}
                    className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded text-[10px] border ${noteValue ? 'bg-amber-100/20 text-amber-300 border-amber-500/40' : 'text-slate-400 border-slate-700 hover:text-slate-200 hover:border-slate-500'}`}
                    title="Add note for this line"
                  >
                    note
                  </button>
                </div>

                {isOpen && (
                  <div className="ml-10 mr-2 mb-1 mt-1 rounded-md border border-slate-700 bg-slate-900 p-2">
                    <div className="text-[11px] text-slate-400 mb-1">Line {lineNum} Note</div>
                    <textarea
                      value={noteValue}
                      onChange={(e) => setLineNote(lineNum, e.target.value)}
                      placeholder="Write note for this line..."
                      className="w-full min-h-16 rounded-md bg-slate-950 border border-slate-700 text-slate-200 text-xs p-2 outline-none focus:border-indigo-400 resize-y"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
