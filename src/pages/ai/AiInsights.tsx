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

export const AiInsights: React.FC = () => {
  const { courses, teachers } = useData();
  const { currentSchool } = useSchool();
  const { success, error: showError } = useToast();

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showKeyBox, setShowKeyBox] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => getSavedGeminiApiKey());
  const [needsKeyHint, setNeedsKeyHint] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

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

    setMessages([
      ...nextHistory,
      { role: 'model', text: res.reply || 'لم يتم استلام رد.' },
    ]);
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

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <Button
            variant="secondary"
            size="sm"
            rightIcon={<Key size={15} />}
            onClick={() => setShowKeyBox((v) => !v)}
          >
            {apiKeyInput ? 'مفتاح Gemini محفوظ' : 'إعداد مفتاح Gemini'}
          </Button>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<Trash2 size={15} />}
              onClick={() => setMessages([])}
            >
              مسح المحادثة
            </Button>
          )}
        </div>
      </div>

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
                  padding: '14px 16px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--color-bg-surface-secondary)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: 'var(--color-primary)',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                  }}
                >
                  <Loader2 size={18} className="animate-spin" />
                  <span>جارٍ قراءة بيانات المدرسة وإعداد التحليل الذكي...</span>
                </div>
                <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-primary)',
                        animation: `aiDotPulse 1.2s infinite ease-in-out ${dot * 0.2}s`,
                      }}
                    />
                  ))}
                </div>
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
