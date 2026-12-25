import { useState } from 'react';
import { X, ArrowRight, RotateCcw } from 'lucide-react';
import { evaluateQuizProfile, getQuizQuestions } from '../data/providers';
import type { AppraisalProfile } from '../data/types';
import { UI_TEXT, type Locale } from '../i18n/locale';

interface QuizModalProps {
  locale: Locale;
  onClose: () => void;
  onComplete: (profile: AppraisalProfile) => void;
}

export function QuizModal({ locale, onClose, onComplete }: QuizModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const text = UI_TEXT[locale];
  const questions = getQuizQuestions(locale);
  const isNameStep = step === 0;
  const question = questions[step - 1];
  const progress = Math.round((step / questions.length) * 100);

  const handleSelect = (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);

    if (step < questions.length) {
      setStep(step + 1);
    } else {
      const profile = evaluateQuizProfile(name, nextAnswers, locale);
      onComplete(profile);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={text.quizEyebrow}>
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{text.quizEyebrow}</span>
            <h3 className="modal-title">
              {isNameStep ? text.quizNameHeading : text.quizStepHeading(step, questions.length)}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={text.closeAria}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-progress" aria-hidden="true">
          <div className="modal-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="modal-body">
          {isNameStep ? (
            <form
              className="quiz-name-form"
              onSubmit={(e) => {
                e.preventDefault();
                setStep(1);
              }}
            >
              <label className="field-label" htmlFor="appraisal-name-input">
                {text.quizNameLabel}
              </label>
              <input
                id="appraisal-name-input"
                type="text"
                className="text-input"
                placeholder={text.quizNamePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                autoComplete="off"
              />
              <p className="field-hint">{text.quizNameHint}</p>
              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  {text.quizStartBtn}
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          ) : (
            <div className="quiz-step">
              <p className="quiz-prompt">{question.promptZh}</p>
              <p className="quiz-prompt-en">{question.promptEn}</p>
              <div className="quiz-options">
                {question.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`quiz-option ${answers[question.id] === opt.id ? 'is-selected' : ''}`}
                    onClick={() => handleSelect(question.id, opt.id)}
                  >
                    <span className="quiz-option-zh">{opt.labelZh}</span>
                    <span className="quiz-option-en">{opt.labelEn}</span>
                  </button>
                ))}
              </div>
              <div className="modal-actions modal-actions--split">
                <button type="button" className="btn-ghost" onClick={reset}>
                  <RotateCcw size={15} />
                  {text.quizRestartBtn}
                </button>
                {step > 1 && (
                  <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}>
                    {text.quizPrevBtn}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
