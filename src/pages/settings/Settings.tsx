import React, { useState, useEffect } from 'react';
import {
  Building,
  Save,
  Type,
  Check,
  Moon,
  Sun,
} from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input, Textarea } from '../../components/common/Input';
import { useSchool } from '../../contexts/SchoolContext';
import { useToast } from '../../contexts/ToastContext';
import { useTypography } from '../../contexts/TypographyContext';
import { useTheme } from '../../contexts/ThemeContext';

export interface SettingsProps {
  onNavigate?: (page: string) => void;
}

export const Settings: React.FC<SettingsProps> = () => {
  const { currentSchool, updateSchoolProfile } = useSchool();
  const { success } = useToast();
  const { isDark, setTheme } = useTheme();
  const {
    currentFontId,
    currentFontSizeId,
    currentFont,
    currentFontSize,
    changeFont,
    changeFontSize,
    availableFonts,
    availableFontSizes,
  } = useTypography();

  const [activeTab, setActiveTab] = useState<'profile' | 'typography'>('profile');

  // School Form State
  const [name, setName] = useState(currentSchool.name);
  const [logoText, setLogoText] = useState(currentSchool.logoText);
  const [phone, setPhone] = useState(currentSchool.phone);
  const [email, setEmail] = useState(currentSchool.email);
  const [address, setAddress] = useState(currentSchool.address);
  const [wilaya, setWilaya] = useState(currentSchool.wilaya);

  useEffect(() => {
    setName(currentSchool.name);
    setLogoText(currentSchool.logoText);
    setPhone(currentSchool.phone);
    setEmail(currentSchool.email);
    setAddress(currentSchool.address);
    setWilaya(currentSchool.wilaya);
  }, [currentSchool]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolProfile({
      name,
      logoText,
      phone,
      email,
      address,
      wilaya,
    });
    success('تم حفظ وتحديث بيانات المدرسة بنجاح!', 'تم الحفظ');
  };

  return (
    <div>
      <PageHeader
        title="الإعدادات"
      />

      {/* Tabs Navigation */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 'var(--space-6)',
          overflowX: 'auto',
        }}
      >
        <button
          onClick={() => setActiveTab('profile')}
          style={{
            padding: '10px 16px',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'profile' ? 600 : 500,
            color: activeTab === 'profile' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
            borderBottom: activeTab === 'profile' ? '2px solid var(--color-primary)' : '2px solid transparent',
            marginBottom: '-1px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Building size={16} />
          <span>ملف المؤسسة</span>
        </button>

        <button
          onClick={() => setActiveTab('typography')}
          style={{
            padding: '10px 16px',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'typography' ? 600 : 500,
            color: activeTab === 'typography' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
            borderBottom: activeTab === 'typography' ? '2px solid var(--color-primary)' : '2px solid transparent',
            marginBottom: '-1px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Type size={16} />
          <span>الخط والمظهر</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'profile' && (
        <Card title="بيانات المؤسسة والشعار">
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: '680px' }}>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
              <Input
                label="اسم المدرسة أو المركز"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="الاسم المختصر (الشعار)"
                value={logoText}
                onChange={(e) => setLogoText(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
              <Input
                label="رقم الهاتف للتواصل"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Input
                label="البريد الإلكتروني الرسمي"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-1 gap-4">
              <Input
                label="العنوان"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <Input
                label="الولاية"
                value={wilaya}
                onChange={(e) => setWilaya(e.target.value)}
                required
              />
            </div>

            <div style={{ paddingTop: 'var(--space-2)' }}>
              <Button type="submit" variant="primary" rightIcon={<Save size={16} />}>
                حفظ التغييرات
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Tab: Typography & Appearance */}
      {activeTab === 'typography' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '840px' }}>
          <Card title="مظهر المنصة">
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setTheme('light')}
                style={{
                  flex: '1 1 180px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: !isDark ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                  backgroundColor: !isDark ? 'var(--color-primary-light)' : 'var(--color-bg-surface-secondary)',
                  color: 'var(--color-text-primary)',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sun size={18} />
                  <span>الوضع الفاتح</span>
                </span>
                {!isDark && <Check size={16} />}
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                style={{
                  flex: '1 1 180px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: isDark ? '2px solid #ffffff' : '1px solid var(--color-border)',
                  backgroundColor: isDark ? '#141414' : 'var(--color-bg-surface-secondary)',
                  color: isDark ? '#ffffff' : 'var(--color-text-primary)',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Moon size={18} />
                  <span>الوضع الداكن (أسود وأبيض)</span>
                </span>
                {isDark && <Check size={16} />}
              </button>
            </div>
          </Card>

          <Card
            title="إعدادات الخط"
            description="تخصيص نوع الخط وحجمه في كافة واجهات المنصة"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              
              {/* Section 1: Font Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '10px' }}>
                  نوع الخط
                </label>
                
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px',
                  }}
                  className="sm:grid-cols-1"
                >
                  {availableFonts.map((f) => {
                    const isSelected = currentFontId === f.id;
                    return (
                      <div
                        key={f.id}
                        onClick={() => changeFont(f.id)}
                        style={{
                          padding: '14px 16px',
                          borderRadius: 'var(--radius-md)',
                          border: isSelected ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                          backgroundColor: isSelected ? 'var(--color-primary-light, rgba(23, 107, 103, 0.08))' : 'var(--color-bg-surface)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: isSelected ? 'var(--color-primary)' : 'var(--color-text-primary)' }}>
                            {f.name}
                          </span>
                          {isSelected ? (
                            <span
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--color-primary)',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Check size={12} strokeWidth={3} />
                            </span>
                          ) : (
                            <span
                              style={{
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                border: '1.5px solid var(--color-border)',
                              }}
                            />
                          )}
                        </div>

                        <div
                          style={{
                            fontFamily: f.fontFamily,
                            fontSize: '0.9375rem',
                            fontWeight: 600,
                            color: isSelected ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                            lineHeight: 1.5,
                            marginTop: '2px',
                          }}
                        >
                          {f.sampleText}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Font Size Selection */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '10px' }}>
                  حجم الخط
                </label>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    gap: '10px',
                  }}
                  className="sm:grid-cols-2"
                >
                  {availableFontSizes.map((s) => {
                    const isSelected = currentFontSizeId === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => changeFontSize(s.id)}
                        style={{
                          padding: '12px 8px',
                          borderRadius: 'var(--radius-md)',
                          border: isSelected ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                          backgroundColor: isSelected ? 'var(--color-primary-light, rgba(23, 107, 103, 0.08))' : 'var(--color-bg-surface)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                        }}
                      >
                        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: isSelected ? 'var(--color-primary)' : 'var(--color-text-primary)' }}>
                          {s.label}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                          {s.sizePx}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Live Preview */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '10px' }}>
                  معاينة مباشرة
                </label>

                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-surface-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                        مؤسسة {currentSchool.name}
                      </h4>
                      <p style={{ margin: '3px 0 0 0', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                        فوج الرياضيات — الأستاذ سليم بوقرة
                      </p>
                    </div>

                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--color-bg-surface)',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text-primary)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                      }}
                    >
                      {currentFont.name} • {currentFontSize.label}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '10px',
                    }}
                    className="sm:grid-cols-1"
                  >
                    <div style={{ padding: '10px 12px', backgroundColor: '#ffffff', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>عدد التلاميذ</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '2px' }}>24 تلميذ</div>
                    </div>
                    <div style={{ padding: '10px 12px', backgroundColor: '#ffffff', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>الاشتراك الشهري</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-primary)', marginTop: '2px' }}>2,000 دج</div>
                    </div>
                    <div style={{ padding: '10px 12px', backgroundColor: '#ffffff', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>التوقيت</div>
                      <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text-primary)', marginTop: '4px' }}>السبت والثلاثاء (05:00 مساءً)</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  onClick={() => {
                    success('تم حفظ إعدادات الخط بنجاح', 'تم الحفظ');
                  }}
                >
                  حفظ الإعدادات
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => {
                    changeFont('cairo');
                    changeFontSize('md');
                    success('تمت استعادة خط Cairo القياسي', 'إعادة التعيين');
                  }}
                >
                  استعادة الافتراضي (Cairo)
                </Button>
              </div>

            </div>
          </Card>
        </div>
      )}

    </div>
  );
};
