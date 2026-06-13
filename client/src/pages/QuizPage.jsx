import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { quizAPI } from '../utils/api';
import { Brain, Plus, Play, Trash2, Star, Clock, Target, Zap, X, Loader2 } from 'lucide-react';
import styles from './QuizPage.module.css';

const SUBJECTS = ['Mathematics', 'Programming', 'Science', 'History', 'Languages', 'Economics', 'Philosophy'];
const DIFFICULTIES = ['easy', 'medium', 'hard', 'mixed'];

export default function QuizPage() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [genForm, setGenForm] = useState({
    subject: 'Programming', topic: '', difficulty: 'medium', questionCount: 5
  });
  const [error, setError] = useState('');

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const { data } = await quizAPI.getAll();
      setQuizzes(data.quizzes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateQuiz = async () => {
    if (!genForm.topic.trim()) {
      setError('Please enter a topic');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      const { data } = await quizAPI.generate(genForm);
      setQuizzes(prev => [data.quiz, ...prev]);
      setShowModal(false);
      navigate(`/quiz/${data.quiz._id}/play`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  };

  const deleteQuiz = async (id, e) => {
    e.stopPropagation();
    try {
      await quizAPI.delete(id);
      setQuizzes(prev => prev.filter(q => q._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const getDifficultyColor = (d) => {
    const map = { easy: '#10b981', medium: '#f59e0b', hard: '#ef4444', mixed: '#8b5cf6' };
    return map[d] || '#6b7280';
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1><Brain size={24} className={styles.headerIcon} /> Quizzes</h1>
          <p>Test your knowledge with AI-generated quizzes</p>
        </div>
        <button className={styles.generateBtn} onClick={() => setShowModal(true)}>
          <Plus size={16} /> Generate Quiz
        </button>
      </div>

      {/* Stats */}
      <div className={styles.statsRow}>
        <div className={styles.stat}>
          <Zap size={16} style={{ color: '#8b5cf6' }} />
          <span>{quizzes.length} quizzes</span>
        </div>
        <div className={styles.stat}>
          <Target size={16} style={{ color: '#10b981' }} />
          <span>{quizzes.filter(q => q.timesPlayed > 0).length} attempted</span>
        </div>
        <div className={styles.stat}>
          <Star size={16} style={{ color: '#f59e0b' }} />
          <span>
            {quizzes.length > 0
              ? Math.round(quizzes.reduce((s, q) => s + (q.bestScore || 0), 0) / quizzes.length)
              : 0}% avg best score
          </span>
        </div>
      </div>

      {/* Quiz grid */}
      {loading ? (
        <div className={styles.loadingState}>
          <Loader2 size={28} className="spinning" style={{ color: 'var(--accent-bright)' }} />
        </div>
      ) : quizzes.length === 0 ? (
        <div className={styles.emptyState}>
          <Brain size={48} className={styles.emptyIcon} />
          <h3>No quizzes yet</h3>
          <p>Generate your first AI-powered quiz to test your knowledge</p>
          <button className={styles.generateBtn} onClick={() => setShowModal(true)}>
            <Plus size={16} /> Generate your first quiz
          </button>
        </div>
      ) : (
        <div className={styles.quizGrid}>
          {quizzes.map(quiz => (
            <div key={quiz._id} className={styles.quizCard}>
              <div className={styles.quizCardHeader}>
                <div className={styles.quizSubject}>{quiz.subject}</div>
                <div className={styles.quizDifficulty} style={{ color: getDifficultyColor(quiz.difficulty) }}>
                  {quiz.difficulty}
                </div>
              </div>
              <h3 className={styles.quizTitle}>{quiz.title}</h3>
              {quiz.topic && <p className={styles.quizTopic}>{quiz.topic}</p>}
              <div className={styles.quizMeta}>
                <span><Clock size={13} /> {quiz.questions?.length || 0}Q</span>
                {quiz.timesPlayed > 0 && <span><Play size={13} /> {quiz.timesPlayed}x</span>}
                {quiz.bestScore > 0 && <span><Star size={13} /> {quiz.bestScore}%</span>}
              </div>
              <div className={styles.quizActions}>
                <button className={styles.playBtn} onClick={() => navigate(`/quiz/${quiz._id}/play`)}>
                  <Play size={15} /> {quiz.timesPlayed > 0 ? 'Retake' : 'Start'}
                </button>
                <button className={styles.deleteBtn} onClick={(e) => deleteQuiz(quiz._id, e)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Generate modal */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h2><Zap size={18} /> Generate AI Quiz</h2>
              <button className={styles.closeBtn} onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            {error && <div className={styles.errorBanner}>{error}</div>}

            <div className={styles.modalForm}>
              <div className={styles.formField}>
                <label>Subject</label>
                <select value={genForm.subject} onChange={e => setGenForm(f => ({ ...f, subject: e.target.value }))}>
                  {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>

              <div className={styles.formField}>
                <label>Topic <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Binary trees, Photosynthesis, The French Revolution"
                  value={genForm.topic}
                  onChange={e => setGenForm(f => ({ ...f, topic: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && generateQuiz()}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <label>Difficulty</label>
                  <div className={styles.difficultyBtns}>
                    {DIFFICULTIES.map(d => (
                      <button key={d} type="button"
                        className={`${styles.diffBtn} ${genForm.difficulty === d ? styles.diffBtnActive : ''}`}
                        onClick={() => setGenForm(f => ({ ...f, difficulty: d }))}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formField}>
                  <label>Questions: {genForm.questionCount}</label>
                  <input
                    type="range" min={3} max={10} value={genForm.questionCount}
                    onChange={e => setGenForm(f => ({ ...f, questionCount: +e.target.value }))}
                    style={{ padding: '0.5rem 0', cursor: 'pointer' }}
                  />
                </div>
              </div>

              <button className={styles.generateSubmitBtn} onClick={generateQuiz} disabled={generating}>
                {generating ? (
                  <><Loader2 size={16} className="spinning" /> Generating quiz...</>
                ) : (
                  <><Zap size={16} /> Generate {genForm.questionCount} questions</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}