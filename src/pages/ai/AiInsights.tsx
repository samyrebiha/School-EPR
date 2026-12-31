import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  TrendingUp,
  Users,
  AlertTriangle,
  Wallet,
  Key,
  CheckCircle2,
  Trash2,
  Loader2,
  Copy,
  Check,
  History,
  Plus,
  MessageSquare,
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useData } from '../../contexts/DataContext';
import { useSchool } from '../../contexts/SchoolContext';
import { useToast } from '../../contexts/ToastContext';
import {
  AiChatMessage,
  askSchoolGeminiAi,
  buildSchoolAiSummary,
  getSavedGeminiApiKey,
  saveGeminiApiKey,
} from '../../services/aiService';

const QUICK_PROMPTS = [
  {
    id: 'overall',
    label: 'تقرير الأداء الشامل',
    prompt:
      'قدّم لي تقريراً شاملاً ومختصراً عن أداء المدرسة اليوم: نسبة التسديد، الديون، الأفواج الأكثر نشاطاً، وأهم 3 خطوات عملية يجب تنفيذها الآن.',
  },
  {
    id: 'debts',
    label: 'تحليل الديون والمتأخرين',
    prompt:
      'حلّل وضعية الديون والتلاميذ غير الخالصين في كل فوج، وحدد التلاميذ الذين وصلوا للحد الأقصى بالدين أو أنهوا حصصهم ويحتاجون متابعة فورية.',
  },
  {
    id: 'groups',
    label: 'مقارنة الأفواج والأساتذة',
    prompt:
      'قارن بين الأفواج والأساتذة من حيث عدد التلاميذ، الحضور، ونسبة التحصيل المالي، وأشر إلى الأفواج التي تحتاج دعماً أو متابعة.',
  },
  {
    id: 'plan',
    label: 'خطة رفع التحصيل والالتزام',
    prompt:
      'بناءً على الأرقام الحالية، اقترح خطة عملية بسيطة من 5 نقاط لتقليل الديون ورفع التزام التلاميذ بالحضور والتجديد.',
  },
];

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} style={{ fontWeight: 800, color: 'var(--color-text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          style={{
            padding: '1px 6px',
            borderRadius: '6px',
            backgroundColor: 'rgba(23, 107, 103, 0.1)',
            color: 'var(--color-primary)',
            fontSize: '0.84em',
            fontFamily: 'monospace',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedAiResponse: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: 1.75 }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} style={{ height: '4px' }} />;
        }

        if (/^-{3,}$/.test(line)) {
          return (
            <hr
              key={idx}
              style={{
                border: 'none',
                borderTop: '1px dashed var(--color-border)',
                margin: '6px 0',
              }}
            />
          );
        }

        const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
        if (headingMatch) {
          const level = headingMatch[1].length;
          return (
            <div
              key={idx}
              style={{
                marginTop: idx === 0 ? '0px' : '10px',
                paddingRight: '10px',
                borderRight: '3px solid var(--color-primary)',
                fontWeight: 800,
                fontSize: level === 1 ? '1.08rem' : level === 2 ? '1rem' : '0.95rem',
                color: 'var(--color-primary)',
              }}
            >
              {renderInlineMarkdown(headingMatch[2])}
            </div>
          );
        }

        const bulletMatch = line.match(/^[*\-•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                paddingRight: '6px',
              }}
            >
              <span
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary)',
                  marginTop: '9px',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1 }}>{renderInlineMarkdown(bulletMatch[1])}</div>
            </div>
          );
        }

        const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
        if (numMatch) {
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                paddingRight: '4px',
              }}
            >
              <span
                style={{
                  minWidth: '22px',
                  height: '22px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(23, 107, 103, 0.12)',
                  color: 'var(--color-primary)',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '2px',
                  flexShrink: 0,
                }}
              >
                {numMatch[1]}
              </span>
              <div style={{ flex: 1 }}>{renderInlineMarkdown(numMatch[2])}</div>
            </div>
          );
        }

        return <div key={idx}>{renderInlineMarkdown(line)}</div>;
      })}
    </div>
  );
};

const AI_CONVERSATIONS_STORAGE_KEY = 'school_ai_conversations_v1';

interface SavedAiConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

