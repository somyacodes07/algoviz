import React, { useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import type { AppLanguage } from '../routes';

export default function ProgramInput({language, line, value, close, run, localCpp}: {
  language: AppLanguage; line: number; value: string; close: () => void;
  run: (value: string) => void; localCpp: boolean;
}) {
  const [text, setText] = useState(value);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector('textarea')?.focus();
    return () => el.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby="input-title" className="program-input" onCancel={close}
    onClick={e => { if (e.target === dialog.current) close(); }}>
    <form className="flex flex-col gap-3 p-4" onSubmit={e => {e.preventDefault(); run(text);}}>
      <div className="flex items-center justify-between">
        <h2 id="input-title" className="font-black">Standard input</h2>
        <button type="button" aria-label="Close input" onClick={close}><X size={18}/></button>
      </div>
      <label htmlFor="program-stdin" className="text-xs">
        {line > 0 && <strong>Line {line} · </strong>}
        {language === 'javascript' ? 'One line per prompt() or readline().' : language === 'python' ? 'One line per input() call.' : 'Enter all values before running.'}
      </label>
      <textarea id="program-stdin" aria-label="Standard input" spellCheck={false} rows={5} value={text}
        onChange={e => setText(e.target.value)} onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(text); }
        }} placeholder="Type or paste input" className="resize-none p-2 text-sm font-mono bg-transparent border-2 border-slate-400"/>
      <p className="text-xs">{language === 'java' || language === 'c++' ?
        localCpp ? 'If local compilation fails to start, Godbolt receives code and input.' : 'Run sends code and input to Godbolt.' :
        'Runs locally in this browser.'} Input stays available until you switch programs.</p>
      <div className="flex items-center justify-end gap-4">
        <button type="button" className="text-xs font-bold" onClick={close}>Cancel</button>
        <button className="theme-accent-button flex items-center gap-2 px-4 py-2 border-2 border-slate-900 text-xs font-black">
          <Play size={13} fill="currentColor"/>{text ? 'Run' : 'Run without input'}
        </button>
      </div>
    </form>
  </dialog>;
}
