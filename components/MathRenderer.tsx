'use client';

import React from 'react';

export interface MathButtonItem {
  label: string;
  insert: string;
  title: string;
}

export const MATH_TOOLBAR_BUTTONS: MathButtonItem[] = [
  { label: '√x', insert: '\\sqrt{}', title: 'Квадратный корень' },
  { label: 'ⁿ√x', insert: '\\sqrt[3]{}', title: 'Корень n-й степени' },
  { label: 'x²', insert: '^2', title: 'Квадрат' },
  { label: 'xⁿ', insert: '^{}', title: 'Любая степень' },
  { label: 'xₙ', insert: '_{}', title: 'Нижний индекс' },
  { label: 'a/b', insert: '\\frac{}{}', title: 'Дробь' },
  { label: '±', insert: '\\pm ', title: 'Плюс-минус' },
  { label: '·', insert: '\\cdot ', title: 'Умножение' },
  { label: '≤', insert: '\\le ', title: 'Меньше или равно' },
  { label: '≥', insert: '\\ge ', title: 'Больше или равно' },
  { label: '≠', insert: '\\neq ', title: 'Не равно' },
  { label: 'π', insert: '\\pi ', title: 'Пи' },
  { label: '°', insert: '^\\circ', title: 'Градус' },
  { label: '∞', insert: '\\infty ', title: 'Бесконечность' },
  { label: '∠', insert: '\\angle ', title: 'Угол' },
  { label: '△', insert: '\\triangle ', title: 'Треугольник' },
];

const SYMBOL_MAP: Record<string, string> = {
  '\\pm': '±',
  '\\cdot': '·',
  '\\times': '×',
  '\\div': '÷',
  '\\le': '≤',
  '\\ge': '≥',
  '\\neq': '≠',
  '\\approx': '≈',
  '\\pi': 'π',
  '\\infty': '∞',
  '\\circ': '°',
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\angle': '∠',
  '\\triangle': '△',
};

function readBraced(str: string, start: number): { content: string; nextIndex: number } {
  if (str[start] !== '{') {
    return { content: str[start] || '', nextIndex: start + 1 };
  }
  let depth = 0;
  let i = start;
  while (i < str.length) {
    if (str[i] === '{') depth++;
    else if (str[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(start + 1, i), nextIndex: i + 1 };
      }
    }
    i++;
  }
  return { content: str.slice(start + 1), nextIndex: str.length };
}

function readBracketed(str: string, start: number): { content: string; nextIndex: number } {
  if (str[start] !== '[') {
    return { content: '', nextIndex: start };
  }
  const end = str.indexOf(']', start + 1);
  if (end === -1) return { content: '', nextIndex: start };
  return { content: str.slice(start + 1, end), nextIndex: end + 1 };
}

function parseMathNodes(input: string, keyPrefix = 'm'): React.ReactNode[] {
  // Поддержка короткой записи sqrt(...) -> \sqrt{...}
  const normalized = input.replace(/\bsqrt\(([^)]+)\)/gi, '\\sqrt{$1}');
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let buf = '';
  let k = 0;

  const flush = () => {
    if (buf) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t-${k++}`}>{buf}</React.Fragment>);
      buf = '';
    }
  };

  while (i < normalized.length) {
    const ch = normalized[i];

    // Дробь \frac{a}{b}
    if (normalized.startsWith('\\frac', i)) {
      flush();
      const num = readBraced(normalized, i + 5);
      const den = readBraced(normalized, num.nextIndex);
      nodes.push(
        <span key={`${keyPrefix}-f-${k++}`} className="stepny-math-frac">
          <span className="stepny-math-num">{parseMathNodes(num.content, `${keyPrefix}n${k}`)}</span>
          <span className="stepny-math-den">{parseMathNodes(den.content, `${keyPrefix}d${k}`)}</span>
        </span>
      );
      i = den.nextIndex;
      continue;
    }

    // Корень \sqrt[n]{x} или \sqrt{x}
    if (normalized.startsWith('\\sqrt', i)) {
      flush();
      let cursor = i + 5;
      let deg = '';
      if (normalized[cursor] === '[') {
        const br = readBracketed(normalized, cursor);
        deg = br.content;
        cursor = br.nextIndex;
      }
      const rad = readBraced(normalized, cursor);
      nodes.push(
        <span key={`${keyPrefix}-r-${k++}`} className="stepny-math-sqrt">
          {deg && <sup className="stepny-math-deg">{deg}</sup>}
          <span className="stepny-math-rad-sign">√</span>
          <span className="stepny-math-rad-body">
            {parseMathNodes(rad.content, `${keyPrefix}r${k}`)}
          </span>
        </span>
      );
      i = rad.nextIndex;
      continue;
    }

    // Команды-символы (\pi, \pm и т.д.)
    if (ch === '\\') {
      const match = normalized.slice(i).match(/^\\[a-zA-Z]+/);
      if (match && SYMBOL_MAP[match[0]]) {
        buf += SYMBOL_MAP[match[0]];
        i += match[0].length;
        continue;
      }
    }

    // Степень ^
    if (ch === '^' && i + 1 < normalized.length) {
      flush();
      const exp = readBraced(normalized, i + 1);
      nodes.push(
        <sup key={`${keyPrefix}-sup-${k++}`} className="stepny-math-sup">
          {parseMathNodes(exp.content, `${keyPrefix}p${k}`)}
        </sup>
      );
      i = exp.nextIndex;
      continue;
    }

    // Нижний индекс _
    if (ch === '_' && i + 1 < normalized.length) {
      flush();
      const sub = readBraced(normalized, i + 1);
      nodes.push(
        <sub key={`${keyPrefix}-sub-${k++}`} className="stepny-math-sub">
          {parseMathNodes(sub.content, `${keyPrefix}s${k}`)}
        </sub>
      );
      i = sub.nextIndex;
      continue;
    }

    buf += ch;
    i++;
  }

  flush();
  return nodes;
}

export function MathRenderer({ text }: { text: string }) {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <span className="stepny-math-render">
      {lines.map((line, idx) => (
        <React.Fragment key={idx}>
          {parseMathNodes(line, `l${idx}`)}
          {idx < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </span>
  );
}
