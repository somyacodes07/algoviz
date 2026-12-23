import type { AppLanguage } from './routes';

export const languages = {
  javascript: { label: 'JavaScript', file: 'index.js', color: '#facc15', accent: 'saffron' },
  java: { label: 'Java 21', file: 'Main.java', color: '#be123c', accent: 'crimson' },
  'c++': { label: 'C++', file: 'main.cpp', color: '#2563eb', accent: 'blue' },
  python: { label: 'Python', file: 'main.py', color: '#047857', accent: 'emerald' },
} as const;
export const languageIds = Object.keys(languages) as AppLanguage[];
export type Accent = (typeof languages)[AppLanguage]['accent'];
