import React from 'react';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Building2,
  CheckCircle2,
  CreditCard,
  Settings,
  BookOpen,
  School,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useSchool } from '../../contexts/SchoolContext';

export interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface NavGroup {
  groupLabel: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const { currentSchool } = useSchool();

  const navGroups: NavGroup[] = [
    {
      groupLabel: '',
      items: [
        {
          id: 'dashboard',
          label: 'الرئيسية',
          icon: <LayoutDashboard size={18} />,
        },
        {
          id: 'ai_insights',
          label: 'التحليل الذكي (النسخة التجريبية)',
          icon: <Sparkles size={18} />,
        },
        {
          id: 'support_maintenance',
          label: 'الدعم والصيانة',
          icon: <Wrench size={18} />,
        },
      ],
    },
    {
      groupLabel: 'الأفواج والحضور',
      items: [
        {
          id: 'attendance',
          label: 'الحضور والغياب',
          icon: <CheckCircle2 size={18} />,
        },
        {
          id: 'courses',
          label: 'الأفواج والدورات',
          icon: <BookOpen size={18} />,
        },
        {
          id: 'teachers',
          label: 'الأساتذة',
          icon: <Users size={18} />,
        },
        {
          id: 'schedule',
          label: 'الجدول والتوقيت',
          icon: <Calendar size={18} />,
        },
        {
          id: 'rooms',
          label: 'القاعات',
          icon: <Building2 size={18} />,
        },
        {
          id: 'cards_directory',
          label: 'بطاقات التلاميذ',
          icon: <CreditCard size={18} />,
        },
      ],
    },
    {
      groupLabel: '',
      items: [
        {
          id: 'settings',
          label: 'الإعدادات',
          icon: <Settings size={18} />,
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="modal-overlay md:block"
          style={{ zIndex: 45 }}
          onClick={onCloseMobile}
        />
      )}

      <aside className={`saas-sidebar ${isOpenMobile ? 'open' : ''} ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Brand Header */}
        <div className="sidebar-brand">
          <div
            className="brand-logo"
            onClick={isCollapsed ? onToggleCollapse : undefined}
            style={{ cursor: isCollapsed ? 'pointer' : 'default' }}
            title={isCollapsed ? 'توسيع القائمة' : currentSchool.name}
          >
            <School size={20} />
          </div>

          {!isCollapsed && (
            <div className="brand-text">
              <h2>{currentSchool.name}</h2>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                نظام الحضور
              </span>
            </div>
          )}

          {/* Collapse/Expand Toggle Button (Desktop) */}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="sidebar-collapse-btn"
              title={isCollapsed ? 'توسيع القائمة (Ctrl+B)' : 'طي القائمة (Ctrl+B)'}
              aria-label={isCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
            >
              {isCollapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          )}
        </div>

        {/* Navigation List */}
        <nav className="sidebar-nav">
          {navGroups.map((group, groupIdx) => (
            <div key={groupIdx}>
              {group.groupLabel && (
                <div className="nav-group-label">{group.groupLabel}</div>
              )}
              {group.items.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <div
                    key={item.id}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                    title={item.label}
                  >
                    <span className="nav-item-icon">{item.icon}</span>
                    <span className="nav-item-text">{item.label}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
};
