import React, { useState, useEffect } from 'react';
import { progressAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  TrendingUp, Clock, Target, CheckCircle,
  MessageSquare, Brain, Zap, Award, Flame
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, RadialBarChart, RadialBar
} from 'recharts';
import styles from './ProgressPage.module.css';

const BADGE_RULES = [
  { id: 'first_chat', icon: '💬', name: 'First Chat', desc: 'Started first conversation' },
  { id: 'quiz_master', icon: '🧠', name: 'Quiz Master', desc: 'Scored 100% on a quiz' },
  { id: 'streak_7', icon: '🔥', name: 'Week Streak', desc: '7-day learning streak' },
  { id: 'xp_100', icon: '⚡', name: 'Power Learner', desc: 'Earned 100 XP' },
  { id: 'xp_500', icon: '🚀', name: 'Rocket Scholar', desc: 'Earned 500 XP' },
];

export default function ProgressPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    progressAPI.getDashboard()
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const level = user ? Math.floor(user.totalXP / 100) + 1 : 1;
  const xpProgress = user ? (user.totalXP % 100) : 0;

  if (loading) return (
    <div className={styles.loading}>
      <div className="spinning" style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent-bright)', borderRadius: '50%' }} />
    </div>
  );

  const weeklyData = data?.weeklyActivity?.length > 0
    ? data.weeklyActivity.map(d => ({
        day: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
        xp: d.xp || 0,
        quizzes: d.quizzes || 0,
      }))
    : Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        return { day: d.toLocaleDateString('en', { weekday: 'short' }), xp: 0, quizzes: 0 };
      });

  const accuracy = data?.progress?.accuracy || 0;
  const radialData = [{ name: 'Accuracy', value: accuracy, fill: '#8b5cf6' }];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1><TrendingUp size={22} className={styles.headerIcon} /> Progress</h1>
        <p>Track your learning journey over time</p>
      </div>

      {/* Level & XP hero */}
      <div className={styles.levelCard}>
        <div className={styles.levelLeft}>
          <div className={styles.levelBadge}>
            <span className={styles.levelNum}>{level}</span>
            <span className={styles.levelLabel}>LVL</span>
          </div>
          <div>
            <h2>Level {level} — <span className={styles.levelTitle}>
              {level < 5 ? 'Beginner' : level < 10 ? 'Explorer' : level < 20 ? 'Scholar' : 'Master'}
            </span></h2>
            <p className={styles.xpSub}>{user?.totalXP || 0} total XP · {100 - xpProgress} XP to level {level + 1}</p>
            <div className={styles.xpBarOuter}>
              <div className={styles.xpBarInner} style={{ width: `${xpProgress}%` }} />
            </div>
          </div>
        </div>
        {user?.streak?.current > 0 && (
          <div className={styles.streakBox}>
            <Flame size={24} style={{ color: '#f59e0b' }} />
            <div>
              <p className={styles.streakNum}>{user.streak.current}</p>
              <p className={styles.streakLabel}>day streak</p>
              <p className={styles.streakBest}>Best: {user.streak.longest}</p>
            </div>
          </div>
        )}
      </div>

      {/* Key stats */}
      <div className={styles.statsGrid}>
        {[
          { icon: <MessageSquare size={20} />, value: data?.recentActivity?.conversations?.length || 0, label: 'Conversations', color: '#8b5cf6' },
          { icon: <Brain size={20} />, value: data?.progress?.totalQuizzesCompleted || 0, label: 'Quizzes completed', color: '#06b6d4' },
          { icon: <CheckCircle size={20} />, value: `${accuracy}%`, label: 'Accuracy', color: '#10b981' },
          { icon: <Clock size={20} />, value: `${Math.round((data?.progress?.totalTimeSpent || 0) / 60)}h`, label: 'Study time', color: '#f59e0b' },
          { icon: <Target size={20} />, value: data?.progress?.totalQuestionsAnswered || 0, label: 'Questions answered', color: '#ef4444' },
          { icon: <Zap size={20} />, value: user?.totalXP || 0, label: 'Total XP', color: '#a855f7' },
        ].map((s, i) => (
          <div key={i} className={styles.statCard}>
            <div style={{ color: s.color }}>{s.icon}</div>
            <div className={styles.statValue}>{s.value}</div>
            <div className={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className={styles.chartsRow}>
        {/* XP over time */}
        <div className={styles.chartCard}>
          <div className={styles.cardTitle}><Zap size={15} /> Weekly XP</div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="xpG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Area type="monotone" dataKey="xp" stroke="#8b5cf6" strokeWidth={2} fill="url(#xpG)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Quizzes bar */}
        <div className={styles.chartCard}>
          <div className={styles.cardTitle}><Brain size={15} /> Quizzes per day</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
              <Bar dataKey="quizzes" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Accuracy radial */}
        <div className={styles.chartCard}>
          <div className={styles.cardTitle}><Target size={15} /> Quiz accuracy</div>
          <div className={styles.radialWrapper}>
            <ResponsiveContainer width="100%" height={160}>
              <RadialBarChart innerRadius="60%" outerRadius="90%" data={radialData} startAngle={90} endAngle={-270}>
                <RadialBar background={{ fill: 'var(--bg-elevated)' }} dataKey="value" cornerRadius={8} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className={styles.radialCenter}>
              <span className={styles.radialValue}>{accuracy}%</span>
              <span className={styles.radialLabel}>correct</span>
            </div>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className={styles.badgesCard}>
        <div className={styles.cardTitle}><Award size={15} /> Badges</div>
        <div className={styles.badgesGrid}>
          {BADGE_RULES.map(b => {
            const earned = user?.badges?.some(ub => ub.id === b.id);
            return (
              <div key={b.id} className={`${styles.badge} ${earned ? styles.badgeEarned : styles.badgeLocked}`}>
                <span className={styles.badgeEmoji}>{earned ? b.icon : '🔒'}</span>
                <p className={styles.badgeName}>{b.name}</p>
                <p className={styles.badgeDesc}>{b.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}