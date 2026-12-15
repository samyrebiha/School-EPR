import React, { useState, useEffect, useRef } from 'react';
import { Search, User, BookOpen, GraduationCap, ArrowLeft, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';

export interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const { teachers, courses, totalEnrolledStudents } = useData();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const matchedStudents = q
    ? courses
        .flatMap((c) =>
          (c.enrolledList || [])
            .filter(
              (s) =>
                s.fullName.toLowerCase().includes(q) ||
                (s.phone && s.phone.includes(q))
            )
            .map((s) => ({
              id: `${c.id}-${s.id}`,
              fullName: s.fullName,
              phone: s.phone,
              courseTitle: c.title,
              attended: s.attendedSessions || 0,
              total: s.totalSessions || 4,
              debt: s.isExempt ? 0 : s.totalDebt || 0,
            }))
        )
        .slice(0, 10)
    : [];

  const matchedTeachers = q
    ? teachers.filter((t) => t.fullName.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
    : [];

  const matchedCourses = q
    ? courses.filter((c) => c.title.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q))
    : [];

  const hasResults =
    matchedStudents.length > 0 ||
    matchedTeachers.length > 0 ||
    matchedCourses.length > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-dialog"
        style={{ maxWidth: '620px', padding: 0, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="البحث السريع"
      >
        {/* Search Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: 'var(--space-4) var(--space-5)',
            borderBottom: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-surface)',
          }}
        >
          <Search size={20} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            placeholder="ابحث عن تلميذ، أستاذ، أو فوج..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '1rem',
              color: 'var(--color-text-primary)',
              background: 'transparent',
              minWidth: 0,
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                color: 'var(--color-text-muted)',
                padding: 'var(--space-1)',
                minWidth: '32px',
                minHeight: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              aria-label="مسح نص البحث"
            >
              <X size={16} />
            </button>
          )}
          <span
            className="md:hidden"
            style={{
              padding: '2px 8px',
              backgroundColor: 'var(--color-bg-surface-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              flexShrink: 0,
            }}
          >
            ESC للإغلاق
          </span>
        </div>

        {/* Results Area */}
        <div style={{ maxHeight: '400px', overflowY: 'auto', padding: 'var(--space-3) var(--space-4)' }}>
          {!query ? (
            <div style={{ padding: 'var(--space-6) var(--space-4)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              <p style={{ fontSize: '0.875rem' }}>ابدأ بالكتابة للبحث عن تلميذ أو أستاذ أو فوج...</p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 'var(--space-4)',
                  marginTop: 'var(--space-4)',
                  fontSize: '0.8125rem',
                  flexWrap: 'wrap',
                }}
              >
                <span>التلاميذ ({totalEnrolledStudents})</span>
                <span>الأساتذة ({teachers.length})</span>
                <span>الأفواج ({courses.length})</span>
              </div>
            </div>
          ) : !hasResults ? (
            <div style={{ padding: 'var(--space-6) var(--space-4)', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              لم يتم العثور على نتائج مطابقة لـ &quot;{query}&quot;
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {/* Students */}
              {matchedStudents.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>
                    التلاميذ ({matchedStudents.length})
                  </div>
                  {matchedStudents.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => {
                        onNavigate('attendance');
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        minHeight: '40px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', flexWrap: 'wrap' }}>
                        <GraduationCap size={16} color="var(--color-primary)" />
                        <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{s.fullName}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>• {s.courseTitle}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', fontFamily: 'monospace' }}>
                          ({s.attended}/{s.total})
                        </span>
                        {s.debt > 0 && (
                          <span style={{ fontSize: '0.7rem', color: '#dc2626', fontWeight: 700 }}>
                            دين: {s.debt.toLocaleString('fr-DZ')} دج
                          </span>
                        )}
                      </div>
                      <ArrowLeft size={14} color="var(--color-text-muted)" />
                    </div>
                  ))}
                </div>
              )}

              {/* Teachers */}
              {matchedTeachers.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>
                    الأساتذة ({matchedTeachers.length})
                  </div>
                  {matchedTeachers.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => {
                        onNavigate('teachers');
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        minHeight: '40px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)' }}>
                        <User size={16} color="var(--color-primary)" />
                        <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{t.fullName}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{t.subject}</span>
                      </div>
                      <ArrowLeft size={14} color="var(--color-text-muted)" />
                    </div>
                  ))}
                </div>
              )}

              {/* Courses */}
              {matchedCourses.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>
                    الأفواج والدورات ({matchedCourses.length})
                  </div>
                  {matchedCourses.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        onNavigate('attendance');
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--space-2) var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        minHeight: '40px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)' }}>
                        <BookOpen size={16} color="var(--color-primary)" />
                        <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{c.title}</span>
                      </div>
                      <ArrowLeft size={14} color="var(--color-text-muted)" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
