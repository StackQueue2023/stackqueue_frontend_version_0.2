/**
 * Dynamic course-based tool, component, and template configuration for SQ Creative Studio.
 * Supports all non-coding courses without hardcoding course names in the studio UI.
 */

export const STUDIO_PRESETS = {
  FIGMA_DESIGN_WORKSPACE: {
    label: 'UI/UX Design Studio',
    accent: 'purple',
    defaultMode: 'canvas',
    tools: [
      { id: 'frame', label: 'Frame', type: 'frame', defaultW: 240, defaultH: 150, bg: '#F8FAFC', border: '#9333EA', text: '#0F172A' },
      { id: 'card', label: 'Card', type: 'card', defaultW: 190, defaultH: 110, bg: '#FFFFFF', border: '#CBD5E1', text: '#0F172A' },
      { id: 'button', label: 'Button', type: 'button', defaultW: 140, defaultH: 42, bg: '#9333EA', border: '#7E22CE', text: '#FFFFFF' },
      { id: 'text', label: 'Text', type: 'text', defaultW: 180, defaultH: 48, bg: '#FFFFFF', border: '#E2E8F0', text: '#1E293B' },
      { id: 'nav', label: 'Navbar', type: 'bar', defaultW: 280, defaultH: 48, bg: '#EEF2FF', border: '#6366F1', text: '#312E81' }
    ],
    templates: [
      {
        name: 'Mobile Login Screen Wireframe',
        elements: [
          { id: 't1', label: 'Mobile Frame (390x844)', x: 30, y: 20, w: 230, h: 280, bg: '#F8FAFC', border: '#9333EA', text: '#0F172A' },
          { id: 't2', label: 'App Logo & Welcome Heading', x: 55, y: 48, w: 180, h: 46, bg: '#FFFFFF', border: '#E2E8F0', text: '#1E293B' },
          { id: 't3', label: 'Email & Password Inputs', x: 55, y: 110, w: 180, h: 72, bg: '#FFFFFF', border: '#CBD5E1', text: '#475569' },
          { id: 't4', label: 'Sign In CTA (Primary)', x: 55, y: 200, w: 180, h: 40, bg: '#9333EA', border: '#7E22CE', text: '#FFFFFF' }
        ]
      }
    ]
  },
  GRAPHIC_DESIGN: {
    label: 'Graphic Design Studio',
    accent: 'pink',
    defaultMode: 'canvas',
    tools: [
      { id: 'poster', label: 'Poster Frame', type: 'frame', defaultW: 240, defaultH: 180, bg: '#FFF1F2', border: '#EC4899', text: '#831843' },
      { id: 'headline', label: 'Headline', type: 'text', defaultW: 200, defaultH: 52, bg: '#FFFFFF', border: '#F472B6', text: '#1E293B' },
      { id: 'badge', label: 'Badge / Shape', type: 'card', defaultW: 130, defaultH: 50, bg: '#EC4899', border: '#DB2777', text: '#FFFFFF' },
      { id: 'image', label: 'Visual / Image', type: 'card', defaultW: 170, defaultH: 110, bg: '#FDF4FF', border: '#C084FC', text: '#6B21A8' }
    ],
    templates: [
      {
        name: 'Event Promotional Banner',
        elements: [
          { id: 'g1', label: 'Banner Canvas (1200x628)', x: 25, y: 20, w: 300, h: 180, bg: '#FFF1F2', border: '#EC4899', text: '#831843' },
          { id: 'g2', label: 'Hero Event Headline', x: 45, y: 50, w: 200, h: 48, bg: '#FFFFFF', border: '#F472B6', text: '#0F172A' },
          { id: 'g3', label: 'Register Now CTA', x: 45, y: 120, w: 140, h: 40, bg: '#EC4899', border: '#DB2777', text: '#FFFFFF' }
        ]
      }
    ]
  },
  DIAGRAM_WORKSPACE: {
    label: 'Networking & Topology Builder',
    accent: 'blue',
    defaultMode: 'canvas',
    tools: [
      { id: 'router', label: 'Router', type: 'node', defaultW: 130, defaultH: 56, bg: '#EFF6FF', border: '#2563EB', text: '#1E3A8A' },
      { id: 'switch', label: 'Switch', type: 'node', defaultW: 130, defaultH: 56, bg: '#F0FDF4', border: '#16A34A', text: '#14532D' },
      { id: 'firewall', label: 'Firewall', type: 'node', defaultW: 130, defaultH: 56, bg: '#FEF2F2', border: '#DC2626', text: '#7F1D1D' },
      { id: 'server', label: 'Server / Host', type: 'node', defaultW: 140, defaultH: 60, bg: '#F8FAFC', border: '#475569', text: '#0F172A' },
      { id: 'link', label: 'Connection Link', type: 'connector', defaultW: 120, defaultH: 28, bg: '#DBEAFE', border: '#3B82F6', text: '#1D4ED8' }
    ],
    templates: [
      {
        name: 'Enterprise LAN + DMZ Topology',
        elements: [
          { id: 'n1', label: 'Edge Firewall (DMZ)', x: 110, y: 20, w: 150, h: 54, bg: '#FEF2F2', border: '#DC2626', text: '#7F1D1D' },
          { id: 'n2', label: 'Core Router (10.0.0.1)', x: 110, y: 100, w: 150, h: 54, bg: '#EFF6FF', border: '#2563EB', text: '#1E3A8A' },
          { id: 'n3', label: 'VLAN 10 Switch', x: 30, y: 190, w: 140, h: 52, bg: '#F0FDF4', border: '#16A34A', text: '#14532D' },
          { id: 'n4', label: 'App Server Cluster', x: 200, y: 190, w: 150, h: 52, bg: '#F8FAFC', border: '#475569', text: '#0F172A' }
        ]
      }
    ]
  },
  CLOUD_SANDBOX: {
    label: 'Cloud Architecture Studio',
    accent: 'blue',
    defaultMode: 'canvas',
    tools: [
      { id: 'vpc', label: 'VPC / Network', type: 'frame', defaultW: 250, defaultH: 150, bg: '#F0F9FF', border: '#0284C7', text: '#0C4A6E' },
      { id: 'compute', label: 'Compute / EC2', type: 'node', defaultW: 140, defaultH: 56, bg: '#FFF7ED', border: '#EA580C', text: '#7C2D12' },
      { id: 'storage', label: 'Object Storage', type: 'node', defaultW: 140, defaultH: 56, bg: '#ECFDF5', border: '#059669', text: '#064E3B' },
      { id: 'lb', label: 'Load Balancer', type: 'node', defaultW: 150, defaultH: 52, bg: '#F5F3FF', border: '#7C3AED', text: '#4C1D95' }
    ],
    templates: [
      {
        name: 'High-Availability 3-Tier Cloud',
        elements: [
          { id: 'c1', label: 'Application Load Balancer', x: 100, y: 20, w: 180, h: 50, bg: '#F5F3FF', border: '#7C3AED', text: '#4C1D95' },
          { id: 'c2', label: 'Auto-Scaling Compute', x: 40, y: 100, w: 150, h: 56, bg: '#FFF7ED', border: '#EA580C', text: '#7C2D12' },
          { id: 'c3', label: 'Managed DB & S3 Bucket', x: 210, y: 100, w: 150, h: 56, bg: '#ECFDF5', border: '#059669', text: '#064E3B' }
        ]
      }
    ]
  },
  MARKETING_WORKSPACE: {
    label: 'Digital Marketing Studio',
    accent: 'pink',
    defaultMode: 'document',
    tools: [
      { id: 'funnel', label: 'Funnel Stage', type: 'card', defaultW: 170, defaultH: 64, bg: '#FDF2F8', border: '#DB2777', text: '#831843' },
      { id: 'ad', label: 'Ad Creative Block', type: 'card', defaultW: 190, defaultH: 96, bg: '#FFFFFF', border: '#9333EA', text: '#1E293B' },
      { id: 'kpi', label: 'KPI Target Card', type: 'card', defaultW: 160, defaultH: 68, bg: '#ECFDF5', border: '#10B981', text: '#065F46' }
    ],
    templates: [
      {
        name: 'Campaign Funnel Blueprint',
        elements: [
          { id: 'm1', label: 'Awareness: Paid Social & SEO', x: 80, y: 20, w: 220, h: 56, bg: '#FDF2F8', border: '#DB2777', text: '#831843' },
          { id: 'm2', label: 'Consideration: Lead Magnet', x: 80, y: 95, w: 220, h: 56, bg: '#FAF5FF', border: '#9333EA', text: '#581C87' },
          { id: 'm3', label: 'Conversion: Retargeting & Offer', x: 80, y: 170, w: 220, h: 56, bg: '#ECFDF5', border: '#10B981', text: '#065F46' }
        ]
      }
    ]
  },
  QA_WORKSPACE: {
    label: 'Software Testing & QA Studio',
    accent: 'emerald',
    defaultMode: 'document',
    tools: [
      { id: 'testcase', label: 'Test Case Block', type: 'card', defaultW: 210, defaultH: 76, bg: '#ECFDF5', border: '#059669', text: '#064E3B' },
      { id: 'bug', label: 'Bug Report Card', type: 'card', defaultW: 210, defaultH: 76, bg: '#FEF2F2', border: '#DC2626', text: '#7F1D1D' },
      { id: 'assert', label: 'Expected vs Actual', type: 'card', defaultW: 210, defaultH: 70, bg: '#F8FAFC', border: '#64748B', text: '#0F172A' }
    ],
    templates: [
      {
        name: 'Test Suite & Bug Matrix',
        elements: [
          { id: 'q1', label: 'TC-01: Valid Login Flow (Pass)', x: 30, y: 25, w: 220, h: 68, bg: '#ECFDF5', border: '#059669', text: '#064E3B' },
          { id: 'q2', label: 'BUG-02: Empty Email Validation', x: 30, y: 110, w: 220, h: 68, bg: '#FEF2F2', border: '#DC2626', text: '#7F1D1D' }
        ]
      }
    ]
  },
  SPREADSHEET_WORKSPACE: {
    label: 'Analytics & Report Studio',
    accent: 'blue',
    defaultMode: 'document',
    tools: [
      { id: 'kpi', label: 'KPI Metric Card', type: 'card', defaultW: 165, defaultH: 74, bg: '#EFF6FF', border: '#2563EB', text: '#1E3A8A' },
      { id: 'chart', label: 'Chart Block', type: 'card', defaultW: 210, defaultH: 110, bg: '#FFFFFF', border: '#6366F1', text: '#312E81' },
      { id: 'table', label: 'Data Table Block', type: 'card', defaultW: 220, defaultH: 95, bg: '#F8FAFC', border: '#475569', text: '#0F172A' }
    ],
    templates: [
      {
        name: 'Executive KPI Dashboard',
        elements: [
          { id: 'a1', label: 'KPI: Monthly Revenue & Growth', x: 30, y: 20, w: 170, h: 72, bg: '#EFF6FF', border: '#2563EB', text: '#1E3A8A' },
          { id: 'a2', label: 'Trend Chart: Cohort Retention', x: 215, y: 20, w: 185, h: 110, bg: '#FFFFFF', border: '#6366F1', text: '#312E81' }
        ]
      }
    ]
  },
  TEXT_ANALYSIS_WORKSPACE: {
    label: 'SQ Creative Studio',
    accent: 'purple',
    defaultMode: 'document',
    tools: [
      { id: 'concept', label: 'Concept Block', type: 'card', defaultW: 200, defaultH: 72, bg: '#FAF5FF', border: '#9333EA', text: '#581C87' },
      { id: 'risk', label: 'Risk / Analysis', type: 'card', defaultW: 200, defaultH: 72, bg: '#FFFBEB', border: '#D97706', text: '#78350F' },
      { id: 'deliverable', label: 'Deliverable Note', type: 'card', defaultW: 200, defaultH: 72, bg: '#F8FAFC', border: '#64748B', text: '#0F172A' }
    ],
    templates: [
      {
        name: 'Structured Analysis & Architecture',
        elements: [
          { id: 's1', label: '1. Problem & Threat Scope', x: 30, y: 20, w: 230, h: 66, bg: '#FAF5FF', border: '#9333EA', text: '#581C87' },
          { id: 's2', label: '2. Mitigation & Action Plan', x: 30, y: 105, w: 230, h: 66, bg: '#ECFDF5', border: '#059669', text: '#064E3B' }
        ]
      }
    ]
  }
};

