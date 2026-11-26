import * as React from 'react';
import { autoFormatBareMath, normalizeDelimiters } from '../utils/mathFormatters';

export interface FormattedMathTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  as?: 'span' | 'div' | 'p' | 'h2' | 'h3';
}

const MathRenderer = React.lazy(() => import('./MathRenderer'));

// Regex sources for math parsing
const DELIMITER_REGEX_SOURCE = '(\\$\\$[\\s\\S]+?\\$\\$|\\$[^$]+?\\$)';
const BARE_MATH_REGEX_SOURCE = '(\\\\ce\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\}|\\\\(?:frac|sqrt)\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\}\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\}|\\\\(?:sqrt)\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\}|\\\\[a-zA-Z]+(?:\\{[^{}]*(?:\\{[^{}]*\\}[^{}]*)*\\})*|\\b[a-zA-Z0-9]\\^\\{[^{}]+\\}|\\b[a-zA-Z0-9]\\^[0-9a-zA-Z\\-+]+\\b|\\b[a-zA-Z0-9]_\\{[^{}]+\\}|\\b[a-zA-Z0-9]_[0-9a-zA-Z]\\b)';

/**
 * Main FormattedMathText component:
 * Typesets mathematical, physical, and chemical notations using KaTeX with mhchem via lazy loading.
 * Supports $...$ (inline), $$...$$ (display), bare LaTeX formulas, and plain text.
 */
export const FormattedMathText: React.FC<FormattedMathTextProps> = React.memo(({
  text,
  className = '',
  style,
  as: Component = 'span',
}) => {
  if (!text) return null;

  // Convert \(...\) to $...$ and \[...\] to $$...$$ before delimiter parsing, and auto-format bare math expressions
  const normalizedText = autoFormatBareMath(normalizeDelimiters(text));

  // 1. Check for explicit $ or $$ delimiters
  const delimiterRegex = new RegExp(DELIMITER_REGEX_SOURCE, 'g');
  if (delimiterRegex.test(normalizedText)) {
    delimiterRegex.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = delimiterRegex.exec(normalizedText)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`txt-${lastIndex}`} className="whitespace-pre-wrap">
            {normalizedText.slice(lastIndex, match.index)}
          </span>
        );
      }
      const raw = match[0];
      const isDisplay = raw.startsWith('$$');
      const formula = isDisplay ? raw.slice(2, -2) : raw.slice(1, -1);

      parts.push(
        <React.Suspense
          key={`math-${match.index}`}
          fallback={<span className="whitespace-pre-wrap select-text">{formula}</span>}
        >
          <MathRenderer formula={formula} isDisplay={isDisplay} />
        </React.Suspense>
      );
      lastIndex = delimiterRegex.lastIndex;
    }

    if (lastIndex < normalizedText.length) {
      parts.push(
        <span key="txt-end" className="whitespace-pre-wrap">
          {normalizedText.slice(lastIndex)}
        </span>
      );
    }

    return (
      <Component className={className} style={style}>
        {parts}
      </Component>
    );
  }

  const trimmed = normalizedText.trim();

  // 2. If entire string starts with backslash, treat the entire string as LaTeX math
  if (trimmed.startsWith('\\')) {
    return (
      <Component className={className} style={style}>
        <React.Suspense fallback={<span className="whitespace-pre-wrap select-text">{trimmed}</span>}>
          <MathRenderer formula={trimmed} isDisplay={false} />
        </React.Suspense>
      </Component>
    );
  }

  // 3. If string contains bare LaTeX commands/equations without $ delimiters
  const bareMathRegex = new RegExp(BARE_MATH_REGEX_SOURCE, 'g');
  if (bareMathRegex.test(normalizedText)) {
    bareMathRegex.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = bareMathRegex.exec(normalizedText)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`txt-${lastIndex}`} className="whitespace-pre-wrap">
            {normalizedText.slice(lastIndex, match.index)}
          </span>
        );
      }
      const formula = match[0];
      parts.push(
        <React.Suspense
          key={`math-${match.index}`}
          fallback={<span className="whitespace-pre-wrap select-text">{formula}</span>}
        >
          <MathRenderer formula={formula} isDisplay={false} />
        </React.Suspense>
      );
      lastIndex = bareMathRegex.lastIndex;
    }

    if (lastIndex < normalizedText.length) {
      parts.push(
        <span key="txt-end" className="whitespace-pre-wrap">
          {normalizedText.slice(lastIndex)}
        </span>
      );
    }

    return (
      <Component className={className} style={style}>
        {parts}
      </Component>
    );
  }

  // 4. Pure plain text fallback
  return (
    <Component className={className} style={style}>
      <span className="whitespace-pre-wrap">{text}</span>
    </Component>
  );
});
