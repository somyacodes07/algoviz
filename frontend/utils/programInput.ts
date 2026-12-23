import type { AppLanguage } from '../routes';

const reads = {
  javascript: /\b(?:prompt|readline)\s*\(/,
  java: /\bSystem\s*\.\s*(?:in\b|console\s*\()/,
  'c++': /\b(?:w?cin\b|(?:scanf|getchar|fgets|gets|fscanf)\s*\()/,
  python: /\b(?:input\s*\(|(?:sys\s*\.\s*)?stdin\b)/,
};

// Ignore sample code in comments and strings. The user can always run with
// empty input, for example when a read is inside a branch that won't execute.
export function inputLine(code: string, language: AppLanguage) {
  const tokens = language === 'python'
    ? /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#.*/g
    : /\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g;
  const text = code.replace(tokens, value => value.replace(/[^\n]/g, ' '));
  const index = text.search(reads[language]);
  return index < 0 ? 0 : text.slice(0, index).split('\n').length;
}