function loadSavedConversations(): SavedAiConversation[] {
  try {
    const raw = localStorage.getItem(AI_CONVERSATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistConversations(items: SavedAiConversation[]): void {
  try {
    localStorage.setItem(AI_CONVERSATIONS_STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}

export const AiInsights: React.FC = () => {
  const { courses, teachers } = useData();
  const { currentSchool } = useSchool();
  const { success, error: showError } = useToast();

  const [conversations, setConversations] = useState<SavedAiConversation[]>(() => loadSavedConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initial = loadSavedConversations();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [messages, setMessages] = useState<AiChatMessage[]>(() => {
    const initial = loadSavedConversations();
    return initial.length > 0 ? initial[0].messages : [];
  });
  const [showHistory, setShowHistory] = useState(false);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showKeyBox, setShowKeyBox] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => getSavedGeminiApiKey());
  const [needsKeyHint, setNeedsKeyHint] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const saveMessagesToHistory = (nextMsgs: AiChatMessage[], targetId?: string | null) => {
    if (nextMsgs.length === 0) return;
    const firstUserMsg = nextMsgs.find((m) => m.role === 'user')?.text || 'محادثة جديدة';
    const title = firstUserMsg.length > 44 ? `${firstUserMsg.slice(0, 44)}...` : firstUserMsg;
    const nowIso = new Date().toISOString();
    const convId = targetId || activeConversationId || `conv-${Date.now()}`;

    setActiveConversationId(convId);
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === convId);
      const updated = exists
        ? prev.map((c) => (c.id === convId ? { ...c, title, updatedAt: nowIso, messages: nextMsgs } : c))
        : [{ id: convId, title, updatedAt: nowIso, messages: nextMsgs }, ...prev];
      const sorted = [...updated].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      persistConversations(sorted);
      return sorted;
    });
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInputPrompt('');
  };

  const handleSelectConversation = (conv: SavedAiConversation) => {
    setActiveConversationId(conv.id);
    setMessages(conv.messages);
    setShowHistory(false);
  };

  const handleDeleteConversation = (convId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== convId);
      persistConversations(filtered);
      if (activeConversationId === convId) {
        if (filtered.length > 0) {
          setActiveConversationId(filtered[0].id);
          setMessages(filtered[0].messages);
        } else {
          setActiveConversationId(null);
          setMessages([]);
        }
      }
      return filtered;
    });
  };

  const handleClearAllConversations = () => {
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
    persistConversations([]);
    setShowHistory(false);
    success('تم حذف جميع المحادثات السابقة بنجاح.', 'تم المسح');
  };

  const handleCopyReply = (text: string, idx: number) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    }).catch(() => {});
  };

  const schoolSummary = useMemo(
    () => buildSchoolAiSummary(currentSchool?.name || 'مدرسة النور', courses, teachers),
    [currentSchool?.name, courses, teachers]
  );

  const handleSaveKey = () => {
    saveGeminiApiKey(apiKeyInput);
    setNeedsKeyHint(false);
    setShowKeyBox(false);
    success('تم حفظ مفتاح Gemini API محلياً بنجاح.', 'تم الحفظ');
  };

  const handleSendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    const nextHistory: AiChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInputPrompt('');
    setIsLoading(true);
    setNeedsKeyHint(false);

    const res = await askSchoolGeminiAi({
      prompt: trimmed,
      schoolContext: schoolSummary,
      history: messages,
    });

    setIsLoading(false);

    if (res.needsKey) {
      setNeedsKeyHint(true);
      setShowKeyBox(true);
      setMessages(messages);
      showError(res.error || 'يرجى ضبط مفتاح Gemini API أولاً.', 'المفتاح مطلوب');
      return;
    }

    if (res.error) {
      showError(res.error, 'تعذر التحليل');
      setMessages([
        ...nextHistory,
        { role: 'model', text: `⚠️ ${res.error}` },
      ]);
      return;
    }

    const finalMsgs: AiChatMessage[] = [
      ...nextHistory,
      { role: 'model', text: res.reply || 'لم يتم استلام رد.' },
    ];
    setMessages(finalMsgs);
    saveMessagesToHistory(finalMsgs, activeConversationId);
  };

  const { totals } = schoolSummary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <style>{`
        @keyframes aiMessageEnter {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.99);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes aiDotPulse {
          0%, 80%, 100% {
            transform: scale(0.6);
            opacity: 0.4;
          }
          40% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes aiShimmerLine {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .ai-msg-enter {
          animation: aiMessageEnter 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .ai-shimmer-bar {
          height: 3px;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(23,107,103,0.12) 0%, var(--color-primary) 50%, rgba(23,107,103,0.12) 100%);
          background-size: 200% 100%;
          animation: aiShimmerLine 2.2s linear infinite;
        }
        @keyframes aiWaveBar {
          0%, 100% {
            transform: scaleY(0.28);
            opacity: 0.55;
          }
          50% {
            transform: scaleY(1);
            opacity: 1;
          }
        }
        @keyframes aiWaveGlow {
          0%, 100% {
            transform: translateX(0) scaleY(1);
            opacity: 0.7;
          }
          50% {
            transform: translateX(-18px) scaleY(1.18);
            opacity: 1;
          }
        }
        .ai-wave-bar {
          width: 4px;
          height: 28px;
          border-radius: 999px;
          background: linear-gradient(180deg, #06b6d4 0%, #176B67 55%, #3b82f6 100%);
          transform-origin: center;
          animation: aiWaveBar 1.1s ease-in-out infinite;
        }
        .ai-wave-svg {
          animation: aiWaveGlow 3s ease-in-out infinite;
        }
      `}</style>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.375rem',
              fontWeight: 800,
              color: 'var(--color-text-primary)',
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              margin: 0,
            }}
          >
            <Sparkles size={22} color="var(--color-primary)" />
            <span>المساعد الذكي لتحليل الأداء</span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '2px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(23, 107, 103, 0.12)',
                color: 'var(--color-primary)',
                border: '1px solid rgba(23, 107, 103, 0.25)',
              }}
            >
              النسخة التجريبية
            </span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            تحليل فوري لبيانات الحضور، الأفواج، الديون، وأداء المدرسة بالذكاء الاصطناعي.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="primary"
            size="sm"
            rightIcon={<Plus size={15} />}
            onClick={handleNewConversation}
          >
            محادثة جديدة
          </Button>
          <Button
            variant={showHistory ? 'primary' : 'secondary'}
            size="sm"
            rightIcon={<History size={15} />}
            onClick={() => setShowHistory((v) => !v)}
          >
            سجل المحادثات ({conversations.length})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            rightIcon={<Key size={15} />}
            onClick={() => setShowKeyBox((v) => !v)}
          >
            {apiKeyInput ? 'مفتاح Gemini محفوظ' : 'إعداد مفتاح Gemini'}
          </Button>
          {conversations.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<Trash2 size={15} />}
              onClick={handleClearAllConversations}
            >
              حذف الكل
            </Button>
          )}
        </div>
      </div>

      {/* Saved Conversations History Panel */}
      {showHistory && (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <History size={16} color="var(--color-primary)" />
                <span>سجل المحادثات السابقة ({conversations.length})</span>
              </div>
              {conversations.length > 0 && (
                <Button variant="ghost" size="sm" rightIcon={<Trash2 size={14} />} onClick={handleClearAllConversations}>
                  حذف كل السجل
                </Button>
              )}
            </div>

            {conversations.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', padding: '12px 0' }}>
                لا توجد محادثات محفوظة بعد.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '240px', overflowY: 'auto' }}>
                {conversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: `1px solid ${isActive ? 'var(--color-primary)' : 'var(--color-border)'}`,
                        backgroundColor: isActive ? 'rgba(23, 107, 103, 0.08)' : 'var(--color-bg-surface-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        <MessageSquare size={15} color="var(--color-primary)" />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {conv.title}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>
                            {new Date(conv.updatedAt).toLocaleString('ar-DZ')} • {conv.messages.length} رسائل
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        title="حذف هذه المحادثة"
                        onClick={(e) => handleDeleteConversation(conv.id, e)}
                        style={{
                          padding: '6px',
                          borderRadius: '8px',
                          border: '1px solid var(--color-border)',
                          backgroundColor: 'var(--color-bg-surface)',
                          color: '#dc2626',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Optional Gemini Key Box */}
      {(showKeyBox || needsKeyHint) && (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--color-text-primary)' }}>
              إعداد مفتاح Gemini API
            </div>
            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              إذا كنت تنشر على <strong>Vercel</strong> يمكنك إضافة المتغير <code>GEMINI_API_KEY</code> في إعدادات Vercel ليعمل تلقائياً للجميع، أو يمكنك إدخال مفتاحك هنا للاستخدام المباشر على هذا الجهاز:
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                dir="ltr"
                style={{
                  flex: 1,
                  minWidth: '240px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.875rem',
                }}
              />
              <Button variant="primary" size="sm" rightIcon={<CheckCircle2 size={15} />} onClick={handleSaveKey}>
                حفظ المفتاح
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Live Snapshot KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '12px',
        }}
      >
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={20} color="var(--color-primary)" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>التلاميذ النشطون</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{totals.activeStudents}</div>
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <TrendingUp size={20} color="#16a34a" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>نسبة التسديد</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#16a34a' }}>
                {totals.collectionRatePercent}%
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wallet size={20} color="#dc2626" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>إجمالي الديون</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#dc2626' }}>
                {totals.totalDebtDzd.toLocaleString('fr-DZ')} دج
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={20} color="#d97706" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>حالات تحتاج متابعة</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#d97706' }}>
                {schoolSummary.attentionStudents.length}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Prompts */}
      <Card>
        <div style={{ marginBottom: '10px', fontWeight: 700, fontSize: '0.9rem' }}>
          تحليلات جاهزة بضغطة زر:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {QUICK_PROMPTS.map((qp) => (
            <Button
              key={qp.id}
              variant="secondary"
              size="sm"
              disabled={isLoading}
              rightIcon={<Sparkles size={14} />}
              onClick={() => handleSendPrompt(qp.prompt)}
            >
              {qp.label}
            </Button>
          ))}
        </div>
      </Card>

      {/* Conversation Area */}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              minHeight: '260px',
              maxHeight: '480px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '4px',
            }}
          >
            {messages.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 16px',
                  color: 'var(--color-text-secondary)',
                  fontSize: '0.9rem',
                }}
              >
                اختر أحد أزرار التحليل السريع أعلاه أو اكتب سؤالك هنا ليقوم الذكاء الاصطناعي بتحليل بيانات مدرستك فوراً.
              </div>
            ) : (
              messages.map((msg, idx) =>
                msg.role === 'user' ? (
                  <div
                    key={idx}
                    className="ai-msg-enter"
                    style={{
                      alignSelf: 'flex-start',
                      maxWidth: '82%',
                      padding: '10px 15px',
                      borderRadius: '14px 14px 4px 14px',
                      backgroundColor: 'var(--color-primary)',
                      color: '#ffffff',
                      lineHeight: 1.65,
                      fontSize: '0.9rem',
                      fontWeight: 600,
                    }}
                  >
                    {msg.text}
                  </div>
                ) : (
                  <div
                    key={idx}
                    className="ai-msg-enter"
                    style={{
                      borderRadius: '14px',
                      backgroundColor: 'var(--color-bg-surface)',
                      border: '1px solid var(--color-border)',
                      overflow: 'hidden',
                    }}
                  >
                    <div className="ai-shimmer-bar" />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        backgroundColor: 'var(--color-bg-surface-secondary)',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          color: 'var(--color-primary)',
                        }}
                      >
                        <Sparkles size={15} />
                        <span>تحليل المساعد الذكي</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyReply(msg.text, idx)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--color-border)',
                          backgroundColor: 'var(--color-bg-surface)',
                          color: 'var(--color-text-secondary)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedIdx === idx ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                        <span>{copiedIdx === idx ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </div>
                    <div
                      style={{
                        padding: '16px 18px',
                        color: 'var(--color-text-primary)',
                        fontSize: '0.92rem',
                      }}
                    >
                      <FormattedAiResponse text={msg.text} />
                    </div>
                  </div>
                )
              )
            )}

            {isLoading && (
              <div
                className="ai-msg-enter"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '16px 18px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgba(23,107,103,0.08) 0%, rgba(59,130,246,0.08) 50%, rgba(6,182,212,0.08) 100%)',
                  border: '1px solid rgba(23,107,103,0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      color: 'var(--color-primary)',
                      fontSize: '0.9rem',
                      fontWeight: 800,
                    }}
                  >
                    <Loader2 size={18} className="animate-spin" />
                    <span>جارٍ قراءة بيانات المدرسة وإعداد التحليل الذكي...</span>
                  </div>

                  {/* Siri / Gemini style animated Waves */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '30px' }}>
                    {[0, 0.14, 0.28, 0.42, 0.56, 0.35, 0.18, 0.08, 0.25].map((delay, i) => (
                      <span
                        key={i}
                        className="ai-wave-bar"
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  </div>
                </div>

                {/* Smooth glowing SVG wave */}
                <svg
                  className="ai-wave-svg"
                  viewBox="0 0 600 40"
                  preserveAspectRatio="none"
                  style={{ width: '108%', height: '28px', display: 'block', marginRight: '-4%' }}
                >
                  <defs>
                    <linearGradient id="geminiWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.2" />
                      <stop offset="35%" stopColor="#176B67" stopOpacity="0.85" />
                      <stop offset="70%" stopColor="#3b82f6" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,20 Q75,2 150,20 T300,20 T450,20 T600,20"
                    fill="none"
                    stroke="url(#geminiWaveGrad)"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M0,22 Q75,38 150,22 T300,22 T450,22 T600,22"
                    fill="none"
                    stroke="url(#geminiWaveGrad)"
                    strokeWidth="1.75"
                    strokeOpacity="0.6"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt(inputPrompt);
            }}
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
          >
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="اسأل الذكاء الاصطناعي عن أي فوج، أستاذ، ديون، أو خطة عمل..."
              disabled={isLoading}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-primary)',
                fontSize: '0.9rem',
              }}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={isLoading || !inputPrompt.trim()}
              rightIcon={<Send size={15} />}
            >
              تحليل
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};
