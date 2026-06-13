import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, MessageSquare, Brain, TrendingUp,
  BookOpen, User, LogOut, Menu, X, Zap, ChevronRight
} from 'lucide-react';
import styles from './Layout.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/chat', icon: MessageSquare, label: 'AI Chat' },
  { to: '/quiz', icon: Brain, label: 'Quizzes' },
  { to: '/progress', icon: TrendingUp, label: 'Progress' },
  { to: '/subjects', icon: BookOpen, label: 'Subjects' },
  { to: '/profile', icon: User, label: 'Profile' }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const level = user ? Math.floor(user.totalXP / 100) + 1 : 1;
  const xpProgress = user ? (user.totalXP % 100) : 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className={styles.layout}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        {/* Logo */}
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <Zap size={18} />
          </div>
          <span className={styles.logoText}>LearnBot</span>
        </div>

        {/* User card */}
        {user && (
          <div className={styles.userCard}>
            <div className={styles.userAvatar}>
              {user.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className={styles.userInfo}>
              <p className={styles.userName}>{user.name}</p>
              <div className={styles.levelBadge}>
                <span>Lv.{level}</span>
                <span className={styles.xpText}>{user.totalXP} XP</span>
              </div>
              <div className={styles.xpBar}>
                <div className={styles.xpFill} style={{ width: `${xpProgress}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className={styles.nav}>
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} />
              <span>{label}</span>
              <ChevronRight size={14} className={styles.chevron} />
            </NavLink>
          ))}
        </nav>

        {/* Streak */}
        {user?.streak?.current > 0 && (
          <div className={styles.streakCard}>
            <span className={styles.streakFire}>🔥</span>
            <div>
              <p className={styles.streakCount}>{user.streak.current} day streak</p>
              <p className={styles.streakLabel}>Keep it up!</p>
            </div>
          </div>
        )}

        {/* Logout */}
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </aside>

      {/* Main content */}
      <div className={styles.main}>
        {/* Mobile header */}
        <header className={styles.mobileHeader}>
          <button className={styles.menuBtn} onClick={() => setSidebarOpen(true)}>
            <Menu size={20} />
          </button>
          <div className={styles.mobileLogo}>
            <Zap size={16} /> LearnBot
          </div>
          <div className={styles.mobileXP}>{user?.totalXP || 0} XP</div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}