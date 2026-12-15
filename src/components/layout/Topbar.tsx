import React from 'react';
import {
  Search,
  Building,
  Menu,
  Settings,
  RefreshCw,
  CheckCheck,
  WifiOff,
  Moon,
  Sun,
} from 'lucide-react';
import { useSchool } from '../../contexts/SchoolContext';
import { useData } from '../../contexts/DataContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { useTheme } from '../../contexts/ThemeContext';

export interface TopbarProps {
  onOpenSearch: () => void;
  onToggleMobileSidebar: () => void;
  onToggleDesktopSidebar?: () => void;
  isSidebarCollapsed?: boolean;
  onNavigate?: (page: string) => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  onOpenSearch,
  onToggleMobileSidebar,
  onToggleDesktopSidebar,
  isSidebarCollapsed,
  onNavigate,
}) => {
  const { currentSchool } = useSchool();
  const {
    isAutoSaving,
    lastSavedTime,
    isRefreshing,
    lastSyncTime,
    refreshData,
    pendingOfflineCount,
  } = useData();
  const { isOnline, openOfflineModal } = useNetwork();
  const { isDark, toggleTheme } = useTheme();

  const schoolInitial = currentSchool?.name ? currentSchool.name.trim().slice(0, 1) : 'ن';

  return (
    <header className="saas-topbar">
      {/* Right Side (RTL Start): Mobile Hamburger + Search trigger */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flex: '1 1 auto', minWidth: 0 }}>
        <button
          onClick={onToggleMobileSidebar}
          className="topbar-mobile-toggle"
          style={{
            minWidth: 'var(--size-touch-min)',
            minHeight: 'var(--size-touch-min)',
            width: 'var(--size-touch-min)',
            height: 'var(--size-touch-min)',
            padding: 0,
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-secondary)',
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            backgroundColor: 'transparent',
          }}
          aria-label="فتح القائمة الجانبية"
        >
          <Menu size={22} />
        </button>

        {/* Desktop Sidebar Toggle Button */}
        {onToggleDesktopSidebar && (
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            className="topbar-desktop-toggle"
            title={isSidebarCollapsed ? 'توسيع القائمة الجانبية (Ctrl+B)' : 'طي القائمة الجانبية (تصغير) (Ctrl+B)'}
            style={{
              minWidth: '38px',
              minHeight: '38px',
              width: '38px',
              height: '38px',
              padding: 0,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              backgroundColor: isSidebarCollapsed ? 'var(--color-primary-light)' : 'var(--color-bg-surface-secondary)',
              color: isSidebarCollapsed ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              flexShrink: 0,
            }}
            aria-label={isSidebarCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
          >
            <Menu size={18} />
          </button>
        )}

        {/* Global Search trigger bar */}
        <button
          onClick={onOpenSearch}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2-5)',
            padding: '0 var(--space-3-5)',
            height: 'var(--height-input)',
            minHeight: 'var(--height-input)',
            width: '100%',
            maxWidth: '360px',
            backgroundColor: 'var(--color-bg-surface-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-muted)',
            fontSize: '0.875rem',
            textAlign: 'right',
            transition: 'border-color var(--transition-fast), background-color var(--transition-fast)',
            cursor: 'pointer',
          }}
        >
          <Search size={16} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            بحث سريع...
          </span>
          <span
            className="md:hidden"
            style={{
              padding: '2px 6px',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.6875rem',
              color: 'var(--color-text-secondary)',
              fontFamily: 'monospace',
              flexShrink: 0,
            }}
          >
            Ctrl + K
          </span>
        </button>
      </div>

      {/* Left Side (RTL End): School Account & Logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2-5)', flexShrink: 0 }}>
        {/* Auto-Save & Sync Status Indicator */}
        <div className="topbar-autosave-indicator" style={{ display: 'flex', alignItems: 'center' }}>
          {isAutoSaving ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: 'var(--space-1-5) var(--space-2-5)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.25)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#2563eb',
              }}
              title="جاري حفظ التغييرات تلقائياً في الذاكرة وقاعدة البيانات..."
            >
              <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
              <span className="sm:hidden">جارٍ الحفظ...</span>
            </div>
          ) : !isOnline ? (
            <button
              onClick={openOfflineModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: 'var(--space-1-5) var(--space-2-5)',
                backgroundColor: '#fef3c7',
                border: '1px solid #fde68a',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#b45309',
                cursor: 'pointer',
              }}
              title="أنت تعمل بدون اتصال - جميع البيانات محفوظة محلياً بأمان. انقر للتفاصيل أو فحص الاتصال"
            >
              <WifiOff size={13} color="#d97706" />
              <span className="sm:hidden">محفوظ محلياً</span>
              {pendingOfflineCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#d97706',
                    color: '#ffffff',
                    borderRadius: '10px',
                    padding: '1px 5px',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                  }}
                >
                  {pendingOfflineCount}
                </span>
              )}
            </button>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: 'var(--space-1-5) var(--space-2-5)',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#15803d',
              }}
              title={
                lastSavedTime
                  ? `آخر حفظ تلقائي: ${lastSavedTime.toLocaleTimeString('ar-DZ')}`
                  : 'نظام الحفظ التلقائي نشط دائماً'
              }
            >
              <CheckCheck size={14} color="#16a34a" />
              <span className="sm:hidden">محفوظ</span>
            </div>
          )}
        </div>

        {/* Live Refresh Button */}
        <button
          onClick={() => refreshData(false)}
          disabled={isRefreshing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1-5)',
            padding: 'var(--space-1-5) var(--space-2-5)',
            backgroundColor: 'var(--color-bg-surface-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--color-text-secondary)',
            cursor: isRefreshing ? 'wait' : 'pointer',
            transition: 'all var(--transition-fast)',
            minHeight: '34px',
          }}
          title={
            lastSyncTime
              ? `آخر تحديث: ${lastSyncTime.toLocaleTimeString('ar-DZ')} - انقر لإعادة التحديث الفوري للبيانات`
              : 'تحديث البيانات الفوري من السيرفر'
          }
        >
          <RefreshCw
            size={13}
            color="var(--color-text-secondary)"
            style={{
              animation: isRefreshing ? 'spin 1s linear infinite' : 'none',
              flexShrink: 0,
            }}
          />
          <span className="sm:hidden">
            {isRefreshing ? 'جارٍ التحديث...' : 'تحديث'}
          </span>
        </button>

        {/* Dark / Light Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن (أسود وأبيض)'}
          aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-1-5)',
            padding: 'var(--space-1-5) var(--space-2-5)',
            backgroundColor: isDark ? '#ffffff' : 'var(--color-bg-surface-secondary)',
            border: `1px solid ${isDark ? '#ffffff' : 'var(--color-border)'}`,
            borderRadius: 'var(--radius-md)',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: isDark ? '#000000' : 'var(--color-text-secondary)',
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
            minHeight: '34px',
          }}
        >
          {isDark ? <Sun size={14} color="#000000" /> : <Moon size={14} color="var(--color-text-secondary)" />}
          <span className="sm:hidden">{isDark ? 'فاتح' : 'داكن'}</span>
        </button>

        {/* Quick Settings Button */}
        {onNavigate && (
          <button
            onClick={() => onNavigate('settings')}
            title="الإعدادات ومظهر المنصة والخط"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1-5)',
              padding: 'var(--space-1-5) var(--space-2-5)',
              backgroundColor: 'var(--color-bg-surface-secondary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
              minHeight: '34px',
            }}
          >
            <Settings size={14} color="var(--color-text-secondary)" />
            <span className="sm:hidden">الإعدادات</span>
          </button>
        )}

        {/* School Identity Badge (Al-Noor) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: '4px 10px 4px 12px',
            backgroundColor: 'var(--color-bg-surface-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            minHeight: '38px',
          }}
        >
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.8125rem',
              flexShrink: 0,
            }}
          >
            {schoolInitial}
          </div>
          <div className="user-info-text" style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Building size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />
            <span className="school-name-text" style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {currentSchool.name}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

