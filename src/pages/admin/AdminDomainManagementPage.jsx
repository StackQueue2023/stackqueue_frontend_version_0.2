import React, { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Layers,
  FileSpreadsheet,
  Plus,
  BookOpen,
  Briefcase,
  FolderGit2,
  ChevronRight
} from 'lucide-react';
import api from '../../api/client';
import AdminResourceManagement from './AdminResourceManagement';

export default function AdminDomainManagementPage() {
  const cachedData = api.peekCache?.('/admin/management/all')?.data;
  const [activeTab, setActiveTab] = useState('course');
  const [counts, setCounts] = useState({
    courses: (cachedData?.courses || []).length,
    internships: (cachedData?.internships || []).length,
    projects: (cachedData?.projects || []).length
  });
  const [addTrigger, setAddTrigger] = useState(0);

  const handleCountsChange = useCallback((nextCounts) => {
    setCounts(prev => {
      if (
        prev.courses === nextCounts.courses &&
        prev.internships === nextCounts.internships &&
        prev.projects === nextCounts.projects
      ) {
        return prev;
      }
      return nextCounts;
    });
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white relative overflow-hidden rounded-3xl border border-purple-200/80 p-6 sm:p-8 shadow-xs shadow-purple-500/5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-purple-700 bg-white hover:bg-purple-50/50 px-3 py-1.5 rounded-xl border border-purple-200 shadow-2xs transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <div className="bg-white inline-flex items-center space-x-2 text-purple-700 font-mono text-xs uppercase tracking-widest font-bold px-3.5 py-1 rounded-full border border-purple-200/80 shadow-2xs">
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <span>INSTITUTE CORE CATALOG</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Domain Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl font-medium">
            Manage your company&apos;s official training courses, live industry internships, and practical capstone projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={() => setAddTrigger(t => t + 1)}
            className="bg-white relative z-10 px-6 py-3 text-sq-gradient font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-purple-500/20 hover:shadow-xl transition flex items-center gap-2 cursor-pointer border border-[#9333EA]"
          >
            <Plus className="w-4 h-4 stroke-[3] text-[#9333EA]" />
            <span>Add Record</span>
          </button>
        </div>
      </div>

      {/* Three Management Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* CARD 1: COURSE */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('course')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveTab('course'); }}
          className={`cursor-pointer rounded-3xl p-6 sm:p-7 border-2 transition-all duration-200 shadow-xs flex flex-col justify-between gap-5 relative overflow-hidden bg-white ${
            activeTab === 'course'
              ? 'border-purple-400 shadow-md shadow-purple-500/10 ring-2 ring-purple-400/20'
              : 'border-slate-200 hover:border-purple-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xs border ${
                activeTab === 'course'
                  ? 'bg-white text-purple-700 border-[#9333EA]'
                  : 'bg-white text-purple-700 border-purple-200'
              }`}
            >
              <BookOpen className="w-7 h-7" />
            </div>
            <span
              className={`text-xs font-black px-3 py-1 rounded-full border ${
                activeTab === 'course'
                  ? 'bg-white text-purple-700 border-[#9333EA]'
                  : 'bg-white text-purple-700 border-purple-200'
              }`}
            >
              {counts.courses} Records
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-900">Course</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Manage all Course-related data, modules, durations, and syllabi.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-purple-700">
            <span>{activeTab === 'course' ? 'Currently Viewing' : 'View Courses'}</span>
            <ChevronRight
              className={`w-4 h-4 transition-transform ${
                activeTab === 'course' ? 'rotate-90 text-purple-600' : ''
              }`}
            />
          </div>
        </div>

        {/* CARD 2: INTERNSHIP */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('internship')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveTab('internship'); }}
          className={`cursor-pointer rounded-3xl p-6 sm:p-7 border-2 transition-all duration-200 shadow-xs flex flex-col justify-between gap-5 relative overflow-hidden bg-white ${
            activeTab === 'internship'
              ? 'border-emerald-500 shadow-md shadow-emerald-500/10 ring-2 ring-emerald-500/20'
              : 'border-slate-200 hover:border-emerald-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xs border ${
                activeTab === 'internship'
                  ? 'bg-white text-emerald-700 border-emerald-600'
                  : 'bg-white text-emerald-700 border-transparent'
              }`}
            >
              <Briefcase className="w-7 h-7" />
            </div>
            <span
              className={`text-xs font-black px-3 py-1 rounded-full border ${
                activeTab === 'internship'
                  ? 'bg-white text-emerald-700 border-emerald-600'
                  : 'bg-white text-slate-700 border-transparent'
              }`}
            >
              {counts.internships} Records
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-900">Internship</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Manage all Internship-related data, stipends, tech stacks, and domain tracks.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-emerald-600">
            <span>{activeTab === 'internship' ? 'Currently Viewing' : 'View Internships'}</span>
            <ChevronRight
              className={`w-4 h-4 transition-transform ${
                activeTab === 'internship' ? 'rotate-90 text-emerald-600' : ''
              }`}
            />
          </div>
        </div>

        {/* CARD 3: PROJECT */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveTab('project')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveTab('project'); }}
          className={`cursor-pointer rounded-3xl p-6 sm:p-7 border-2 transition-all duration-200 shadow-xs flex flex-col justify-between gap-5 relative overflow-hidden bg-white ${
            activeTab === 'project'
              ? 'border-amber-500 shadow-md shadow-amber-500/10 ring-2 ring-amber-500/20'
              : 'border-slate-200 hover:border-amber-200 hover:shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xs border ${
                activeTab === 'project'
                  ? 'bg-white text-amber-700 border-amber-600'
                  : 'bg-white text-amber-800 border-transparent'
              }`}
            >
              <FolderGit2 className="w-7 h-7" />
            </div>
            <span
              className={`text-xs font-black px-3 py-1 rounded-full border ${
                activeTab === 'project'
                  ? 'bg-white text-amber-700 border-amber-600'
                  : 'bg-white text-slate-700 border-transparent'
              }`}
            >
              {counts.projects} Records
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-900">Project</h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Manage all Project-related data, capstone deliverables, and XP milestones.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-amber-700">
            <span>{activeTab === 'project' ? 'Currently Viewing' : 'View Projects'}</span>
            <ChevronRight
              className={`w-4 h-4 transition-transform ${
                activeTab === 'project' ? 'rotate-90 text-amber-700' : ''
              }`}
            />
          </div>
        </div>
      </div>

      {/* Embedded Active Management Workspace (Reuses AdminResourceManagement with zero duplication) */}
      <AdminResourceManagement
        fixedType={activeTab}
        embedded={true}
        externalAddTrigger={addTrigger}
        onCountsChange={handleCountsChange}
      />
    </div>
  );
}
