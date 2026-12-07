import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Layers,
  Users,
  Building2,
  BookOpen,
  GraduationCap,
  RefreshCw,
  X
} from 'lucide-react';

const PALETTE = ['#7c3aed', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#06b6d4', '#6366f1', '#14b8a6'];

function InteractiveBarChart({ title, items = [], labelKey, valueKey, formatVal = (v) => v, onSelect }) {
  const maxVal = Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)));
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <h4 className="text-xs font-black text-slate-800">{title}</h4>
      {items.length === 0 ? (
        <div className="text-xs text-slate-400 py-6 text-center">No data available</div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(4, Math.round((val / maxVal) * 100));
            return (
              <button
                key={`${item[labelKey]}-${idx}`}
                type="button"
                onClick={() => onSelect?.(item)}
                className="w-full text-left group cursor-pointer"
              >
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-700 group-hover:text-purple-700 truncate pr-2">
                    {item[labelKey]}
                  </span>
                  <span className="font-mono font-bold text-slate-900 shrink-0">{formatVal(val)}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: PALETTE[idx % PALETTE.length] }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InteractivePieChart({ title, items = [], labelKey, valueKey, onSelect }) {
  const total = items.reduce((s, i) => s + Number(i[valueKey] || 0), 0);
  let cumulative = 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <h4 className="text-xs font-black text-slate-800">{title}</h4>
      {total === 0 || items.length === 0 ? (
        <div className="text-xs text-slate-400 py-6 text-center">No data available</div>
      ) : (
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 36 36" className="w-24 h-24 shrink-0 -rotate-90">
            {items.map((item, idx) => {
              const val = Number(item[valueKey] || 0);
              const pct = (val / total) * 100;
              const offset = cumulative;
              cumulative += pct;
              return (
                <circle
                  key={`${item[labelKey]}-${idx}`}
                  cx="18"
                  cy="18"
                  r="14"
                  fill="transparent"
                  stroke={PALETTE[idx % PALETTE.length]}
                  strokeWidth="6"
                  strokeDasharray={`${pct} ${100 - pct}`}
                  strokeDashoffset={-offset}
                  className="cursor-pointer hover:opacity-80 transition"
                  onClick={() => onSelect?.(item)}
                />
              );
            })}
          </svg>
          <div className="flex-1 space-y-1.5 text-[11px] min-w-0">
            {items.slice(0, 6).map((item, idx) => (
              <button
                key={`${item[labelKey]}-${idx}`}
                type="button"
                onClick={() => onSelect?.(item)}
                className="w-full flex items-center justify-between hover:bg-slate-50 px-1.5 py-0.5 rounded cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                  <span className="truncate text-slate-700 font-medium">{item[labelKey]}</span>
                </span>
                <span className="font-mono font-bold text-slate-900">{item[valueKey]}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CollegeBatchAnalytics({ batches = [], colleges = [], onRefresh }) {
  const [collegeFilter, setCollegeFilter] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [drilldown, setDrilldown] = useState(null);

  const collegeLookup = useMemo(() => {
    const map = new Map();
    colleges.forEach((c) => {
      if (c?._id) map.set(c._id.toString(), c.name);
    });
    return map;
  }, [colleges]);

  const normalizedBatches = useMemo(() => {
    return (batches || []).map((b) => {
      const colId = b.collegeId?._id ? b.collegeId._id.toString() : (b.collegeId ? b.collegeId.toString() : '');
      const collegeName = b.collegeId?.name || collegeLookup.get(colId) || 'Partner College';
      const domain = b.courseId?.title || b.courseId?.name || b.department || 'General Training';
      const department = b.department || 'CSE';
      const batchName = b.name || b.code || 'Batch';
      const studentsCount = Number(b.totalStudents || 0);
      return {
        _id: b._id,
        batchName,
        collegeName,
        domain,
        department,
        academicYear: b.academicYear || '1st Year',
        studentsCount
      };
    });
  }, [batches, collegeLookup]);

  const uniqueColleges = useMemo(
    () => Array.from(new Set(normalizedBatches.map((b) => b.collegeName).filter(Boolean))).sort(),
    [normalizedBatches]
  );
  const uniqueDomains = useMemo(
    () => Array.from(new Set(normalizedBatches.map((b) => b.domain).filter(Boolean))).sort(),
    [normalizedBatches]
  );
  const uniqueBatches = useMemo(
    () => Array.from(new Set(normalizedBatches.map((b) => b.batchName).filter(Boolean))).sort(),
    [normalizedBatches]
  );
  const uniqueDepts = useMemo(
    () => Array.from(new Set(normalizedBatches.map((b) => b.department).filter(Boolean))).sort(),
    [normalizedBatches]
  );

  const filtered = useMemo(() => {
    return normalizedBatches.filter((b) => {
      if (collegeFilter && b.collegeName !== collegeFilter) return false;
      if (domainFilter && b.domain !== domainFilter) return false;
      if (batchFilter && b.batchName !== batchFilter) return false;
      if (deptFilter && b.department !== deptFilter) return false;
      return true;
    });
  }, [normalizedBatches, collegeFilter, domainFilter, batchFilter, deptFilter]);

  const byDomain = useMemo(() => {
    const map = new Map();
    filtered.forEach((b) => {
      if (!map.has(b.domain)) map.set(b.domain, { domain: b.domain, studentsCount: 0, batchCount: 0, batches: [] });
      const rec = map.get(b.domain);
      rec.studentsCount += b.studentsCount;
      rec.batchCount += 1;
      rec.batches.push(b);
    });
    return Array.from(map.values()).sort((a, b) => b.studentsCount - a.studentsCount);
  }, [filtered]);

  const byCollege = useMemo(() => {
    const map = new Map();
    filtered.forEach((b) => {
      if (!map.has(b.collegeName)) {
        map.set(b.collegeName, { collegeName: b.collegeName, studentsCount: 0, batchCount: 0, courses: new Set(), batches: [] });
      }
      const rec = map.get(b.collegeName);
      rec.studentsCount += b.studentsCount;
      rec.batchCount += 1;
      rec.courses.add(b.domain);
      rec.batches.push(b);
    });
    return Array.from(map.values())
      .map((c) => ({ ...c, courseCount: c.courses.size }))
      .sort((a, b) => b.studentsCount - a.studentsCount);
  }, [filtered]);

  const byDepartment = useMemo(() => {
    const map = new Map();
    filtered.forEach((b) => {
      if (!map.has(b.department)) map.set(b.department, { department: b.department, studentsCount: 0, batchCount: 0, batches: [] });
      const rec = map.get(b.department);
      rec.studentsCount += b.studentsCount;
      rec.batchCount += 1;
      rec.batches.push(b);
    });
    return Array.from(map.values()).sort((a, b) => b.studentsCount - a.studentsCount);
  }, [filtered]);

  const totalStudents = useMemo(() => filtered.reduce((s, b) => s + b.studentsCount, 0), [filtered]);

  const handleReset = () => {
    setCollegeFilter('');
    setDomainFilter('');
    setBatchFilter('');
    setDeptFilter('');
    setDrilldown(null);
    onRefresh?.();
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">College Batch Data Analytics</h2>
            <p className="text-xs text-slate-500">Synchronized with live partner college cohorts, domains, and enrolled student counts</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={collegeFilter} onChange={(e) => setCollegeFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <option value="">All Colleges</option>
            {uniqueColleges.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <option value="">All Domains</option>
            {uniqueDomains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <option value="">All Departments</option>
            {uniqueDepts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <option value="">All Batches</option>
            {uniqueBatches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <button
            type="button"
            onClick={handleReset}
            title="Reset filters & refresh"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Batches', val: filtered.length, icon: Layers, cls: 'text-purple-700 bg-purple-50 border-purple-200' },
          { label: 'Total Students', val: totalStudents, icon: Users, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
          { label: 'Total Colleges', val: byCollege.length, icon: Building2, cls: 'text-blue-700 bg-blue-50 border-blue-200' },
          { label: 'Total Domains', val: byDomain.length, icon: BookOpen, cls: 'text-pink-700 bg-pink-50 border-pink-200' },
          { label: 'Total Departments', val: byDepartment.length, icon: GraduationCap, cls: 'text-amber-700 bg-amber-50 border-amber-200' }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-2xl p-3.5 border ${c.cls}`}>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
                <span>{c.label}</span>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="text-lg font-black font-mono mt-1">{c.val}</div>
            </div>
          );
        })}
      </div>

      {/* Interactive Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <InteractiveBarChart
          title="Students Count by Domain"
          items={byDomain}
          labelKey="domain"
          valueKey="studentsCount"
          onSelect={(d) => setDrilldown({ title: `Domain: ${d.domain}`, batches: d.batches })}
        />
        <InteractivePieChart
          title="Batch Count by Domain"
          items={byDomain}
          labelKey="domain"
          valueKey="batchCount"
          onSelect={(d) => setDrilldown({ title: `Domain: ${d.domain}`, batches: d.batches })}
        />
        <InteractiveBarChart
          title="Students Count by Department"
          items={byDepartment}
          labelKey="department"
          valueKey="studentsCount"
          onSelect={(d) => setDrilldown({ title: `Department: ${d.department}`, batches: d.batches })}
        />

        <InteractiveBarChart
          title="Students Count by College"
          items={byCollege}
          labelKey="collegeName"
          valueKey="studentsCount"
          onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })}
        />
        <InteractiveBarChart
          title="Batch Count by College"
          items={byCollege}
          labelKey="collegeName"
          valueKey="batchCount"
          onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })}
        />
        <InteractivePieChart
          title="Course Distribution by College"
          items={byCollege}
          labelKey="collegeName"
          valueKey="courseCount"
          onSelect={(c) => setDrilldown({ title: `College: ${c.collegeName}`, batches: c.batches })}
        />

        <InteractiveBarChart
          title="Students per Batch"
          items={filtered}
          labelKey="batchName"
          valueKey="studentsCount"
          onSelect={(b) => setDrilldown({ title: `Batch: ${b.batchName}`, batches: [b] })}
        />
      </div>

      {/* Chart Click Drilldown Card */}
      {drilldown && (
        <div className="bg-purple-50/60 border border-purple-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-purple-900">Drilldown — {drilldown.title}</span>
            <button type="button" onClick={() => setDrilldown(null)} className="text-purple-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {(drilldown.batches || []).map((b) => (
              <div key={b._id || b.batchName} className="bg-white border border-purple-200 rounded-xl p-2.5 space-y-0.5">
                <div className="font-mono font-bold text-purple-700">{b.batchName} • {b.domain}</div>
                <div className="text-slate-600">{b.collegeName}</div>
                <div className="font-mono text-[11px] text-slate-700">
                  {b.studentsCount} students • {b.department} ({b.academicYear})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
