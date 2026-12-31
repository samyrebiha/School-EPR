import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Clock,
  Wrench,
  Lock,
  Save,
} from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteSupportTicket,
  fetchSupportTickets,
  SupportTicket,
  TicketStatus,
  updateSupportTicket,
} from '../../services/supportService';

const DEV_PIN = import.meta.env.VITE_DEV_IMPROVEMENTS_PIN || '202699';
const SESSION_AUTH_KEY = 'dev_improvements_unlocked_v1';

export const DevImprovements: React.FC = () => {
  const { success, error: showError } = useToast();

  const [isUnlocked, setIsUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_AUTH_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | TicketStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadAllTickets = async () => {
    setIsLoading(true);
    const res = await fetchSupportTickets();
    setTickets(res.tickets);
    const drafts: Record<string, string> = {};
    res.tickets.forEach((t) => {
      drafts[t.id] = t.dev_note || '';
    });
    setNoteDrafts(drafts);
    setIsLoading(false);
  };

  useEffect(() => {
    if (isUnlocked) {
      loadAllTickets();
    }
  }, [isUnlocked]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === DEV_PIN) {
      try {
        sessionStorage.setItem(SESSION_AUTH_KEY, '1');
      } catch {
        // ignore
      }
      setIsUnlocked(true);
    } else {
      showError('الرمز السري غير صحيح.', 'رفض الدخول');
    }
  };

  const handleChangeStatus = async (id: string, status: TicketStatus) => {
    const res = await updateSupportTicket(id, { status });
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    if (res.success) {
      success('تم تحديث حالة الطلب.', 'تم التحديث');
    }
  };

  const handleSaveNote = async (id: string) => {
    const dev_note = noteDrafts[id] || '';
    const res = await updateSupportTicket(id, { dev_note });
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, dev_note } : t)));
    if (res.success) {
      success('تم حفظ رد المطور بنجاح.', 'تم الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    await deleteSupportTicket(id);
    setTickets((prev) => prev.filter((t) => t.id !== id));
    success('تم حذف الطلب.', 'تم الحذف');
  };

  if (!isUnlocked) {
    return (
      <div
        dir="rtl"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--color-bg-canvas)',
          padding: '20px',
        }}
      >
        <Card>
          <form
            onSubmit={handleUnlock}
            style={{
              width: '320px',
              maxWidth: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              textAlign: 'center',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(23,107,103,0.12)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock size={24} />
              </div>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              صفحة التحسينات الخاصة بالمطور
            </h2>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
              أدخل الرمز السري للوصول إلى طلبات الدعم والصيانة الواردة.
            </p>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="الرمز السري"
              autoFocus
              dir="ltr"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                textAlign: 'center',
                fontSize: '1rem',
              }}
            />
            <Button type="submit" variant="primary">
              دخول
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const filteredTickets =
    filterStatus === 'all' ? tickets : tickets.filter((t) => t.status === filterStatus);

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-bg-canvas)',
        padding: '24px',
      }}
    >
      <div style={{ maxWidth: '1050px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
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
                margin: 0,
                fontSize: '1.4rem',
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--color-text-primary)',
              }}
            >
              <ShieldCheck size={24} color="var(--color-primary)" />
              <span>لوحة التحسينات (خاصة بالمطور)</span>
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
              جميع طلبات تعديل البيانات والصيانة والتحسينات المرسلة من المدارس.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              variant="secondary"
              size="sm"
              rightIcon={<RefreshCw size={15} />}
              onClick={loadAllTickets}
              disabled={isLoading}
            >
              تحديث
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                window.location.hash = '';
                window.location.pathname = '/';
              }}
            >
              العودة للمنصة
            </Button>
          </div>
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: `الكل (${tickets.length})` },
            { id: 'pending', label: `قيد الانتظار (${tickets.filter((t) => t.status === 'pending').length})` },
            { id: 'in_progress', label: `قيد المعالجة (${tickets.filter((t) => t.status === 'in_progress').length})` },
            { id: 'done', label: `تم التنفيذ (${tickets.filter((t) => t.status === 'done').length})` },
          ].map((f) => (
            <Button
              key={f.id}
              variant={filterStatus === f.id ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setFilterStatus(f.id as 'all' | TicketStatus)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        {/* Tickets List */}
        {isLoading ? (
          <Card>
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              جارٍ تحميل التحسينات...
            </div>
          </Card>
        ) : filteredTickets.length === 0 ? (
          <Card>
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              لا توجد طلبات في هذا التصنيف حالياً.
            </div>
          </Card>
        ) : (
          filteredTickets.map((t) => (
            <Card key={t.id}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: '1.05rem', color: 'var(--color-text-primary)' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginTop: '3px' }}>
                      المدرسة: <strong>{t.school_name}</strong> • المرسل: <strong>{t.sender_name}</strong> • النوع: <strong>{t.category}</strong> • الأولوية: <strong>{t.priority}</strong> • {new Date(t.created_at).toLocaleString('ar-DZ')}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Button
                      size="sm"
                      variant={t.status === 'pending' ? 'primary' : 'secondary'}
                      rightIcon={<Clock size={13} />}
                      onClick={() => handleChangeStatus(t.id, 'pending')}
                    >
                      قيد الانتظار
                    </Button>
                    <Button
                      size="sm"
                      variant={t.status === 'in_progress' ? 'primary' : 'secondary'}
                      rightIcon={<Wrench size={13} />}
                      onClick={() => handleChangeStatus(t.id, 'in_progress')}
                    >
                      قيد المعالجة
                    </Button>
                    <Button
                      size="sm"
                      variant={t.status === 'done' ? 'primary' : 'secondary'}
                      rightIcon={<CheckCircle2 size={13} />}
                      onClick={() => handleChangeStatus(t.id, 'done')}
                    >
                      تم التنفيذ
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      rightIcon={<Trash2 size={14} color="#dc2626" />}
                      onClick={() => handleDelete(t.id)}
                    >
                      حذف
                    </Button>
                  </div>
                </div>

                <div
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-bg-surface-secondary)',
                    border: '1px solid var(--color-border)',
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.65,
                    fontSize: '0.9rem',
                  }}
                >
                  {t.description}
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={noteDrafts[t.id] ?? ''}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="اكتب رد المطور أو ملاحظة للمدير (تظهر للمدرسة)..."
                    style={{
                      flex: 1,
                      minWidth: '240px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--color-border)',
                      backgroundColor: 'var(--color-bg-surface)',
                      color: 'var(--color-text-primary)',
                      fontSize: '0.85rem',
                    }}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    rightIcon={<Save size={14} />}
                    onClick={() => handleSaveNote(t.id)}
                  >
                    حفظ الرد
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

