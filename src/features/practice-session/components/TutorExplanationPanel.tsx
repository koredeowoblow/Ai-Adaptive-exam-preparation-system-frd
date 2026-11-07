import React, { useState } from 'react';
import { Sparkles, Lightbulb, ListOrdered, HelpCircle, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { tutorApi, type TutorMode, type TutorExplanationData } from '../api/tutor.api';
import { FormattedMathText } from '../../../shared/components/FormattedMathText';
import { Button } from '../../../shared/components/Button';

export interface TutorExplanationPanelProps {
  questionId: string;
  studentAnswer?: string;
  initialExplanation?: string;
}

export const TutorExplanationPanel: React.FC<TutorExplanationPanelProps> = ({
  questionId,
  studentAnswer,
  initialExplanation,
}) => {
  const [activeMode, setActiveMode] = useState<TutorMode>('standard');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [explanationData, setExplanationData] = useState<TutorExplanationData | null>(null);
  const [showSimilarSolution, setShowSimilarSolution] = useState(false);

  const fetchExplanation = async (mode: TutorMode) => {
    setActiveMode(mode);
    setLoading(true);
    setError(null);
    setShowSimilarSolution(false);

    try {
      const res = await tutorApi.getExplanation({
        questionId,
        mode,
        studentAnswer,
      });

      if (res && res.data) {
        setExplanationData(res.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch AI tutor explanation:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to load tutor explanation. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const currentText = explanationData?.explanation || initialExplanation || 'No stored explanation available for this question.';
  const currentTakeaway = explanationData?.keyTakeaway;
  const currentSteps = explanationData?.steps;
  const mistakeTip = explanationData?.mistakePatternTip;
  const remainingQuota = explanationData?.remainingDailyQuota;
  const source = explanationData?.source;

  return (
    <div className="bg-surface-0 border border-primary/20 rounded-2xl p-5 shadow-xs space-y-4">
      {/* Header with Title and Mode Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 text-primary rounded-xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-text-primary text-base flex items-center gap-2">
              Adaptive AI Tutor
              {source === 'ai' && (
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  Live AI Grounded
                </span>
              )}
              {source === 'cache' && (
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">
                  Instant Cached
                </span>
              )}
              {source === 'fallback' && (
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                  Textbook Solution
                </span>
              )}
            </h4>
            <p className="text-xs text-text-secondary">Level-pitched conceptual reasoning anchored in verified ground truth</p>
          </div>
        </div>

        {remainingQuota !== undefined && (
          <div className="text-xs text-text-tertiary flex items-center gap-1.5 self-start sm:self-center">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span>Quota: <strong className="text-text-primary">{remainingQuota}</strong> requests left today</span>
          </div>
        )}
      </div>

      {/* 3 Level Buttons: Simpler, Steps, Similar Question */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant={activeMode === 'simpler' ? 'primary' : 'outline'}
          onClick={() => fetchExplanation('simpler')}
          disabled={loading}
          className="text-xs flex items-center gap-1.5"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          Make It Simpler
        </Button>

        <Button
          type="button"
          size="sm"
          variant={activeMode === 'steps' ? 'primary' : 'outline'}
          onClick={() => fetchExplanation('steps')}
          disabled={loading}
          className="text-xs flex items-center gap-1.5"
        >
          <ListOrdered className="w-3.5 h-3.5" />
          Step-by-Step Breakdown
        </Button>

        <Button
          type="button"
          size="sm"
          variant={activeMode === 'similar_question' ? 'primary' : 'outline'}
          onClick={() => fetchExplanation('similar_question')}
          disabled={loading}
          className="text-xs flex items-center gap-1.5"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Similar Practice Question
        </Button>
      </div>

      {/* Loading Spinner */}
      {loading && (
        <div className="py-6 flex flex-col items-center justify-center gap-2 text-primary animate-pulse">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-xs font-medium">Generating grounded pedagogical explanation...</span>
        </div>
      )}

      {/* Error Message */}
      {error && !loading && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-600 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Explanation Body */}
      {!loading && !error && (
        <div className="space-y-3 pt-1">
          {/* Key Takeaway Banner */}
          {currentTakeaway && (
            <div className="bg-primary/5 border-l-4 border-primary p-3 rounded-r-xl">
              <span className="text-[11px] font-bold tracking-wider text-primary uppercase block mb-1">
                Core Takeaway
              </span>
              <div className="text-xs text-text-primary font-medium">
                <FormattedMathText text={currentTakeaway} />
              </div>
            </div>
          )}

          {/* Explanation Text */}
          <div className="text-sm text-text-secondary leading-relaxed bg-surface-1/50 p-4 rounded-xl border border-border/40">
            <FormattedMathText text={currentText} />
          </div>

          {/* Numbered Steps */}
          {currentSteps && currentSteps.length > 0 && (
            <div className="space-y-2 pt-1">
              <h5 className="text-xs font-bold text-text-primary uppercase tracking-wide flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5 text-primary" />
                Step-by-Step Solution
              </h5>
              <ol className="space-y-1.5">
                {currentSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs text-text-secondary bg-surface-1 p-2.5 rounded-lg border border-border/30">
                    <span className="font-bold text-primary shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-primary/10 text-[11px]">
                      {idx + 1}
                    </span>
                    <div className="flex-1 pt-0.5">
                      <FormattedMathText text={step} />
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Generated Similar Practice Question (when requested) */}
          {explanationData?.similarQuestion && (
            <div className="mt-3 p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <h5 className="text-xs font-bold text-text-primary uppercase tracking-wide">
                    Generated Similar Practice Question
                  </h5>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Active Recall
                </span>
              </div>

              {/* Question Prompt */}
              <div className="text-xs sm:text-sm font-medium text-text-primary leading-relaxed bg-surface-0 p-3 rounded-lg border border-border/40">
                <FormattedMathText text={explanationData.similarQuestion.questionText} />
              </div>

              {/* Options Grid */}
              {explanationData.similarQuestion.options && explanationData.similarQuestion.options.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {explanationData.similarQuestion.options.map((opt) => (
                    <div
                      key={opt.id}
                      className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 bg-surface-0 transition-colors ${
                        showSimilarSolution && opt.id === explanationData?.similarQuestion?.correctAnswer
                          ? 'border-emerald-500 bg-emerald-500/10 font-semibold text-text-primary'
                          : 'border-border/60 text-text-secondary'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                        showSimilarSolution && opt.id === explanationData?.similarQuestion?.correctAnswer
                          ? 'bg-emerald-500 text-white'
                          : 'bg-surface-raised text-text-primary border border-border'
                      }`}>
                        {opt.id}
                      </span>
                      <span className="flex-1">
                        <FormattedMathText text={opt.text} />
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Show / Hide Model Solution */}
              <div className="pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowSimilarSolution(!showSimilarSolution)}
                  className="text-xs h-7"
                >
                  {showSimilarSolution ? 'Hide Solution' : 'Reveal Correct Answer & Solution'}
                </Button>

                {showSimilarSolution && (
                  <div className="mt-2.5 p-3 rounded-lg bg-surface-0 border border-emerald-500/30 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Correct Answer: Option {explanationData.similarQuestion.correctAnswer}</span>
                    </div>
                    {explanationData.similarQuestion.explanation && (
                      <div className="text-text-secondary leading-relaxed pt-1">
                        <FormattedMathText text={explanationData.similarQuestion.explanation} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Misconception Diagnostic Tip */}
          {mistakeTip && (
            <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-start gap-2.5 text-amber-800 text-xs">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block text-amber-900">Common Misconception Alert:</strong>
                <FormattedMathText text={mistakeTip} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
