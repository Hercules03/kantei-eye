import { useState } from 'react';
import { X, ArrowRight, RotateCcw } from 'lucide-react';
import { evaluateQuizProfile, QUIZ_QUESTIONS } from '../data/providers';
import type { AppraisalProfile } from '../data/types';

interface QuizModalProps {
  onClose: () => void;
  onComplete: (profile: AppraisalProfile) => void;
}

export function QuizModal({ onClose, onComplete }: QuizModalProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const isNameStep = step === 0;
  const question = QUIZ_QUESTIONS[step - 1];
  const progress = Math.round(((step) / QUIZ_QUESTIONS.length) * 100);

  const handleSelect = (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);

    if (step < QUIZ_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      const profile = evaluateQuizProfile(name, nextAnswers);
      onComplete(profile);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="4題速測">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">Quiz · 4題速測</span>
            <h3 className="modal-title">
              {isNameStep ? '受鑑定者稱號' : `第 ${step} / ${QUIZ_QUESTIONS.length} 題`}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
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
                輸入你或朋友個名 / 花名（可留空）
              </label>
              <input
                id="appraisal-name-input"
                type="text"
                className="text-input"
                placeholder="例如：阿強 / Alex"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                autoComplete="off"
              />
              <p className="field-hint">
                純娛樂速測；答完即時生成「現時 vs 上限潛力」同「野心」鑑定面板。
              </p>
              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  開始鑑定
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
                  重來
                </button>
                {step > 1 && (
                  <button type="button" className="btn-ghost" onClick={() => setStep(step - 1)}>
                    上一題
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
