import React, { useEffect, useState } from 'react';
import {
  Wrench,
  Send,
  Clock,
  CheckCircle2,
  Loader2,
  RefreshCw,
  MessageSquare,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useSchool } from '../../contexts/SchoolContext';
import { useToast } from '../../contexts/ToastContext';
import {
  createSupportTicket,
  deleteSupportTicket,
  fetchSupportTickets,
  SupportTicket,
  TicketStatus,
} from '../../services/supportService';

const QUICK_SUGGESTIONS = [
  {
    id: 'split_group',
    label: 'قم بفرز لي هذا الفوج',
    category: 'تعديل بيانات',
    priority: 'مهم',
    title: 'طلب فرز فوج دراسي',
    description: 'يرجى فرز التلاميذ في الفوج التالي (مثلاً فصل البنات عن الذكور أو تقسيم الفوج): [اكتب اسم الفوج هنا]',
  },
  {
    id: 'remove_debtors',
    label: 'أزل التلاميذ المدانين المتوقفين',
    category: 'تعديل بيانات',
    priority: 'مهم',
    title: 'إزالة التلاميذ المدانين من الفوج',
    description: 'يرجى إزالة / أرشفة التلاميذ المدانين (غير الخالصين) الذين لم يعودوا يحضرون في الفوج: [اكتب اسم الفوج هنا]',
  },
  {
    id: 'fix_sessions',
    label: 'تصحيح حصص أو دين تلميذ',
    category: 'تعديل بيانات',
    priority: 'عادي',
    title: 'تصحيح رصيد الحصص أو الدين',
    description: 'يرجى تعديل عدد الحصص أو المبلغ المتبقي للتلميذ: [اسم التلميذ] في فوج: [اسم الفوج]',
  },
  {
    id: 'move_student',
    label: 'نقل تلميذ لفوج آخر',
    category: 'تعديل بيانات',
    priority: 'عادي',
    title: 'نقل تلميذ بين الأفواج',
    description: 'يرجى نقل التلميذ: [اسم التلميذ] من فوج: [الفوج الحالي] إلى فوج: [الفوج الجديد]',
  },
  {
    id: 'new_feature',
    label: 'اقتراح ميزة أو تحسين جديد',
    category: 'تحسين وتطوير',
    priority: 'عادي',
    title: 'اقتراح تحسين في النظام',
    description: 'أقترح إضافة أو تحسين الميزة التالية لتسهيل العمل: [اكتب الفكرة هنا]',
  },
];

const STATUS_META: Record<
  TicketStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  pending: {
    label: 'قيد الانتظار',
    bg: '#fef3c7',
    color: '#b45309',
    border: '#fde68a',
  },
  in_progress: {
    label: 'قيد المعالجة',
    bg: '#dbeafe',
    color: '#1d4ed8',
    border: '#bfdbfe',
  },
  done: {
    label: 'تم التنفيذ',
    bg: '#dcfce7',
    color: '#15803d',
    border: '#86efac',
  },
};

