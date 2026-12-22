import React from 'react';
import ReactMarkdown from 'react-markdown';

/**
 * Reusable, XSS-safe Markdown-to-React renderer for question statements,
 * interview prompts, rubrics, and explanations.
 * Raw HTML is not executed (no rehype-raw).
 */
export default function MarkdownRenderer({ content = '', className = '', compact = false }) {
  if (!content || typeof content !== 'string') return null;

  const textSize = compact ? 'text-xs' : 'text-sm';

  return (
    <div className={`space-y-2.5 text-slate-700 ${textSize} ${className}`}>
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <h1 className="text-lg font-black text-slate-900 tracking-tight pt-1">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight pt-1">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight pt-1">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-800 pt-1">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="leading-relaxed text-slate-700">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-slate-900">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700">
              {children}
            </em>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1 text-slate-700">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed">
              {children}
            </li>
          ),
          code: ({ inline, children }) =>
            inline ? (
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-purple-800 font-mono text-[0.9em] border border-slate-200/70">
                {children}
              </code>
            ) : (
              <pre className="p-3 rounded-xl bg-gradient-to-r from-[#EC4899] via-[#DB2777] to-[#9333EA] text-white font-mono text-xs overflow-x-auto my-2 shadow-sm">
                <code>{children}</code>
              </pre>
            ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-purple-400 pl-3 py-1 bg-purple-50/40 rounded-r-lg text-slate-700">
              {children}
            </blockquote>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
