import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import styles from './AuthPages.module.css';

const SUBJECTS = ['Mathematics', 'Programming', 'Science', 'History', 'Languages', 'Economics'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '',
    difficultyLevel: 'beginner',
    preferredSubjects: []
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleSubject = (s) => {
    setForm(f => ({
      ...f,
      preferredSubjects: f.preferredSubjects.includes(s)
        ? f.preferredSubjects.filter(x => x !== s)
        : [...f.preferredSubjects, s]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError('Name, email, and password are required');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authWrapper}>
      <div className={styles.authBg}>
        <div className={styles.blob1} />
        <div className={styles.blob2} />
      </div>

      <div className={styles.authCard}>
        <div className={styles.authLogo}>
          <div className={styles.logoIcon}><Zap size={22} /></div>
          <span>LearnBot</span>
        </div>

        <div className={styles.authHeader}>
          <h1>Start learning</h1>
          <p>Create your free AI learning account</p>
        </div>

        {error && <div className={styles.errorBanner}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.authForm}>
          <div className={styles.field}>
            <label>Your name</label>
            <div className={styles.inputWrapper}>
              <User size={16} className={styles.inputIcon} />
              <input type="text" placeholder="Alex Johnson" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
          </div>

          <div className={styles.field}>
            <label>Email</label>
            <div className={styles.inputWrapper}>
              <Mail size={16} className={styles.inputIcon} />
              <input type="email" placeholder="you@example.com" value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
          </div>

          <div className={styles.field}>
            <label>Password</label>
            <div className={styles.inputWrapper}>
              <Lock size={16} className={styles.inputIcon} />
              <input type={showPassword ? 'text' : 'password'} placeholder="Min. 6 characters"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
              <button type="button" className={styles.eyeBtn}
                onClick={() => setShowPassword(!showPassword)} tabIndex={-1}>
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label>Your level</label>
            <div className={styles.levelSelector}>
              {LEVELS.map(l => (
                <button key={l} type="button"
                  className={`${styles.levelOption} ${form.difficultyLevel === l ? styles.selected : ''}`}
                  onClick={() => setForm(f => ({ ...f, difficultyLevel: l }))}>
                  {l.charAt(0).toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label>Interests (optional)</label>
            <div className={styles.subjectGrid}>
              {SUBJECTS.map(s => (
                <button key={s} type="button"
                  className={`${styles.subjectChip} ${form.preferredSubjects.includes(s) ? styles.selected : ''}`}
                  onClick={() => toggleSubject(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? <span className={styles.btnLoader} /> : <>Create account <ArrowRight size={16} /></>}
          </button>
        </form>

        <p className={styles.authSwitch}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}