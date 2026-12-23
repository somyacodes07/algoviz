import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { buildCallTree } from '../utils/callTree';
import type { Timeline } from '../../types';

export default function CallTreePanel({
  timeline,
  index,
  seek,
}: {
  timeline: Timeline;
  index: number;
  seek: (step: number) => void;
}) {
  const { calls: allCalls, active } = useMemo(() => buildCallTree(timeline), [timeline]);
  const current = active[index];
  const calls = useMemo(() => allCalls.filter((call) => call.start <= index), [allCalls, index]);
  const viewport = useRef<HTMLDivElement>(null);
  const layout = useMemo(() => {
    const outline = allCalls.length > 40 || allCalls.some((c) => c.depth > 8);
    let leaves = 0;
    const x = new Array<number>(calls.length);
    for (let i = calls.length - 1; i >= 0; i--) {
      const children = calls[i].children.filter((child) => child < calls.length);
      x[i] = children.length ? (x[children[0]] + x[children.at(-1)!]) / 2 : leaves++;
    }
    return {
      outline,
      width: leaves * 116,
      points: calls.map((c, i) => ({ x: (leaves - 1 - x[i]) * 116 + 58, y: c.depth * 73 + 30 })),
    };
  }, [calls, allCalls]);
  useLayoutEffect(() => {
    const box = viewport.current;
    const node = box?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!box || !node) return;
    const a = box.getBoundingClientRect(),
      b = node.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right)
      box.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
    if (b.top < a.top || b.bottom > a.bottom)
      box.scrollTop += b.top - a.top - (a.height - b.height) / 2;
  }, [current, layout]);
  if (!calls.length || index < 0)
    return <p className="p-3 text-sm">Run a program to see its calls.</p>;
  const { outline, width, points } = layout;
  return (
    <div className="call-view">
      <p className="truncate text-xs font-semibold">
        Select a call to jump · Depth {(calls[current]?.depth ?? 0) + 1}
      </p>
      <div ref={viewport} className="min-h-0 flex-1 overflow-auto custom-scrollbar">
        <div
          className="relative mx-auto"
          style={outline ? {} : { width, height: Math.max(...points.map((p) => p.y)) + 38 }}
        >
          {!outline && (
            <svg className="absolute inset-0" width="100%" height="100%" aria-hidden="true">
              {calls.map((call, i) => {
                if (call.parent < 0) return null;
                const from = points[call.parent],
                  to = points[i];
                return (
                  <path
                    key={i}
                    d={`M${from.x} ${from.y} V${from.y + 36} H${to.x} V${to.y}`}
                    fill="none"
                    stroke={call.end < index ? '#94a3b8' : 'var(--theme-button-bg)'}
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          )}
          {calls.map((call, i) => {
            const state = i === current ? 'current' : call.end < index ? 'returned' : 'caller';
            const label =
              call.name + (call.detail ? ' · ' + call.detail : '') + ' · Step ' + (call.start + 1);
            return (
              <button
                type="button"
                key={i}
                onClick={() => seek(call.start)}
                title={label}
                aria-current={i === current ? 'step' : undefined}
                className={'call-node ' + state + (outline ? ' outline-node' : '')}
                style={
                  outline
                    ? { marginLeft: Math.min(call.depth, 10) * 12 }
                    : { left: points[i].x - 51, top: points[i].y - 25 }
                }
              >
                <strong className="block truncate">
                  {outline && call.depth > 0 ? '↳ ' : ''}
                  {call.name}
                </strong>
                <span className="block truncate">{call.detail || 'Line ' + call.line}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
