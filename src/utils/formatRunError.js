/**
 * Safely normalizes any error payload (string, Error, object, array, null, undefined)
 * into a human-readable string so UI rendering and string checks never throw.
 */
export function normalizeErrorText(err) {
  if (err === null || err === undefined) return '';
  if (typeof err === 'string') return err;
  if (Array.isArray(err)) {
    return err.map((item) => normalizeErrorText(item)).filter(Boolean).join('\n');
  }
  if (typeof err === 'object') {
    const candidate = err.message ?? err.error ?? err.stderr ?? err.detail ?? err.msg;
    if (candidate !== undefined && candidate !== err) {
      return normalizeErrorText(candidate);
    }
    try {
      return JSON.stringify(err);
    } catch (_) {
      return String(err);
    }
  }
  return String(err);
}

/**
 * Normalizes a code execution runResult object from any backend runner endpoint.
 */
export function normalizeRunResult(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      allPassed: false,
      passedTests: 0,
      totalTests: 0,
      error: normalizeErrorText(raw) || 'Invalid execution response.',
      compilationError: null,
      testResults: []
    };
  }

  const normalizedResults = Array.isArray(raw.testResults)
    ? raw.testResults.map((tr, idx) => ({
        ...tr,
        caseNumber: tr?.caseNumber ?? idx + 1,
        input: typeof tr?.input === 'string' ? tr.input : (tr?.input == null ? '' : String(tr.input)),
        expected: typeof tr?.expected === 'string' ? tr.expected : (tr?.expected == null ? '' : String(tr.expected)),
        actual: typeof tr?.actual === 'string' ? tr.actual : (tr?.actual == null ? '' : String(tr.actual)),
        error: tr?.error ? normalizeErrorText(tr.error) : null
      }))
    : [];

  return {
    ...raw,
    error: raw.error ? normalizeErrorText(raw.error) : null,
    compilationError: raw.compilationError ? normalizeErrorText(raw.compilationError) : null,
    testResults: normalizedResults
  };
}
