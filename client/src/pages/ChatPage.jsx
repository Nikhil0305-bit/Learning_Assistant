import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { chatAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import {
  Send, Plus, Trash2, MessageSquare, ChevronDown,
  Sparkles, BookOpen, Brain, Bot, User, Loader2
} from 'lucide-react';
import styles from './ChatPage.module.css';

const SUGGESTED_PROMPTS = [
  "Explain recursion with a simple example",
  "What is the difference between HTTP and HTTPS?",
  "How does gradient descent work in machine learning?",
  "Explain the Pythagorean theorem visually",
  "What caused World War I?",
  "Teach me about DNA replication"
];

const SUBJECTS = ['General', 'Mathematics', 'Programming', 'Science', 'History', 'Economics'];

export default function ChatPage() {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentConvId, setCurrentConvId] = useState(conversationId || null);
  const [subject, setSubject] = useState(searchParams.get('subject') || 'General');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  // Load conversations list
  useEffect(() => {
    chatAPI.getConversations({ limit: 30 })
      .then(r => setConversations(r.data.conversations))
      .catch(console.error);
  }, []);

  // Load specific conversation
  useEffect(() => {
    if (conversationId) {
      setCurrentConvId(conversationId);
      chatAPI.getConversation(conversationId)
        .then(r => {
          setMessages(r.data.conversation.messages);
          setSubject(r.data.conversation.subject || 'General');
        })
        .catch(() => navigate('/chat'));
    }
  }, [conversationId, navigate]);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg, createdAt: new Date() }]);
    setLoading(true);

    try {
      const { data } = await chatAPI.sendMessage({
        message: msg,
        conversationId: currentConvId,
        subject,
        difficulty: user?.difficultyLevel
      });

      setMessages(prev => [...prev, { role: 'assistant', ...data.message }]);
      setCurrentConvId(data.conversationId);

      if (!currentConvId) {
        navigate(`/chat/${data.conversationId}`, { replace: true });
        // Refresh conversations list
        chatAPI.getConversations({ limit: 30 })
          .then(r => setConversations(r.data.conversations))
          .catch(console.error);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `❌ Error: ${err.response?.data?.error || 'Something went wrong. Please try again.'}`,
        createdAt: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setCurrentConvId(null);
    navigate('/chat');
  };

  const deleteConversation = async (id, e) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await chatAPI.deleteConversation(id);
      setConversations(prev => prev.filter(c => c._id !== id));
      if (currentConvId === id) startNewChat();
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={styles.chatLayout}>
      {/* Conversation sidebar */}
      <aside className={`${styles.convSidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <span>Conversations</span>
          <button className={styles.newChatBtn} onClick={startNewChat} title="New chat">
            <Plus size={16} />
          </button>
        </div>

        <div className={styles.subjectFilter}>
          <select value={subject} onChange={e => setSubject(e.target.value)} style={{ width: '100%', fontSize: '0.8rem' }}>
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className={styles.convList}>
          {conversations.length === 0 ? (
            <p className={styles.emptyConvs}>No conversations yet</p>
          ) : conversations.map(c => (
            <div
              key={c._id}
              className={`${styles.convItem} ${c._id === currentConvId ? styles.activeConv : ''}`}
              onClick={() => navigate(`/chat/${c._id}`)}
            >
              <MessageSquare size={13} className={styles.convIcon} />
              <div className={styles.convInfo}>
                <span className={styles.convTitle}>{c.title || 'Conversation'}</span>
                <span className={styles.convMeta}>{c.subject} · {c.messageCount} msgs</span>
              </div>
              <button className={styles.deleteConvBtn} onClick={(e) => deleteConversation(c._id, e)}>
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main chat area */}
      <div className={styles.chatMain}>
        {/* Header */}
        <div className={styles.chatHeader}>
          <button className={styles.sidebarToggle} onClick={() => setSidebarOpen(!sidebarOpen)}>
            <MessageSquare size={16} />
            <span>Chats</span>
            <ChevronDown size={14} className={sidebarOpen ? styles.rotated : ''} />
          </button>
          <div className={styles.headerCenter}>
            <Bot size={16} className={styles.botIcon} />
            <span>LearnBot</span>
            <span className={styles.subjectPill}>{subject}</span>
          </div>
          <button className={styles.newChatHeaderBtn} onClick={startNewChat}>
            <Plus size={15} /> New
          </button>
        </div>

        {/* Messages */}
        <div className={styles.messages}>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}><Sparkles size={32} /></div>
              <h2>Ask me anything</h2>
              <p>I'm your AI learning assistant. I can explain concepts, work through problems, and help you understand any subject.</p>
              <div className={styles.suggestions}>
                {SUGGESTED_PROMPTS.map((p, i) => (
                  <button key={i} className={styles.suggestionBtn} onClick={() => sendMessage(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={`${styles.message} ${styles[msg.role]} fade-in`}>
                <div className={styles.msgAvatar}>
                  {msg.role === 'user'
                    ? <User size={16} />
                    : <Bot size={16} />
                  }
                </div>
                <div className={styles.msgContent}>
                  {msg.role === 'assistant' ? (
                    <ReactMarkdown
                      components={{
                        code({ node, inline, className, children, ...props }) {
                          const match = /language-(\w+)/.exec(className || '');
                          return !inline && match ? (
                            <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" {...props}>
                              {String(children).replace(/\n$/, '')}
                            </SyntaxHighlighter>
                          ) : (
                            <code className={styles.inlineCode} {...props}>{children}</code>
                          );
                        }
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  ) : (
                    <p>{msg.content}</p>
                  )}
                  <span className={styles.msgTime}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className={`${styles.message} ${styles.assistant} fade-in`}>
              <div className={styles.msgAvatar}><Bot size={16} /></div>
              <div className={styles.typingIndicator}>
                <span /><span /><span />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className={styles.inputArea}>
          <div className={styles.inputWrapper}>
            <textarea
              ref={textareaRef}
              className={styles.chatInput}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything... (Enter to send, Shift+Enter for new line)"
              rows={1}
              style={{ resize: 'none' }}
              disabled={loading}
            />
            <button
              className={styles.sendBtn}
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              title="Send message"
            >
              {loading ? <Loader2 size={18} className="spinning" /> : <Send size={18} />}
            </button>
          </div>
          <p className={styles.inputHint}>
            <Sparkles size={11} /> Powered by Claude AI · Be specific for better answers
          </p>
        </div>
      </div>
    </div>
  );
}