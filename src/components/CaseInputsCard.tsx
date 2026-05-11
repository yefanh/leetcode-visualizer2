import React, { useMemo, useRef, useState } from 'react';

type CaseInputsCardProps = {
  title?: string;
  data: Record<string, unknown>;
  className?: string;
};

export default function CaseInputsCard({ title = 'Case Inputs', data, className = '' }: CaseInputsCardProps) {
  const oneLine = useMemo(() => JSON.stringify(data), [data]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;

    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft
    };
    setIsDragging(true);
    el.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const drag = dragStateRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    el.scrollLeft = drag.startScrollLeft - deltaX;
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const drag = dragStateRef.current;
    if (!el || !drag || drag.pointerId !== event.pointerId) return;

    dragStateRef.current = null;
    setIsDragging(false);
    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="h-9 min-w-0 w-full rounded-lg border border-slate-200 bg-white/95 px-2.5 text-xs text-slate-700 font-mono flex items-center">
        <span className="font-semibold text-slate-800 font-sans mr-1 shrink-0">{title}:</span>
        <div
          ref={scrollRef}
          className={`no-scrollbar min-w-0 flex-1 overflow-x-auto whitespace-nowrap ${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
          title="Drag horizontally or scroll to view full inputs"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {oneLine}
        </div>
      </div>
    </div>
  );
}