export const SupportMaintenance: React.FC = () => {
  const { currentSchool } = useSchool();
  const { success, warning, error: showError } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [senderName, setSenderName] = useState('مدير المدرسة');
  const [category, setCategory] = useState('تعديل بيانات');
  const [priority, setPriority] = useState('عادي');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const loadTickets = async () => {
    setIsLoading(true);
    const res = await fetchSupportTickets(currentSchool?.id);
    setTickets(res.tickets);
    setIsLoading(false);
  };

  useEffect(() => {
    loadTickets();
  }, [currentSchool?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showError('يرجى كتابة عنوان الطلب وتفاصيله.', 'حقول مطلوبة');
      return;
    }

    setIsSubmitting(true);
    const res = await createSupportTicket({
      schoolId: currentSchool?.id || 'school-noor',
      schoolName: currentSchool?.name || 'مدرسة النور',
      senderName,
      category,
      priority,
      title,
      description,
    });
    setIsSubmitting(false);

    setTickets((prev) => [res.ticket, ...prev]);
    setTitle('');
    setDescription('');

    if (res.synced) {
      success('تم إرسال طلب الدعم والصيانة بنجاح وسيتم مراجعته وتنفيذه قريباً.', 'تم الإرسال');
    } else {
      warning(
        'تم حفظ الطلب محلياً، لكن تعذر مزامنته مع السحابة حالياً (تأكد من إنشاء جدول support_tickets في Supabase).',
        'حفظ محلي'
      );
    }
  };

  const handleApplySuggestion = (item: (typeof QUICK_SUGGESTIONS)[number]) => {
    setCategory(item.category);
    setPriority(item.priority);
    setTitle(item.title);
    setDescription(item.description);
  };

  const handleDeleteTicket = async (id: string) => {
    await deleteSupportTicket(id);
    setTickets((prev) => prev.filter((t) => t.id !== id));
    success('تم حذف الطلب بنجاح.', 'تم الحذف');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
              gap: '8px',
              margin: 0,
            }}
          >
            <Wrench size={22} color="var(--color-primary)" />
            <span>الدعم والصيانة</span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
            أرسل أي طلب لتعديل البيانات، إضافة ميزة جديدة، أو الإبلاغ عن خلل ليصل مباشرة إلى فريق التطوير.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          rightIcon={<RefreshCw size={15} />}
          onClick={loadTickets}
          disabled={isLoading}
        >
          تحديث الحالة
        </Button>
      </div>

      {/* New Request Form */}
      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--color-text-primary)' }}>
            إرسال طلب جديد للدعم أو التحسين
          </div>

          {/* Quick Suggestions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} color="var(--color-primary)" />
              <span>اقتراحات سريعة (اضغط لملء الطلب تلقائياً):</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {QUICK_SUGGESTIONS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleApplySuggestion(item)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                اسم المرسل
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="مدير المدرسة / الموظف"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.875rem',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                نوع الطلب
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.875rem',
                }}
              >
                <option value="تعديل بيانات">تعديل بيانات (تلاميذ / أفواج / حصص)</option>
                <option value="تحسين وتطوير">تحسين وتطوير ميزة</option>
                <option value="مشكلة تقنية">مشكلة تقنية / خلل</option>
                <option value="أخرى">أخرى</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                الأولوية
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.875rem',
                }}
              >
                <option value="عادي">عادي</option>
                <option value="مهم">مهم</option>
                <option value="عاجل">عاجل</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
              عنوان الطلب
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تصحيح عدد حصص تلميذ في فوج الرياضيات، أو إضافة خيار..."
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-primary)',
                fontSize: '0.9rem',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
              التفاصيل الكاملة
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اشرح المطلوب بوضوح (اسم الفوج، اسم التلميذ، أو الفكرة المطلوبة)..."
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-primary)',
                fontSize: '0.9rem',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              rightIcon={isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            >
              {isSubmitting ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Submitted Requests List */}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontWeight: 800, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={18} color="var(--color-primary)" />
            <span>الطلبات المرسلة ({tickets.length})</span>
          </div>

          {isLoading ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              جارٍ تحميل الطلبات...
            </div>
          ) : tickets.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
              لم يتم إرسال أي طلبات دعم أو صيانة بعد.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {tickets.map((t) => {
                const st = STATUS_META[t.status] || STATUS_META.pending;
                return (
                  <div
                    key={t.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'var(--color-bg-surface-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--color-text-primary)' }}>
                        {t.title}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          {t.category}
                        </span>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            padding: '2px 10px',
                            borderRadius: '999px',
                            backgroundColor: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                          }}
                        >
                          {st.label}
                        </span>
                        <button
                          type="button"
                          title="حذف هذا الطلب"
                          onClick={() => handleDeleteTicket(t.id)}
                          style={{
                            padding: '5px',
                            borderRadius: '7px',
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
                    </div>

                    <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {t.description}
                    </div>

                    {t.dev_note && (
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#f0fdf4',
                          border: '1px solid #bbf7d0',
                          color: '#166534',
                          fontSize: '0.825rem',
                        }}
                      >
                        <strong>رد المطور:</strong> {t.dev_note}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} />
                        {new Date(t.created_at).toLocaleString('ar-DZ')}
                      </span>
                      <span>المرسل: {t.sender_name}</span>
                      <span>الأولوية: {t.priority}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

