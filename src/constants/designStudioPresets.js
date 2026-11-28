/**
 * SQ Design Studio — Presets, Frame Dimensions, Tools & Component Library
 * Zero external Figma branding or URLs.
 */

export const FRAME_PRESETS = [
  { id: 'desktop-1440', label: 'Desktop Large', w: 1440, h: 900, category: 'Desktop' },
  { id: 'desktop-1366', label: 'Desktop Standard', w: 1366, h: 768, category: 'Desktop' },
  { id: 'tablet-768', label: 'Tablet Portrait', w: 768, h: 1024, category: 'Tablet' },
  { id: 'mobile-375', label: 'Mobile Classic', w: 375, h: 812, category: 'Mobile' },
  { id: 'mobile-390', label: 'Mobile Pro', w: 390, h: 844, category: 'Mobile' }
];

export const DESIGN_ELEMENTS = [
  { id: 'frame', label: 'Frame', type: 'frame', w: 390, h: 520, bg: '#FFFFFF', textColor: '#0F172A', borderColor: '#9333EA', borderWidth: 2, borderRadius: 16, fontSize: 12, fontWeight: '700', text: 'App Frame' },
  { id: 'rect', label: 'Rectangle', type: 'rect', w: 180, h: 110, bg: '#F3E8FF', textColor: '#581C87', borderColor: '#C084FC', borderWidth: 1, borderRadius: 12, fontSize: 13, fontWeight: '600', text: 'Rectangle' },
  { id: 'ellipse', label: 'Ellipse', type: 'ellipse', w: 110, h: 110, bg: '#FCE7F3', textColor: '#831843', borderColor: '#F472B6', borderWidth: 1, borderRadius: 999, fontSize: 12, fontWeight: '700', text: 'Circle' },
  { id: 'line', label: 'Line / Divider', type: 'line', w: 220, h: 4, bg: '#CBD5E1', textColor: '#0F172A', borderColor: 'transparent', borderWidth: 0, borderRadius: 2, fontSize: 12, fontWeight: '400', text: '' },
  { id: 'text', label: 'Text Block', type: 'text', w: 220, h: 44, bg: 'transparent', textColor: '#0F172A', borderColor: 'transparent', borderWidth: 0, borderRadius: 4, fontSize: 18, fontWeight: '800', text: 'Heading Text' },
  { id: 'button', label: 'Primary Button', type: 'button', w: 160, h: 44, bg: '#9333EA', textColor: '#FFFFFF', borderColor: '#7E22CE', borderWidth: 0, borderRadius: 12, fontSize: 13, fontWeight: '700', text: 'Get Started' },
  { id: 'input', label: 'Input Field', type: 'input', w: 240, h: 44, bg: '#FFFFFF', textColor: '#64748B', borderColor: '#CBD5E1', borderWidth: 1, borderRadius: 10, fontSize: 12, fontWeight: '500', text: 'Enter email address...' },
  { id: 'navbar', label: 'Navigation Bar', type: 'navbar', w: 480, h: 56, bg: '#FFFFFF', textColor: '#0F172A', borderColor: '#E2E8F0', borderWidth: 1, borderRadius: 12, fontSize: 13, fontWeight: '700', text: 'STACK QUEUE   |   Home   Courses   Profile' },
  { id: 'card', label: 'UI Card', type: 'card', w: 240, h: 140, bg: '#FFFFFF', textColor: '#1E293B', borderColor: '#E2E8F0', borderWidth: 1, borderRadius: 16, fontSize: 13, fontWeight: '700', text: 'Feature Card\nSubtitle & action', shadow: true },
  { id: 'container', label: 'Container', type: 'container', w: 300, h: 180, bg: '#F8FAFC', textColor: '#475569', borderColor: '#CBD5E1', borderWidth: 1, borderRadius: 14, fontSize: 12, fontWeight: '600', text: 'Layout Container', padding: 16 },
  { id: 'autolayout', label: 'Auto Layout', type: 'autolayout', w: 320, h: 120, bg: '#FAF5FF', textColor: '#6B21A8', borderColor: '#D8B4FE', borderWidth: 1, borderRadius: 14, fontSize: 12, fontWeight: '700', text: 'Auto Layout Stack (Flex)', padding: 12, gap: 12, flexDirection: 'row' }
];

export const ASSET_SNIPPETS = [
  { id: 'icon-star', label: 'Star Icon Badge', type: 'ellipse', w: 48, h: 48, bg: '#FEF3C7', textColor: '#D97706', borderColor: '#FDE68A', borderWidth: 1, borderRadius: 999, fontSize: 18, fontWeight: '700', text: '★' },
  { id: 'icon-check', label: 'Success Badge', type: 'ellipse', w: 48, h: 48, bg: '#D1FAE5', textColor: '#059669', borderColor: '#A7F3D0', borderWidth: 1, borderRadius: 999, fontSize: 18, fontWeight: '700', text: '✓' },
  { id: 'avatar', label: 'User Avatar', type: 'ellipse', w: 56, h: 56, bg: '#EDE9FE', textColor: '#6D28D9', borderColor: '#C4B5FD', borderWidth: 2, borderRadius: 999, fontSize: 15, fontWeight: '800', text: 'SQ' },
  { id: 'progress', label: 'Progress Bar', type: 'rect', w: 220, h: 14, bg: '#9333EA', textColor: '#FFFFFF', borderColor: '#7E22CE', borderWidth: 0, borderRadius: 999, fontSize: 9, fontWeight: '700', text: '75%' },
  { id: 'sidebar', label: 'App Sidebar', type: 'container', w: 180, h: 460, bg: '#FFFFFF', textColor: '#334155', borderColor: '#E2E8F0', borderWidth: 1, borderRadius: 12, fontSize: 12, fontWeight: '700', text: 'Dashboard\nCourses\nProgress\nSettings' }
];
