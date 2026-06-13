import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { progressAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  MessageSquare, Brain, TrendingUp, Target, Zap,
  Clock, CheckCircle, BookOpen, ArrowRight, Star, Trophy
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import styles from './DashboardPage.module.css';

const SUBJECTS = [
  { id: 'mathematics', label: 'Math', icon: '📐', color: '#6366f1' },
  { id: 'programming', label: 'Code', icon: '💻', color: '#8b5cf6' },
  { id: 'science', label: 'Science', icon: '🔬', color: '#06b6d4' },
  { id: 'history', label: 'History', icon: '📜', color: '#f59e0b' }
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
    <div className={styles.loadingState}>
      <div className="spinning" style={{width:36,height:36,border:'3px solid var(--border)',borderTopColor:'var(--accent-bright)',borderRadius:'50%'}} />
    </div>
  );

  const chartData = data?.weeklyActivity?.length > 0
    ? data.weeklyActivity.map(d => ({
        day: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
        xp: d.xp || 0
      }))
    : [{ day: 'Mon', xp: 0 }, { day: 'Tue', xp: 0 }, { day: 'Wed', xp: 0 }];

  return (
    <div className={styles.page}>
      {/* Hero greeting */}
      <div className={styles.hero}>
        <div className={styles.heroText}>
          <h1>Welcome back, <span className={styles.heroName}>{user?.name?.split(' ')[0]}</span> 👋</h1>
          <p>Ready to learn something new today?</p>
        </div>
        <div className={styles.heroActions}>
          <Link to="/chat" className={styles.heroBtn}>
            <MessageSquare size={16} /> Start learning
          </Link>
          <Link to="/quiz/generate" className={styles.heroBtnOutline}>
            <Brain size={16} /> Take a quiz
          </Link>
        </div>
      </div>

      {/* Level + XP card */}
      <div className={styles.xpCard}>
        <div className={styles.xpLeft}>
          <div className={styles.levelCircle}>
            <span className={styles.levelNum}>{level}</span>
            <span className={styles.levelLabel}>LVL</span>
          </div>
          <div>
            <p className={styles.xpTitle}>Level {level} Learner</p>
            <p className={styles.xpSub}>{user?.totalXP || 0} XP · {100 - xpProgress} XP to next level</p>
            <div className={styles.xpBarOuter}>
              <div className={styles.xpBarInner} style={{ width: `${xpProgress}%` }} />
            </div>
          </div>
        </div>
        {user?.streak?.current > 0 && (
          <div className={styles.streakBadge}>
            <span>🔥</span>
            <div>
              <p>{user.streak.current}</p>
              <p>day streak</p>
            </div>
          </div>
        )}
      </div>

      {/* Stats grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <MessageSquare size={20} className={styles.statIcon} style={{ color: '#8b5cf6' }} />
          <div className={styles.statValue}>{data?.stats?.conversations || data?.recentActivity?.conversations?.length || 0}</div>
          <div className={styles.statLabel}>Conversations</div>
        </div>
        <div className={styles.statCard}>
          <Brain size={20} className={styles.statIcon} style={{ color: '#06b6d4' }} />
          <div className={styles.statValue}>{data?.stats?.quizzes || data?.recentActivity?.quizzes?.length || 0}</div>
          <div className={styles.statLabel}>Quizzes</div>
        </div>
        <div className={styles.statCard}>
          <CheckCircle size={20} className={styles.statIcon} style={{ color: '#10b981' }} />
          <div className={styles.statValue}>{data?.progress?.accuracy || 0}%</div>
          <div className={styles.statLabel}>Accuracy</div>
        </div>
        <div className={styles.statCard}>
          <Clock size={20} className={styles.statIcon} style={{ color: '#f59e0b' }} />
          <div className={styles.statValue}>{Math.round((data?.progress?.totalTimeSpent || 0) / 60)}h</div>
          <div className={styles.statLabel}>Study time</div>
        </div>
      </div>

      <div className={styles.twoCol}>
        {/* Chart */}
        <div className={styles.chartCard}>
          <div className={styles.cardHeader}>
            <TrendingUp size={16} />
            <h3>Weekly XP</h3>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }}
                cursor={{ stroke: 'var(--border)' }}
              />
              <Area type="monotone" dataKey="xp" stroke="#8b5cf6" strokeWidth={2} fill="url(#xpGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Quick actions */}
        <div className={styles.actionsCard}>
          <div className={styles.cardHeader}>
            <Zap size={16} />
            <h3>Quick start</h3>
          </div>
          <div className={styles.actionsList}>
            {SUBJECTS.map(s => (
              <button key={s.id} className={styles.actionItem}
                onClick={() => navigate(`/chat?subject=${s.id}`)}>
                <span className={styles.actionIcon}>{s.icon}</span>
                <span>Study {s.label}</span>
                <ArrowRight size={14} className={styles.actionArrow} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent conversations */}
      {data?.recentActivity?.conversations?.length > 0 && (
        <div className={styles.recentCard}>
          <div className={styles.cardHeader}>
            <MessageSquare size={16} />
            <h3>Recent conversations</h3>
            <Link to="/chat" className={styles.seeAll}>See all</Link>
          </div>
          <div className={styles.recentList}>
            {data.recentActivity.conversations.slice(0, 3).map(c => (
              <Link key={c._id} to={`/chat/${c._id}`} className={styles.recentItem}>
                <div className={styles.recentIcon}>💬</div>
                <div className={styles.recentText}>
                  <p className={styles.recentTitle}>{c.title || 'Conversation'}</p>
                  <p className={styles.recentSub}>{c.subject} · {new Date(c.lastMessageAt).toLocaleDateString()}</p>
                </div>
                <ArrowRight size={14} className={styles.recentArrow} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Badges */}
      {user?.badges?.length > 0 && (
        <div className={styles.badgesCard}>
          <div className={styles.cardHeader}>
            <Trophy size={16} />
            <h3>Badges earned</h3>
          </div>
          <div className={styles.badgeGrid}>
            {user.badges.map(b => (
              <div key={b.id} className={styles.badge} title={b.description}>
                <span className={styles.badgeIcon}>{b.icon || '🏆'}</span>
                <span className={styles.badgeName}>{b.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}