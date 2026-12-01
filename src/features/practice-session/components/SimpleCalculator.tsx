import * as React from 'react';
import { Calculator as CalcIcon, X, Minus } from 'lucide-react';

export interface SimpleCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
}

const SimpleCalculatorComponent: React.FC<SimpleCalculatorProps> = ({ isOpen, onClose }) => {
  const [display, setDisplay] = React.useState('0');
  const [expression, setExpression] = React.useState('');
  const [isCalculated, setIsCalculated] = React.useState(false);
  const [isMinimized, setIsMinimized] = React.useState(false);

  const handleDigit = React.useCallback((digit: string) => {
    setDisplay((prev) => {
      if (isCalculated) {
        setExpression('');
        setIsCalculated(false);
        return digit;
      }
      if (prev === '0') {
        return digit;
      }
      return prev.length < 16 ? prev + digit : prev;
    });
  }, [isCalculated]);

  const handleDecimal = React.useCallback(() => {
    setDisplay((prev) => {
      if (isCalculated) {
        setExpression('');
        setIsCalculated(false);
        return '0.';
      }
      return prev.includes('.') ? prev : prev + '.';
    });
  }, [isCalculated]);

  const handleOperator = React.useCallback((op: string) => {
    setIsCalculated(false);
    const normalizedOp = op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : '+';
    setDisplay((currentDisplay) => {
      setExpression(`${currentDisplay} ${normalizedOp} `);
      return '0';
    });
  }, []);

  const handleClear = React.useCallback(() => {
    setDisplay('0');
    setExpression('');
    setIsCalculated(false);
  }, []);

  const handleBackspace = React.useCallback(() => {
    if (isCalculated) {
      handleClear();
      return;
    }
    setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  }, [isCalculated, handleClear]);

  const handleToggleSign = React.useCallback(() => {
    setDisplay((prev) => {
      if (prev === '0') return prev;
      return prev.startsWith('-') ? prev.slice(1) : '-' + prev;
    });
  }, []);

  const handleSqrt = React.useCallback(() => {
    setDisplay((prev) => {
      const val = parseFloat(prev);
      if (val < 0) {
        setIsCalculated(true);
        return 'Error';
      }
      const res = Math.sqrt(val);
      setExpression(`√(${prev}) =`);
      setIsCalculated(true);
      return String(Number(res.toFixed(8)));
    });
  }, []);

  const handleSquare = React.useCallback(() => {
    setDisplay((prev) => {
      const val = parseFloat(prev);
      const res = val * val;
      setExpression(`(${prev})² =`);
      setIsCalculated(true);
      return String(Number(res.toFixed(8)));
    });
  }, []);

  const handleReciprocal = React.useCallback(() => {
    setDisplay((prev) => {
      const val = parseFloat(prev);
      if (val === 0) {
        setIsCalculated(true);
        return 'Error';
      }
      const res = 1 / val;
      setExpression(`1 / (${prev}) =`);
      setIsCalculated(true);
      return String(Number(res.toFixed(8)));
    });
  }, []);

  const handlePi = React.useCallback(() => {
    setDisplay(String(Number(Math.PI.toFixed(8))));
    setIsCalculated(false);
  }, []);

  const handleEquals = React.useCallback(() => {
    if (!expression) return;
    try {
      const parts = expression.trim().split(' ');
      if (parts.length < 2) return;
      const left = parseFloat(parts[0]);
      const op = parts[1];
      const right = parseFloat(display);
      let result = 0;

      if (op === '+' || op === '＋') {
        result = left + right;
      } else if (op === '−' || op === '-') {
        result = left - right;
      } else if (op === '×' || op === '*') {
        result = left * right;
      } else if (op === '÷' || op === '/') {
        if (right === 0) {
          setDisplay('Error');
          setExpression('');
          setIsCalculated(true);
          return;
        }
        result = left / right;
      } else {
        return;
      }

      setExpression(`${left} ${op} ${right} =`);
      setDisplay(String(Number(result.toFixed(8))));
      setIsCalculated(true);
    } catch {
      setDisplay('Error');
      setExpression('');
      setIsCalculated(true);
    }
  }, [display, expression]);

  // Keyboard support when calculator is open
  React.useEffect(() => {
    if (!isOpen || isMinimized) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        e.preventDefault();
        handleOperator(e.key);
      } else if (e.key === '.' || e.key === ',') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMinimized, handleDigit, handleOperator, handleDecimal, handleEquals, handleBackspace, onClose]);

  if (!isOpen) return null;

  if (isMinimized) {
    return (
      <div className="fixed bottom-24 sm:bottom-6 right-3 sm:right-6 z-50 animate-in fade-in slide-in-from-bottom-2">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-primary text-primary shadow-lg hover:bg-surface-raised cursor-pointer font-semibold text-xs transition-transform active:scale-95"
        >
          <CalcIcon size={16} />
          <span>Calculator ({display})</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-24 sm:bottom-6 right-3 sm:right-6 z-50 w-[calc(100vw-24px)] max-w-[320px] sm:w-80 rounded-2xl bg-surface border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      {/* Calculator Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-surface-1 border-b border-border select-none">
        <div className="flex items-center gap-2 text-text-primary text-xs font-bold">
          <CalcIcon size={14} className="text-primary" />
          <span>On-Screen Calculator</span>
        </div>
        <div className="flex items-center gap-1 text-text-muted">
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            title="Minimize"
            className="p-1 rounded-md hover:bg-surface hover:text-text-primary transition-colors cursor-pointer"
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="p-1 rounded-md hover:bg-danger/10 hover:text-danger transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Calculator Screen / Display */}
      <div className="p-3 bg-surface-raised text-right border-b border-border space-y-1">
        <div className="text-[11px] font-mono text-text-muted h-4 overflow-hidden truncate">
          {expression || ' '}
        </div>
        <div className="text-2xl font-bold font-mono text-text-primary tracking-tight overflow-x-auto scrollbar-none">
          {display}
        </div>
      </div>

      {/* Keypad */}
      <div className="p-2.5 grid grid-cols-4 gap-1.5 bg-surface text-xs font-semibold select-none">
        {/* Row 1: Helpers */}
        <button
          type="button"
          onClick={handleClear}
          className="p-2 rounded-lg bg-surface-1 hover:bg-danger/10 text-danger border border-border transition-colors cursor-pointer"
        >
          C
        </button>
        <button
          type="button"
          onClick={handleBackspace}
          className="p-2 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer"
          title="Backspace"
        >
          ⌫
        </button>
        <button
          type="button"
          onClick={handleToggleSign}
          className="p-2 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer"
        >
          ±
        </button>
        <button
          type="button"
          onClick={() => handleOperator('/')}
          className="p-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary-border transition-colors cursor-pointer font-bold"
        >
          ÷
        </button>

        {/* Row 2: Scientific helpers */}
        <button
          type="button"
          onClick={handleSqrt}
          className="p-2 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer"
          title="Square Root"
        >
          √x
        </button>
        <button
          type="button"
          onClick={handleSquare}
          className="p-2 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer"
          title="Square"
        >
          x²
        </button>
        <button
          type="button"
          onClick={handleReciprocal}
          className="p-2 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer"
          title="Reciprocal (1/x)"
        >
          1/x
        </button>
        <button
          type="button"
          onClick={() => handleOperator('*')}
          className="p-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary-border transition-colors cursor-pointer font-bold"
        >
          ×
        </button>

        {/* Row 3: 7 8 9 - */}
        <button
          type="button"
          onClick={() => handleDigit('7')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          7
        </button>
        <button
          type="button"
          onClick={() => handleDigit('8')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          8
        </button>
        <button
          type="button"
          onClick={() => handleDigit('9')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          9
        </button>
        <button
          type="button"
          onClick={() => handleOperator('-')}
          className="p-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary-border transition-colors cursor-pointer font-bold text-sm"
        >
          −
        </button>

        {/* Row 4: 4 5 6 + */}
        <button
          type="button"
          onClick={() => handleDigit('4')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          4
        </button>
        <button
          type="button"
          onClick={() => handleDigit('5')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          5
        </button>
        <button
          type="button"
          onClick={() => handleDigit('6')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          6
        </button>
        <button
          type="button"
          onClick={() => handleOperator('+')}
          className="p-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary-border transition-colors cursor-pointer font-bold text-sm"
        >
          +
        </button>

        {/* Row 5: 1 2 3 = */}
        <button
          type="button"
          onClick={() => handleDigit('1')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          1
        </button>
        <button
          type="button"
          onClick={() => handleDigit('2')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          2
        </button>
        <button
          type="button"
          onClick={() => handleDigit('3')}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          3
        </button>
        <button
          type="button"
          onClick={handleEquals}
          className="row-span-2 p-2.5 rounded-lg bg-primary text-white hover:bg-primary-hover font-bold flex items-center justify-center shadow-xs cursor-pointer text-base transition-transform active:scale-95"
        >
          =
        </button>

        {/* Row 6: 0 . pi */}
        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="col-span-1 p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm"
        >
          0
        </button>
        <button
          type="button"
          onClick={handleDecimal}
          className="p-2.5 rounded-lg bg-surface-raised hover:bg-surface-1 text-text-primary border border-border transition-colors cursor-pointer text-sm font-bold"
        >
          .
        </button>
        <button
          type="button"
          onClick={handlePi}
          className="p-2.5 rounded-lg bg-surface-1 hover:bg-surface-raised text-text-secondary border border-border transition-colors cursor-pointer text-xs font-mono"
          title="π (Pi)"
        >
          π
        </button>
      </div>
    </div>
  );
};

export const SimpleCalculator = React.memo(SimpleCalculatorComponent);
