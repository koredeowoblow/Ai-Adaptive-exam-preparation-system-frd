import * as React from 'react';

export interface FormattedMathTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  as?: 'span' | 'div' | 'p' | 'h2' | 'h3';
}

const MathRenderer = React.lazy(() => import('./MathRenderer'));

/**
 * Normalizes alternative standard LaTeX delimiters \(...\) and \[...\] to $...$ and $$...$$
 */
export function normalizeDelimiters(input: string): string {
  if (!input) return '';
  if (!input.includes('\\(') && !input.includes('\\[') && !input.includes('\\)') && !input.includes('\\]')) {
    return input;
  }
  return input
    .replace(/\\\[([\s\S]+?)\\\]/g, (_m, inner) => `$$${inner}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_m, inner) => `$${inner}$`);
}

/**
 * Strips math delimiters and commands for plain-text contexts (such as document titles or tooltips)
 */
export function stripMathDelimiters(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\\[([\s\S]+?)\\\]/g, '$1')
    .replace(/\\\(([\s\S]+?)\\\)/g, '$1')
    .replace(/\$\$[\s\S]+?\$\$/g, (m) => m.slice(2, -2).trim())
    .replace(/\$[^\$]+?\$/g, (m) => m.slice(1, -1).trim())
    .replace(/\\[a-zA-Z]+(\{[^{}]*\})*/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Helper to transform only the non-math portions of a string while leaving already delimited $...$ and $$...$$ untouched.
 */
function applyToNonMath(text: string, transform: (plain: string) => string): string {
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^\$]+?\$)/g);
  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i]) {
      parts[i] = transform(parts[i]);
    }
  }
  return parts.join('');
}

/**
 * Automatically wraps bare mathematical notations (polynomials, exponents like 9x^2 - 4, equations, asymptotic O(n log n),
 * LaTeX commands without dollars, subscripts, etc.) into LaTeX $...$ delimiters so KaTeX renders them consistently.
 */
export function autoFormatBareMath(input: string): string {
  if (!input) return '';
  let text = input;

  // 1. Asymptotic notations: O(n log n), O(N^2), Theta(n), Omega(1)
  text = applyToNonMath(text, (plain) =>
    plain.replace(/\b([OΘΩ]\([a-zA-Z0-9\s^*/+\-_]+\))/g, (m) => {
      const inner = m.slice(2, -1).replace(/\blog\b/g, '\\log');
      return `$${m[0]}(${inner})$`;
    })
  );

  // 2. Full algebraic equations / polynomials containing ^, =, or math operators (e.g. 9x^2 - 4, a^2 + b^2 = c^2, f(x) = 3x^2 - 5x + 2)
  const termAtom = '(?:\\d*\\.?[a-zA-Z]\\^\\{?[0-9a-zA-Z\\-+]+\\}?|\\d+\\^\\{?[0-9a-zA-Z\\-+]+\\}?|\\([a-zA-Z0-9\\s^*/+-]+\\)|[a-zA-Z]\\([a-zA-Z0-9\\s^*/+-]+\\)|\\d*\\.?[a-zA-Z]|\\d+)';
  const op = '(?:[-+*/=<>±]|\\\\pm|\\\\le|\\\\ge|\\\\neq)';
  const complexExpr = new RegExp(`(?:${termAtom}\\s*${op}\\s*)+${termAtom}`, 'g');

  text = applyToNonMath(text, (plain) => {
    return plain.replace(complexExpr, (m) => {
      if (m.includes('$')) return m;
      if (/\^|=|[a-zA-Z]\d|\d[a-zA-Z]|\\pm|\/|\*/.test(m)) {
        return '$' + m.trim() + '$';
      }
      return m;
    });
  });

  // 3. Bare LaTeX commands: \frac{a}{b}, \sqrt{c}, \theta, \alpha, \pi, \pm
  text = applyToNonMath(text, (plain) =>
    plain.replace(/(\\[a-zA-Z]+(?:\{[^{}]*\}|\b)(?:\{[^{}]*\})*(?:\s*[-+=<>*/]\s*(?:\\[a-zA-Z]+(?:\{[^{}]*\})*|[a-zA-Z0-9_^{}]+))*)/g, (m) => {
      if (m === '\\n' || m === '\\t' || m === '\\r') return m;
      return '$' + m.trim() + '$';
    })
  );

  // 4. Standalone exponent terms: e.g. 9x^2, x^2, 2^n
  text = applyToNonMath(text, (plain) =>
    plain.replace(/(?<![\w$])(\b\d*[a-zA-Z]\^\{?[0-9a-zA-Z\-+]+\}?|\b\d+\^[0-9a-zA-Z]+\b)(?![\w$])/g, (m) => '$' + m.trim() + '$')
  );

  // 5. Standalone subscripted variables: e.g. x_1, a_{ij}
  text = applyToNonMath(text, (plain) =>
    plain.replace(/(?<![\w$])(\b[a-zA-Z]_(?:\{[0-9a-zA-Z+-]+\}|[0-9a-zA-Z])\b)(?![\w$])/g, (m) => '$' + m.trim() + '$')
  );

  return text;
}

// Regex to capture explicit display math $$...$$ and inline math $...$
const DELIMITER_REGEX = /(\$\$[\s\S]+?\$\$|\$[^\$]+?\$)/g;

// Regex to detect bare LaTeX commands in text without $ delimiters
const BARE_MATH_REGEX = /(\\ce\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\(?:frac|sqrt)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\(?:sqrt)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\[a-zA-Z]+(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*|\b[a-zA-Z0-9]\^\{[^{}]+\}|\b[a-zA-Z0-9]\^[0-9a-zA-Z\-+]+\b|\b[a-zA-Z0-9]_\{[^{}]+\}|\b[a-zA-Z0-9]_[0-9a-zA-Z]\b)/g;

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
  if (DELIMITER_REGEX.test(normalizedText)) {
    DELIMITER_REGEX.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = DELIMITER_REGEX.exec(normalizedText)) !== null) {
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
      lastIndex = DELIMITER_REGEX.lastIndex;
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
  if (BARE_MATH_REGEX.test(normalizedText)) {
    BARE_MATH_REGEX.lastIndex = 0;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = BARE_MATH_REGEX.exec(normalizedText)) !== null) {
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
      lastIndex = BARE_MATH_REGEX.lastIndex;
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
