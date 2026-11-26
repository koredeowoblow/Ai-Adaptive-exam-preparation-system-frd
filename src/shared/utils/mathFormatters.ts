/**
 * Mathematical string formatting and normalization utilities.
 */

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
    .replace(/\$[^$]+?\$/g, (m) => m.slice(1, -1).trim())
    .replace(/\\[a-zA-Z]+(\{[^{}]*\})*/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Helper to transform only the non-math portions of a string while leaving already delimited $...$ and $$...$$ untouched.
 */
function applyToNonMath(text: string, transform: (plain: string) => string): string {
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g);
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
