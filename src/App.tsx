import React, { useEffect, useState } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { SchoolProvider } from './contexts/SchoolContext';
import { ToastProvider } from './contexts/ToastContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { NetworkProvider } from './contexts/NetworkContext';
import { DataProvider } from './contexts/DataContext';
import { TypographyProvider } from './contexts/TypographyContext';
import { AppLayout } from './components/layout/AppLayout';
import { QuickActionType } from './components/layout/BottomNav';

import { Dashboard } from './pages/dashboard/Dashboard';
import { Teachers } from './pages/teachers/Teachers';
import { Courses } from './pages/courses/Courses';
import { Schedule } from './pages/schedule/Schedule';
import { Rooms } from './pages/rooms/Rooms';
import { Attendance } from './pages/attendance/Attendance';
import { Settings } from './pages/settings/Settings';
import { AiInsights } from './pages/ai/AiInsights';
import { SupportMaintenance } from './pages/support/SupportMaintenance';
import { DevImprovements } from './pages/support/DevImprovements';

const checkIsSecretImprovementsRoute = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#dev-improvements-9x7k' ||
    window.location.hash === '#/dev-improvements-9x7k' ||
    window.location.pathname === '/dev-improvements-9x7k'
  );
};

function AppContent() {
  const [activePage, setActivePage] = useState<string>('dashboard');
  const [isSecretImprovements, setIsSecretImprovements] = useState<boolean>(checkIsSecretImprovementsRoute);

  useEffect(() => {
    const onRouteChange = () => setIsSecretImprovements(checkIsSecretImprovementsRoute());
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  if (isSecretImprovements) {
    return <DevImprovements />;
  }

  // Direct modal trigger states for Quick Actions
  const [openAddCourseModal, setOpenAddCourseModal] = useState(false);
  const [openAddTeacherModal, setOpenAddTeacherModal] = useState(false);
  const [openAddRoomModal, setOpenAddRoomModal] = useState(false);

  const handleTriggerQuickAction = (action: QuickActionType) => {
    if (action === 'course') {
      setActivePage('courses');
      setOpenAddCourseModal(true);
    } else if (action === 'teacher') {
      setActivePage('teachers');
      setOpenAddTeacherModal(true);
    } else if (action === 'room') {
      setActivePage('rooms');
      setOpenAddRoomModal(true);
    }
  };

  const renderCurrentPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={(page) => setActivePage(page)} />;
      case 'teachers':
        return (
          <Teachers
            isAddModalOpenInitially={openAddTeacherModal}
            onCloseAddModalInitially={() => setOpenAddTeacherModal(false)}
          />
        );
      case 'courses':
        return (
          <Courses
            isAddModalOpenInitially={openAddCourseModal}
            onCloseAddModalInitially={() => setOpenAddCourseModal(false)}
          />
        );
      case 'schedule':
        return <Schedule />;
      case 'rooms':
        return (
          <Rooms
            isAddModalOpenInitially={openAddRoomModal}
            onCloseAddModalInitially={() => setOpenAddRoomModal(false)}
          />
        );
      case 'attendance':
        return <Attendance />;
      case 'cards_directory':
        return <Attendance initialViewMode="cards_directory" />;
      case 'ai_insights':
        return <AiInsights />;
      case 'support_maintenance':
        return <SupportMaintenance />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={(page) => setActivePage(page)} />;
    }
  };

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={(p) => setActivePage(p)}
      onTriggerQuickAction={handleTriggerQuickAction}
    >
      {renderCurrentPage()}
    </AppLayout>
  );
}

export function App() {
  return (
    <ToastProvider>
      <ThemeProvider>
        <NetworkProvider>
          <DataProvider>
            <SchoolProvider>
              <AuthProvider>
                <TypographyProvider>
                  <AppContent />
                </TypographyProvider>
              </AuthProvider>
            </SchoolProvider>
          </DataProvider>
        </NetworkProvider>
      </ThemeProvider>
    </ToastProvider>
  );
}

export default App;
