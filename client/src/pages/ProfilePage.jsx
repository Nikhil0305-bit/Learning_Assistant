import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import { User, Mail, Shield, Target, BookOpen, Save, Lock, Check, AlertCircle } from 'lucide-react';
import styles from './ProfilePage.module.css';

const SUBJECTS = ['Mathematics', 'Programming', 'Science', 'History', 'Languages', 'Economics', 'Philosophy', 'Arts & Design'];
const LEVELS = ['beginner', 'intermediate', 'advanced'];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [profile, setProfile] = useState({
    name: user?.name || '',
    difficultyLevel: user?.difficultyLevel || 'beginner',
    preferredSubjects: user?.preferredSubjects || [],
    learningGoals: user?.learningGoals?.join('\n') || '',
  });

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const toggleSubject = (s) => {
    setProfile(p => ({
      ...p,
      preferredSubjects: p.preferredSubjects.includes(s)
        ? p.preferredSubjects.filter(x => x !== s)
        : [...p.preferredSubjects, s]
    }));
  };

  const saveProfile = async () => {
    setSaving(true); setError(''); setSuccess('');
    try {
      const { data } = await authAPI.updateProfile({
        name: profile.name,
        difficultyLevel: profile.difficultyLevel,
        preferredSubjects: profile.preferredSubjects,
        learningGoals: profile.learningGoals.split('\n').filter(Boolean),
      });
      updateUser(data.user);
      setSuccess('Profile saved successfully!');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async () => {
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    if (passwords.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setSaving(true); setError(''); setSuccess('');
    try {
      await authAPI.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setSuccess('Password changed successfully!');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const level = user ? Math.floor(user.totalXP / 100) + 1 : 1;

  return (
    <div className={styles.page}>
      {/* Profile hero */}
      <div className={styles.hero}>
        <div className={styles.avatarLarge}>
          {user?.name?.[0]?.toUpperCase() || 'U'}
        </div>
        <div>
          <h1>{user?.name}</h1>
          <p className={styles.heroSub}>Level {level} Learner · {user?.totalXP || 0} XP</p>
          <div className={styles.heroBadges}>
            <span className={styles.levelBadge}>Lv.{level}</span>
            <span className={styles.diffBadge}>{user?.difficultyLevel}</span>
            {user?.streak?.current > 0 && (
              <span className={styles.streakBadge}>🔥 {user.streak.current} day streak</span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${tab === 'profile' ? styles.tabActive : ''}`} onClick={() => setTab('profile')}>
          <User size={15} /> Profile
        </button>
        <button className={`${styles.tab} ${tab === 'security' ? styles.tabActive : ''}`} onClick={() => setTab('security')}>
          <Lock size={15} /> Security
        </button>
      </div>

      {/* Feedback banners */}
      {success && (
        <div className={styles.successBanner}>
          <Check size={16} /> {success}
        </div>
      )}
      {error && (
        <div className={styles.errorBanner}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {tab === 'profile' && (
        <div className={styles.formCard}>
          <div className={styles.section}>
            <h3><User size={16} /> Personal info</h3>
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <label>Display name</label>
                <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  placeholder="Your name" />
              </div>
              <div className={styles.field}>
                <label>Email</label>
                <input value={user?.email || ''} disabled className={styles.disabledInput} />
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h3><Target size={16} /> Learning level</h3>
            <div className={styles.levelSelector}>
              {LEVELS.map(l => (
                <button key={l} type="button"
                  className={`${styles.levelOption} ${profile.difficultyLevel === l ? styles.levelActive : ''}`}
                  onClick={() => setProfile(p => ({ ...p, difficultyLevel: l }))}>
                  <span className={styles.levelEmoji}>{l === 'beginner' ? '🌱' : l === 'intermediate' ? '🚀' : '⚡'}</span>
                  <span>{l.charAt(0).toUpperCase() + l.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.section}>
            <h3><BookOpen size={16} /> Preferred subjects</h3>
            <div className={styles.subjectsGrid}>
              {SUBJECTS.map(s => (
                <button key={s} type="button"
                  className={`${styles.subjectChip} ${profile.preferredSubjects.includes(s) ? styles.chipActive : ''}`}
                  onClick={() => toggleSubject(s)}>
                  {profile.preferredSubjects.includes(s) && <Check size={12} />}
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.section}>
            <h3>📋 Learning goals</h3>
            <p className={styles.fieldHint}>One goal per line</p>
            <textarea
              value={profile.learningGoals}
              onChange={e => setProfile(p => ({ ...p, learningGoals: e.target.value }))}
              placeholder={"Master Python in 3 months\nUnderstand calculus fundamentals\nLearn world history"}
              rows={4}
            />
          </div>

          <button className={styles.saveBtn} onClick={saveProfile} disabled={saving}>
            {saving ? 'Saving...' : <><Save size={15} /> Save changes</>}
          </button>
        </div>
      )}

      {tab === 'security' && (
        <div className={styles.formCard}>
          <div className={styles.section}>
            <h3><Shield size={16} /> Change password</h3>
            <div className={styles.passwordFields}>
              <div className={styles.field}>
                <label>Current password</label>
                <input type="password" value={passwords.currentPassword} placeholder="Enter current password"
                  onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))} />
              </div>
              <div className={styles.field}>
                <label>New password</label>
                <input type="password" value={passwords.newPassword} placeholder="Min. 6 characters"
                  onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))} />
              </div>
              <div className={styles.field}>
                <label>Confirm new password</label>
                <input type="password" value={passwords.confirmPassword} placeholder="Repeat new password"
                  onChange={e => setPasswords(p => ({ ...p, confirmPassword: e.target.value }))} />
              </div>
            </div>
          </div>
          <button className={styles.saveBtn} onClick={changePassword} disabled={saving}>
            {saving ? 'Updating...' : <><Lock size={15} /> Update password</>}
          </button>
        </div>
      )}
    </div>
  );
}