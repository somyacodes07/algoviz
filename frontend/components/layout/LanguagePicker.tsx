import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { languageIds, languages } from '../../languages';
import type { AppLanguage } from '../../routes';

export default function LanguagePicker({ language, select }: {
  language: AppLanguage; select: (id: AppLanguage, origin: DOMRect) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = languages[language];
  const focus = (index: number) => {
    const items = root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    if (items?.length) items[(index + items.length) % items.length].focus();
  };
  useEffect(() => {
    if (!open) return;
    focus(languageIds.indexOf(language));
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open, language]);

  return <div ref={root} className="language-menu relative" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
  }} onKeyDown={e => {
    if (e.key === 'Escape' && open) { setOpen(false); trigger.current?.focus(); return; }
    const index = languageIds.indexOf((e.target as HTMLElement).dataset.language as AppLanguage);
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[e.key];
    if (target !== undefined) {
      e.preventDefault();
      if (!open) setOpen(true);
      else focus(target);
    }
  }}>
    <button ref={trigger} type="button" title="Switch language" aria-label={'Programming language, ' + current.label}
      className="language-picker" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      <i style={{background:current.color}}/>{current.label}<ChevronDown size={13}/>
    </button>
    {open && <div role="menu" aria-label="Programming language" className="language-options">
      {languageIds.map(id => <button key={id} type="button" role="menuitemradio" tabIndex={-1}
        aria-checked={language === id} data-language={id}
        onClick={event => {
          const origin = event.currentTarget.getBoundingClientRect();
          setOpen(false);
          trigger.current?.focus();
          if (language !== id) select(id, origin);
        }}>
        <i style={{background:languages[id].color}}/>{languages[id].label}
        {language === id && <Check size={15}/>}
      </button>)}
    </div>}
  </div>;
}
