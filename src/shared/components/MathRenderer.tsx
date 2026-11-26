import * as React from 'react';
import katex from 'katex';
import 'katex/contrib/mhchem';
import 'katex/dist/katex.min.css';

export interface MathRendererProps {
  formula: string;
  isDisplay: boolean;
  className?: string;
}

function normalizeShorthand(input: string): string {
  return input
    .replace(/<==>|<=>/g, '\\iff')
    .replace(/<-->|<->/g, '\\leftrightarrow')
    .replace(/-->|->/g, '\\to')
    .replace(/==>|=>/g, '\\implies')
    .replace(/<=/g, '\\le')
    .replace(/>=/g, '\\ge')
    .replace(/\+\/-/g, '\\pm')
    .replace(/!=/g, '\\ne')
    .replace(/~=/g, '\\approx');
}

const CE_SPLIT_REGEX = /(\\ce\{(?:[^{}]|\{[^{}]*\})*\})/g;

function normalizeMathAliases(input: string): string {
  const parts = input.split(CE_SPLIT_REGEX);
  return parts
    .map((part) => {
      if (part.startsWith('\\ce{') && part.endsWith('}')) {
        return part;
      }
      return normalizeShorthand(part);
    })
    .join('');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Bounded LRU cache for rendered KaTeX HTML strings to eliminate expensive re-parses
const KATEX_RENDER_CACHE = new Map<string, string>();
const MAX_KATEX_CACHE_ENTRIES = 600;

export function renderKatexHtml(rawMath: string, displayMode: boolean): string {
  const cacheKey = `${displayMode ? 'D' : 'I'}:${rawMath}`;
  const cached = KATEX_RENDER_CACHE.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  let html: string;
  try {
    const math = normalizeMathAliases(rawMath.trim());
    html = katex.renderToString(math, {
      displayMode,
      throwOnError: false,
      trust: false,
      maxSize: 25,
      maxExpand: 500,
    });
  } catch {
    html = escapeHtml(rawMath);
  }

  if (KATEX_RENDER_CACHE.size >= MAX_KATEX_CACHE_ENTRIES) {
    const oldestKey = KATEX_RENDER_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      KATEX_RENDER_CACHE.delete(oldestKey);
    }
  }

  KATEX_RENDER_CACHE.set(cacheKey, html);
  return html;
}

const MathRendererComponent: React.FC<MathRendererProps> = ({ formula, isDisplay, className = '' }) => {
  const html = renderKatexHtml(formula, isDisplay);

  if (isDisplay) {
    return (
      <div
        className={`my-3 text-center overflow-x-auto py-1 select-text ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`inline-block px-0.5 select-text ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export default React.memo(MathRendererComponent);
