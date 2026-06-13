import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { topicsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { BookOpen, MessageSquare, Brain, ChevronRight, Lightbulb, Loader2 } from 'lucide-react';
import styles from './SubjectsPage.module.css';

const SUBJECTS = [
  { id: 'mathematics', name: 'Mathematics', icon: '📐', color: '#6366f1', desc: 'Algebra, Calculus, Statistics, Geometry', topics: ['Algebra', 'Calculus', 'Statistics', 'Geometry', 'Number Theory', 'Probability'] },
  { id: 'programming', name: 'Programming', icon: '💻', color: '#8b5cf6', desc: 'Python, JavaScript, Algorithms, Data Structures', topics: ['Python', 'JavaScript', 'Data Structures', 'Algorithms', 'Web Dev', 'Databases'] },
  { id: 'science', name: 'Science', icon: '🔬', color: '#06b6d4', desc: 'Physics, Chemistry, Biology, Astronomy', topics: ['Physics', 'Chemistry', 'Biology', 'Astronomy', 'Earth Science', 'Genetics'] },
  { id: 'history', name: 'History', icon: '📜', color: '#f59e0b', desc: 'World History, Ancient Civilizations, Modern Era', topics: ['World History', 'Ancient Rome', 'World Wars', 'Cold War', 'Renaissance', 'Revolutions'] },
  { id: 'languages', name: 'Languages', icon: '🌍', color: '#10b981', desc: 'Grammar, Vocabulary, Literature, Writing', topics: ['Grammar', 'Vocabulary', 'Literature', 'Essay Writing', 'Rhetoric', 'Linguistics'] },
  { id: 'economics', name: 'Economics', icon: '📊', color: '#ef4444', desc: 'Micro, Macro, Finance, Markets', topics: ['Microeconomics', 'Macroeconomics', 'Finance', 'Markets', 'Policy', 'Behavioral Econ'] },
  { id: 'philosophy', name: 'Philosophy', icon: '🤔', color: '#ec4899', desc: 'Ethics, Logic, Metaphysics, Political Philosophy', topics: ['Ethics', 'Logic', 'Metaphysics', 'Political Philosophy', 'Epistemology', 'Existentialism'] },
  { id: 'arts', name: 'Arts & Design', icon: '🎨', color: '#f97316', desc: 'Design Principles, Art History, Color Theory', topics: ['Design Principles', 'Art History', 'Color Theory', 'Typography', 'UX Design'] },
];

export default function SubjectsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSug, setLoadingSug] = useState(false);

  const loadSuggestions = async (subjectId) => {
    const subject = SUBJECTS.find(s => s.id === subjectId);
    if (!subject) return;
    setLoadingSug(true);
    try {
      const { data } = await topicsAPI.getSuggestions({
        subject: subject.name,
        currentLevel: user?.difficultyLevel || 'beginner',
        studiedTopics: []
      });
      setSuggestions(data.suggestions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSug(false);
    }
  };

  const handleSelectSubject = (id) => {
    if (selected === id) {
      setSelected(null);
      setSuggestions([]);
    } else {
      setSelected(id);
      setSuggestions([]);
      loadSuggestions(id);
    }
  };

  const getDifficultyColor = (d) => {
    const m = { beginner: '#10b981', intermediate: '#f59e0b', advanced: '#ef4444' };
    return m[d] || '#8b5cf6';
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1><BookOpen size={22} className={styles.headerIcon} /> Subjects</h1>
        <p>Explore subjects and get AI-powered learning paths</p>
      </div>

      <div className={styles.subjectsGrid}>
        {SUBJECTS.map(subject => (
          <div key={subject.id}>
            <div
              className={`${styles.subjectCard} ${selected === subject.id ? styles.subjectActive : ''}`}
              style={{ '--subject-color': subject.color }}
              onClick={() => handleSelectSubject(subject.id)}
            >
              <div className={styles.subjectHeader}>
                <div className={styles.subjectIcon} style={{ background: `${subject.color}20`, border: `1px solid ${subject.color}40` }}>
                  <span>{subject.icon}</span>
                </div>
                <div className={styles.subjectInfo}>
                  <h3>{subject.name}</h3>
                  <p>{subject.desc}</p>
                </div>
                <ChevronRight size={16} className={`${styles.chevron} ${selected === subject.id ? styles.chevronOpen : ''}`} />
              </div>

              <div className={styles.topicTags}>
                {subject.topics.slice(0, 4).map(t => (
                  <span key={t} className={styles.topicTag}>{t}</span>
                ))}
                {subject.topics.length > 4 && (
                  <span className={styles.topicTag}>+{subject.topics.length - 4} more</span>
                )}
              </div>

              <div className={styles.subjectActions} onClick={e => e.stopPropagation()}>
                <button className={styles.chatBtn} onClick={() => navigate(`/chat?subject=${subject.id}`)}>
                  <MessageSquare size={14} /> Chat
                </button>
                <button className={styles.quizBtn} onClick={() => navigate(`/quiz`)}>
                  <Brain size={14} /> Quiz
                </button>
              </div>
            </div>

            {/* Expanded AI suggestions */}
            {selected === subject.id && (
              <div className={styles.suggestionsPanel}>
                <div className={styles.suggestionsHeader}>
                  <Lightbulb size={15} style={{ color: '#f59e0b' }} />
                  <span>AI-suggested learning path for {user?.difficultyLevel} level</span>
                </div>

                {loadingSug ? (
                  <div className={styles.sugLoading}>
                    <Loader2 size={20} className="spinning" style={{ color: 'var(--accent-bright)' }} />
                    <span>Getting personalized suggestions...</span>
                  </div>
                ) : suggestions.length > 0 ? (
                  <div className={styles.suggestionsList}>
                    {suggestions.map((s, i) => (
                      <div key={i} className={styles.suggestionItem}>
                        <div className={styles.sugStep}>{i + 1}</div>
                        <div className={styles.sugContent}>
                          <div className={styles.sugTop}>
                            <p className={styles.sugTopic}>{s.topic}</p>
                            <div className={styles.sugMeta}>
                              <span style={{ color: getDifficultyColor(s.difficulty), fontSize: '0.72rem', fontWeight: 600 }}>
                                {s.difficulty}
                              </span>
                              <span className={styles.sugTime}>~{s.estimatedHours}h</span>
                            </div>
                          </div>
                          <p className={styles.sugDesc}>{s.description}</p>
                        </div>
                        <button
                          className={styles.sugChatBtn}
                          onClick={() => navigate(`/chat?subject=${subject.id}&topic=${encodeURIComponent(s.topic)}`)}
                        >
                          Study <ChevronRight size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.noSuggestions}>Click a subject to get AI suggestions</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}