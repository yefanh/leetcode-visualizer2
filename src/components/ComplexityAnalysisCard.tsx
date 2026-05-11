import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { InlineMath } from 'react-katex';

export type MethodComplexity = {
  name: string;
  timeLatex: string;
  spaceLatex: string;
  timeDetails: string[];
};

type ComplexityAnalysisCardProps = {
  methods: MethodComplexity[];
  className?: string;
  usePopover?: boolean;
};

export default function ComplexityAnalysisCard({
  methods,
  className,
  usePopover = false
}: ComplexityAnalysisCardProps) {
  const [expanded, setExpanded] = useState(false);

  const summary = useMemo(() => methods.map((m) => `${m.name}`).join(' | '), [methods]);

  const hasExpandedContent = methods.some((m) => m.timeDetails.length > 0);

  const renderTextWithMath = (text: string) => {
    const chunks: React.ReactNode[] = [];
    const re = /\$(.+?)\$/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let idx = 0;

    while ((match = re.exec(text)) !== null) {
      if (match.index > last) {
        chunks.push(<span key={`t-${idx++}`}>{text.slice(last, match.index)}</span>);
      }
      chunks.push(<InlineMath key={`m-${idx++}`} math={match[1]} />);
      last = re.lastIndex;
    }

    if (last < text.length) {
      chunks.push(<span key={`t-${idx++}`}>{text.slice(last)}</span>);
    }

    return chunks;
  };

  const panel = (
    <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-2 text-xs text-slate-600 space-y-1">
      <div className="space-y-2">
        {methods.map((method, idx) => (
          <div key={idx} className="rounded border border-slate-200 bg-white p-2">
            <div className="font-semibold text-slate-800">{method.name}</div>
            {method.timeDetails.length > 0 && (
              <div className="mt-1.5 space-y-0.5">
                {method.timeDetails.map((line, lineIdx) => (
                  <p key={lineIdx}>{renderTextWithMath(line)}</p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className={`relative rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm ${className ?? 'mb-3'}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 min-w-0" title={summary}>
          {methods.map((method, idx) => (
            <span key={idx} className="font-semibold text-slate-700">
              {method.name}: T <span className="text-indigo-600"><InlineMath math={method.timeLatex} /></span>, S <span className="text-indigo-600"><InlineMath math={method.spaceLatex} /></span>
            </span>
          ))}
        </div>

        {hasExpandedContent && (
          <button
            onClick={() => setExpanded((prev) => !prev)}
            className="shrink-0 text-slate-500 hover:text-slate-700"
            aria-label={expanded ? 'Hide complexity explanation' : 'Show complexity explanation'}
            aria-expanded={expanded}
            title={expanded ? 'Hide explanation' : 'Show explanation'}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        )}
      </div>

      {hasExpandedContent && (
        expanded && (
          usePopover
            ? <div className="absolute right-0 top-full z-40 mt-2 w-[min(680px,92vw)]">{panel}</div>
            : panel
        )
      )}
    </div>
  );
}
