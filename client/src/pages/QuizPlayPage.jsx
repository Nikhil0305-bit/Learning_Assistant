import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { quizAPI } from '../utils/api';
import { CheckCircle, XCircle, Clock, Zap, ArrowRight, RotateCcw, Home, Trophy, Target } from 'lucide-react';
import styles from './QuizPlayPage.module.css';

export default function QuizPlayPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    quizAPI.getOne(id)
      .then(r => setQuiz(r.data.quiz))
      .catch(() => navigate('/quiz'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => {
    if (quiz && !submitted) {
      timerRef.current = setInterval(() => setTimeElapsed(t => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [quiz, submitted]);

  const selectAnswer = (qIdx, answer) => {
    if (submitted) return;
    setAnswers(prev => ({ ...prev, [qIdx]: answer }));
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const submitQuiz = async () => {
    const answerArray = quiz.questions.map((_, i) => answers[i] || '');
    setSubmitting(true);
    clearInterval(timerRef.current);
    try {
      const { data } = await quizAPI.submit(id, { answers: answerArray, timeTaken: timeElapsed });
      setResult(data);
      setSubmitted(true);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const progress = quiz ? (answeredCount / quiz.questions.length) * 100 : 0;

  if (loading) return (
    <div className={styles.loading}>
      <div className="spinning" style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent-bright)', borderRadius: '50%' }} />
    </div>
  );

  if (!quiz) return null;

  // Results screen
  if (submitted && result) {
    const grade = result.grade;
    const gradeColor = { A: '#10b981', B: '#06b6d4', C: '#f59e0b', D: '#f97316', F: '#ef4444' }[grade] || '#6b7280';

    return (
      <div className={styles.resultsPage}>
        <div className={styles.resultsCard}>
          <div className={styles.resultsBadge} style={{ background: `${gradeColor}20`, border: `2px solid ${gradeColor}` }}>
            <span style={{ color: gradeColor, fontFamily: 'var(--font-display)', fontSize: '3rem', fontWeight: 800 }}>{grade}</span>
          </div>

          <h1 className={styles.resultTitle}>{result.passed ? '🎉 Great job!' : '📚 Keep practicing!'}</h1>
          <p className={styles.resultSubtitle}>{quiz.title}</p>

          <div className={styles.scoreCircle}>
            <svg viewBox="0 0 100 100" className={styles.scoreRing}>
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--bg-elevated)" strokeWidth="8" />
              <circle cx="50" cy="50" r="42" fill="none" stroke={gradeColor} strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 42 * result.percentage / 100} ${2 * Math.PI * 42}`}
                strokeLinecap="round" transform="rotate(-90 50 50)" />
            </svg>
            <div className={styles.scoreText}>
              <span className={styles.scoreNum}>{result.percentage}%</span>
              <span className={styles.scoreLabel}>{result.score}/{result.maxScore}</span>
            </div>
          </div>

          <div className={styles.resultStats}>
            <div className={styles.resultStat}>
              <Clock size={16} style={{ color: '#06b6d4' }} />
              <span>{formatTime(result.timeTaken)}</span>
              <small>Time taken</small>
            </div>
            <div className={styles.resultStat}>
              <CheckCircle size={16} style={{ color: '#10b981' }} />
              <span>{result.gradedAnswers?.filter(a => a.isCorrect).length}</span>
              <small>Correct</small>
            </div>
            <div className={styles.resultStat}>
              <Zap size={16} style={{ color: '#f59e0b' }} />
              <span>+{result.xpEarned}</span>
              <small>XP earned</small>
            </div>
          </div>

          {/* Answer review */}
          <div className={styles.reviewSection}>
            <h3>Review Answers</h3>
            <div className={styles.reviewList}>
              {quiz.questions.map((q, i) => {
                const graded = result.gradedAnswers?.[i];
                return (
                  <div key={i} className={`${styles.reviewItem} ${graded?.isCorrect ? styles.correct : styles.incorrect}`}>
                    <div className={styles.reviewHeader}>
                      {graded?.isCorrect
                        ? <CheckCircle size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                        : <XCircle size={16} style={{ color: '#ef4444', flexShrink: 0 }} />}
                      <p className={styles.reviewQ}>{i + 1}. {q.question}</p>
                    </div>
                    {!graded?.isCorrect && (
                      <div className={styles.reviewDetails}>
                        <p className={styles.wrongAnswer}>Your answer: <span>{graded?.answer || 'No answer'}</span></p>
                        <p className={styles.rightAnswer}>Correct: <span>{graded?.correctAnswer}</span></p>
                        {graded?.explanation && <p className={styles.explanation}>💡 {graded.explanation}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className={styles.resultActions}>
            <button className={styles.retakeBtn} onClick={() => {
              setAnswers({}); setSubmitted(false); setResult(null);
              setCurrentQ(0); setTimeElapsed(0);
            }}>
              <RotateCcw size={15} /> Retake Quiz
            </button>
            <button className={styles.homeBtn} onClick={() => navigate('/quiz')}>
              <Home size={15} /> All Quizzes
            </button>
          </div>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQ];
  const isLastQ = currentQ === quiz.questions.length - 1;

  return (
    <div className={styles.playPage}>
      {/* Top bar */}
      <div className={styles.topBar}>
        <button className={styles.exitBtn} onClick={() => navigate('/quiz')}>← Exit</button>
        <div className={styles.quizInfo}>
          <span className={styles.quizName}>{quiz.title}</span>
        </div>
        <div className={styles.timer}>
          <Clock size={14} />
          <span>{formatTime(timeElapsed)}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className={styles.progressBar}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>

      {/* Question navigation */}
      <div className={styles.questionNav}>
        {quiz.questions.map((_, i) => (
          <button key={i}
            className={`${styles.qNavBtn} ${i === currentQ ? styles.qNavActive : ''} ${answers[i] ? styles.qNavAnswered : ''}`}
            onClick={() => setCurrentQ(i)}>
            {i + 1}
          </button>
        ))}
      </div>

      {/* Question card */}
      <div className={styles.questionCard}>
        <div className={styles.questionMeta}>
          <span>Question {currentQ + 1} of {quiz.questions.length}</span>
          <span className={styles.qDifficulty}>{question.difficulty}</span>
        </div>

        <h2 className={styles.questionText}>{question.question}</h2>

        <div className={styles.optionsList}>
          {question.options.map((opt, i) => (
            <button
              key={i}
              className={`${styles.option} ${answers[currentQ] === opt ? styles.optionSelected : ''}`}
              onClick={() => selectAnswer(currentQ, opt)}
            >
              <span className={styles.optionLetter}>{String.fromCharCode(65 + i)}</span>
              <span className={styles.optionText}>{opt}</span>
              {answers[currentQ] === opt && <CheckCircle size={16} className={styles.optionCheck} />}
            </button>
          ))}
        </div>

        <div className={styles.questionFooter}>
          <div className={styles.footerLeft}>
            {currentQ > 0 && (
              <button className={styles.prevBtn} onClick={() => setCurrentQ(q => q - 1)}>← Prev</button>
            )}
          </div>
          <div className={styles.footerRight}>
            <span className={styles.answeredCount}>{answeredCount}/{quiz.questions.length} answered</span>
            {!isLastQ ? (
              <button className={styles.nextBtn} onClick={() => setCurrentQ(q => q + 1)} disabled={!answers[currentQ]}>
                Next <ArrowRight size={15} />
              </button>
            ) : (
              <button
                className={styles.submitBtn}
                onClick={submitQuiz}
                disabled={answeredCount < quiz.questions.length || submitting}
              >
                {submitting ? 'Submitting...' : <><Trophy size={15} /> Submit Quiz</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}