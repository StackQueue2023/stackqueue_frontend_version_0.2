import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bell, Activity, Megaphone, Tag } from 'lucide-react';
import AdminErrorMonitoringPage from './AdminErrorMonitoringPage';
import AdminAnnouncementPage from './AdminAnnouncementPage';
import AdminOffersPage from './AdminOffersPage';

const TABS = [
  {
    id: 'error-monitoring',
    label: 'Error Monitoring',
    icon: Activity
  },
  {
    id: 'announcements',
    label: 'Announcements',
    icon: Megaphone
  },
  {
    id: 'offers',
    label: 'Offers',
    icon: Tag
  }
];

export default function AlertHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = TABS.some((t) => t.id === rawTab) ? rawTab : 'error-monitoring';

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  return (
    <div className="space-y-6">
      {/* Alert Hub Header & Horizontal Navigation Bar */}
      <div className="bg-white rounded-3xl border border-purple-200/80 p-5 sm:p-6 shadow-xs shadow-purple-500/5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/admin/command-center"
                className="inline-flex items-center space-x-1.5 text-xs font-bold text-purple-700 bg-white hover:bg-purple-50/50 px-3 py-1.5 rounded-xl border border-purple-200 shadow-2xs transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </Link>
              <div className="bg-white inline-flex items-center space-x-2 text-purple-700 font-mono text-xs uppercase tracking-widest font-bold px-3.5 py-1 rounded-full border border-purple-200/80 shadow-2xs">
                <Bell className="w-3.5 h-3.5 text-pink-600" />
                <span>SYSTEM ALERTS & COMMUNICATIONS</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Alert Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Unified control center for live error monitoring, broadcast announcements, and promotional offers.
            </p>
          </div>
        </div>

        {/* Horizontal Tab Navigation */}
        <div
          role="tablist"
          aria-label="Alert Hub Sections"
          className="flex flex-wrap items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab.id)}
                className={`flex-1 sm:flex-initial px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-[linear-gradient(110deg,#EC4899,#9333EA)] text-white shadow-md shadow-purple-500/20'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-purple-600'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Tab Content */}
      <div key={activeTab} className="animate-fade-in transition-all duration-200">
        {activeTab === 'error-monitoring' && <AdminErrorMonitoringPage />}
        {activeTab === 'announcements' && <AdminAnnouncementPage />}
        {activeTab === 'offers' && <AdminOffersPage />}
      </div>
    </div>
  );
}
