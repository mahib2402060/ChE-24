import { AlertCircle, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { HomeDashboard } from './components/HomeDashboard';
import { Layout } from './components/Layout';
import { MoreHub } from './components/MoreHub';
import { NoticeArena } from './components/NoticeArena';
import { ResourceArena } from './components/ResourceArena';
import { RoutineArena } from './components/RoutineArena';
import { Toast, type ToastMessage } from './components/Toast';
import { useClassData } from './hooks/useClassData';
import type { AppTab, MoreSection, Subsection } from './types/database';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const data = useClassData();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [routineSubTab, setRoutineSubTab] = useState<'class' | 'ct'>('class');
  const [moreSection, setMoreSection] = useState<MoreSection>('menu');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [studentPortal, setStudentPortal] = useState<Subsection>(() => {
    try {
      const saved = localStorage.getItem('classhub_student_portal_v1');
      if (saved === 'A1' || saved === 'A2' || saved === 'ALL') return saved;
    } catch {
      // ignore storage errors
    }
    return 'A1';
  });

  const handleChangePortal = useCallback((portal: Subsection) => {
    setStudentPortal(portal);
    try {
      localStorage.setItem('classhub_student_portal_v1', portal);
    } catch {
      // ignore storage errors
    }
  }, []);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('classhub_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('classhub_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    document.title = `${data.settings.app_name} — ${data.settings.class_name}`;
  }, [data.settings.app_name, data.settings.class_name]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const showToast = useCallback((text: string, tone: 'success' | 'error') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3500);
  }, []);

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('App installed on your device!', 'success');
    }
    setInstallPrompt(null);
  };

  const handleSelectTab = (tab: AppTab, sub?: 'class' | 'ct') => {
    setActiveTab(tab);
    if (tab === 'routine' && sub) {
      setRoutineSubTab(sub);
    }
    if (tab === 'more') {
      setMoreSection('menu');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateMore = (section: MoreSection) => {
    setActiveTab('more');
    setMoreSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const urgentCount = data.notices.filter((n) => n.category === 'urgent' || n.is_pinned).length;
  const updatedCtCount = data.ctRoutine.filter((c) => c.status === 'updated' || c.status === 'postponed').length;

  return (
    <>
      <Layout
        settings={data.settings}
        activeTab={activeTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
        urgentCount={urgentCount}
        updatedCtCount={updatedCtCount}
        isCR={data.isCR}
        crDisplayName={data.crDisplayName}
        liveConnected={data.liveConnected}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
        onOpenCR={() => handleNavigateMore('admin')}
        onRefresh={() => {
          void data.refresh();
          showToast('Synced latest class updates', 'success');
        }}
      >
        {data.error && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Could not sync live data: {data.error}</span>
          </div>
        )}

        {data.loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-3 text-sm font-medium">Loading live class updates…</p>
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeDashboard
                notices={data.notices}
                routine={data.routine}
                ctRoutine={data.ctRoutine}
                resources={data.resources}
                assignments={data.assignments}
                polls={data.polls}
                pollOptions={data.pollOptions}
                pollVotes={data.pollVotes}
                studentPortal={studentPortal}
                onChangePortal={handleChangePortal}
                canInstallPWA={!!installPrompt}
                onInstallPWA={() => void handleInstallPWA()}
                onNavigateTab={handleSelectTab}
                onNavigateMore={handleNavigateMore}
              />
            )}
            {activeTab === 'notices' && (
              <NoticeArena
                notices={data.notices}
                isCR={data.isCR}
                crName={data.crDisplayName}
                onRefresh={() => void data.refresh()}
                onToast={showToast}
              />
            )}
            {activeTab === 'routine' && (
              <RoutineArena
                routine={data.routine}
                ctRoutine={data.ctRoutine}
                subTab={routineSubTab}
                onChangeSubTab={setRoutineSubTab}
                studentPortal={studentPortal}
                onChangePortal={handleChangePortal}
                isCR={data.isCR}
                crName={data.crDisplayName}
                onRefresh={() => void data.refresh()}
                onToast={showToast}
              />
            )}
            {activeTab === 'resources' && (
              <ResourceArena
                resources={data.resources}
                isCR={data.isCR}
                crName={data.crDisplayName}
                onRefresh={() => void data.refresh()}
                onToast={showToast}
              />
            )}
            {activeTab === 'more' && (
              <MoreHub
                section={moreSection}
                onChangeSection={setMoreSection}
                settings={data.settings}
                assignments={data.assignments}
                faculty={data.faculty}
                polls={data.polls}
                pollOptions={data.pollOptions}
                pollVotes={data.pollVotes}
                quickLinks={data.quickLinks}
                isCR={data.isCR}
                crDisplayName={data.crDisplayName}
                crRole={data.crRole}
                sessionUserId={data.session?.user?.id ?? null}
                sessionEmail={data.session?.user?.email ?? null}
                editHistory={data.editHistory}
                canInstallPWA={!!installPrompt}
                onInstallPWA={() => void handleInstallPWA()}
                onRefresh={() => void data.refresh()}
                onProfileUpdated={() => void data.refreshCRProfile()}
                onToast={showToast}
                onQuickJump={handleSelectTab}
              />
            )}
          </>
        )}
      </Layout>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