export function resolveStudioPreset(task = {}) {
  const ws = String(task.workspaceType || '').toUpperCase();
  const exec = String(task.executionType || '').toUpperCase();
  const combined = `${task.domain || ''} ${task.technology || ''} ${task.topic || ''} ${task.title || ''}`.toLowerCase();

  if (ws.includes('FIGMA') || exec === 'DESIGN_WORKSPACE' || combined.includes('figma') || combined.includes('ui/ux')) {
    return STUDIO_PRESETS.FIGMA_DESIGN_WORKSPACE;
  }
  if (ws.includes('GRAPHIC') || combined.includes('photoshop') || combined.includes('illustrator') || combined.includes('graphic')) {
    return STUDIO_PRESETS.GRAPHIC_DESIGN;
  }
  if (ws.includes('DIAGRAM') || exec === 'DIAGRAM_BUILDER' || combined.includes('network') || combined.includes('topology') || combined.includes('subnet')) {
    return STUDIO_PRESETS.DIAGRAM_WORKSPACE;
  }
  if (ws.includes('CLOUD') || exec === 'CLOUD_SANDBOX' || combined.includes('aws') || combined.includes('azure') || combined.includes('cloud')) {
    return STUDIO_PRESETS.CLOUD_SANDBOX;
  }
  if (ws.includes('MARKETING') || exec === 'CAMPAIGN_WORKSPACE' || combined.includes('marketing') || combined.includes('seo')) {
    return STUDIO_PRESETS.MARKETING_WORKSPACE;
  }
  if (ws.includes('QA') || exec === 'QA_WORKSPACE' || combined.includes('testing') || combined.includes('selenium') || combined.includes('bug')) {
    return STUDIO_PRESETS.QA_WORKSPACE;
  }
  if (ws.includes('SPREADSHEET') || exec === 'SPREADSHEET_EDITOR' || combined.includes('excel') || combined.includes('analytics') || combined.includes('power bi')) {
    return STUDIO_PRESETS.SPREADSHEET_WORKSPACE;
  }
  return STUDIO_PRESETS.TEXT_ANALYSIS_WORKSPACE;
}
