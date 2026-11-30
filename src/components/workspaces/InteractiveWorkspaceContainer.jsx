import React from 'react';
import UiUxDesignWorkspace from './UiUxDesignWorkspace';
import Cad3DWorkspace from './Cad3DWorkspace';
import CloudArchitectureWorkspace from './CloudArchitectureWorkspace';
import ManualTestingWorkspace from './ManualTestingWorkspace';
import SqlDatabaseWorkspace from './SqlDatabaseWorkspace';
import RpaWorkflowWorkspace from './RpaWorkflowWorkspace';
import DataAnalyticsWorkspace from './DataAnalyticsWorkspace';
import CybersecurityLabWorkspace from './CybersecurityLabWorkspace';
import InterviewCodeEditor from '../interview-game/InterviewCodeEditor';

export default function InteractiveWorkspaceContainer({
  courseId,
  question,
  environment,
  code,
  setCode,
  language,
  setLanguage,
  onRunCode,
  onSubmitCode,
  onSubmitPractical,
  isSubmitting,
  runResult,
  isRunning
}) {
  const envType = (
    question?.environmentType ||
    question?.workspaceType ||
    environment?.environmentType ||
    question?.domain ||
    ''
  ).toLowerCase();

  // 1. UI / UX Design Workspace
  if (envType.includes('uiux') || envType.includes('figma') || (envType.includes('design') && !envType.includes('web_design'))) {
    return (
      <UiUxDesignWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 2. 3D CAD & Mechanical Design Workspace
  if (envType.includes('cad') || envType.includes('mechanical')) {
    return (
      <Cad3DWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 3. Cloud Topology, DevOps, Networking & IoT Workspace
  if (/cloud|aws|azure|gcp|devops|docker|kubernetes|terraform|jenkins|ci\/cd|network|ccna|ccnp|linux|windows_server|iot|robotics|edge|topology/.test(envType)) {
    return (
      <CloudArchitectureWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 4. QA, API & Performance Testing Workspace
  if (/manual_testing|software_testing|playwright|selenium|postman|cypress|jmeter|testing/.test(envType)) {
    return (
      <ManualTestingWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 5. Interactive SQL, Snowflake & Relational DBMS Studio
  if (/sql|dbms|postgres|mysql|oracle|snowflake/.test(envType)) {
    return (
      <SqlDatabaseWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitCode(data, 'sql')}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 6. RPA Workflow Studio (UiPath, Power Automate, Automation Anywhere, Blue Prism)
  if (/rpa|uipath|power_automate|automation_anywhere|blue_prism|ipa/.test(envType)) {
    return (
      <RpaWorkflowWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 7. Data Analytics, BI, Data Engineering & ERP Studio
  if (/analytics|business|power_bi|powerbi|tableau|databricks|spark|kafka|sap|salesforce|servicenow|dynamics|erp/.test(envType)) {
    return (
      <DataAnalyticsWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // 8. Cybersecurity, SOC & SIEM Lab
  if (/cyber|security|ethical|soc|siem|devsecops/.test(envType)) {
    return (
      <CybersecurityLabWorkspace
        courseId={courseId}
        question={question}
        initialState={question.savedWorkspaceState}
        onSubmitSolution={(env, data) => onSubmitPractical(env, data)}
        isSubmitting={isSubmitting}
      />
    );
  }

  // Default: Full Interactive Code Editor (Python, Java, C, C++, JavaScript, Web, etc.)
  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <InterviewCodeEditor
        code={code}
        onChange={(val) => {
          setCode(val);
          // Auto-save code to workspace state
          api.post(`/workspace/state/${courseId}/${question._id}`, {
            environmentType: envType || 'coding',
            stateData: { code: val }
          }).catch(() => {});
        }}
        language={language}
        onLanguageChange={setLanguage}
        onRun={onRunCode}
        onSubmit={onSubmitCode}
        isSubmitting={isSubmitting}
        testCases={question?.examples || []}
        activeTab="code"
        runResult={runResult}
        isRunning={isRunning}
      />
    </div>
  );
}
