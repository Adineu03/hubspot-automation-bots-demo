import React, { useState } from 'react';
import { Bot, Sparkles, Zap, CheckCircle, Upload, Play, Loader2, Wand2, ClipboardCheck, AlertTriangle, XCircle, CheckCircle2 } from 'lucide-react';

export default function CleanupTab({ contacts, cleanedContacts, setCleanedContacts, handleCleanup, pushToHubSpot, loading, isConnected }) {
  const [cleanupMessages, setCleanupMessages] = useState([]);
  const [standardizeMessages, setStandardizeMessages] = useState([]);
  const [isCleanupProcessing, setIsCleanupProcessing] = useState(false);
  const [isStandardizeProcessing, setIsStandardizeProcessing] = useState(false);
  const [isAuditProcessing, setIsAuditProcessing] = useState(false);
  const [cleanupProgress, setCleanupProgress] = useState(0);
  const [standardizeProgress, setStandardizeProgress] = useState(0);
  const [auditProgress, setAuditProgress] = useState(0);
  const [phoneFormat, setPhoneFormat] = useState('dashes');
  const [nameFormat, setNameFormat] = useState('title');
  const [emailFormat, setEmailFormat] = useState('lowercase');
  const [auditReport, setAuditReport] = useState(null);

  const analyzeIssues = (data) => {
    const issues = [];
    data.forEach((c) => {
      if (!c.email) issues.push({ id: c.id, field: 'email', type: 'missing' });
      else if (!c.email.includes('@')) issues.push({ id: c.id, field: 'email', type: 'invalid' });
      if (!c.phone) issues.push({ id: c.id, field: 'phone', type: 'missing' });
      if (!c.firstName) issues.push({ id: c.id, field: 'firstName', type: 'missing' });
      if (!c.lastName) issues.push({ id: c.id, field: 'lastName', type: 'missing' });
      if (!c.company) issues.push({ id: c.id, field: 'company', type: 'missing' });
    });
    return issues;
  };

  const generateAuditReport = (data) => {
    const total = data.length;
    const report = {
      totalRecords: total,
      completeness: {
        email: { filled: 0, missing: 0, invalid: 0 },
        phone: { filled: 0, missing: 0 },
        firstName: { filled: 0, missing: 0 },
        lastName: { filled: 0, missing: 0 },
        company: { filled: 0, missing: 0 }
      },
      overallScore: 0,
      criticalGaps: [],
      recommendations: []
    };

    data.forEach(c => {
      if (!c.email) { report.completeness.email.missing++; report.criticalGaps.push(`#${c.id}: No email`); }
      else if (!c.email.includes('@')) { report.completeness.email.invalid++; report.criticalGaps.push(`#${c.id}: Bad email`); }
      else { report.completeness.email.filled++; }

      if (!c.phone) { report.completeness.phone.missing++; }
      else { report.completeness.phone.filled++; }

      if (!c.firstName) { report.completeness.firstName.missing++; report.criticalGaps.push(`#${c.id}: No name`); }
      else { report.completeness.firstName.filled++; }

      if (!c.lastName) { report.completeness.lastName.missing++; }
      else { report.completeness.lastName.filled++; }

      if (!c.company) { report.completeness.company.missing++; }
      else { report.completeness.company.filled++; }
    });

    const fields = ['email', 'phone', 'firstName', 'lastName', 'company'];
    let totalFilled = 0;
    fields.forEach(f => { totalFilled += report.completeness[f].filled; });
    report.overallScore = Math.round((totalFilled / (total * fields.length)) * 100);

    if (report.completeness.email.missing > 0) report.recommendations.push('Fix missing emails');
    if (report.completeness.email.invalid > 0) report.recommendations.push('Fix invalid emails');
    if (report.completeness.phone.missing > 0) report.recommendations.push('Add phone numbers');
    if (report.overallScore < 80) report.recommendations.push('Review critical gaps');

    return report;
  };

  const addCleanupMessage = (type, text, delay) => new Promise(resolve => {
    setTimeout(() => { setCleanupMessages(prev => [...prev, { type, text }]); resolve(); }, delay);
  });

  const addStandardizeMessage = (type, text, delay) => new Promise(resolve => {
    setTimeout(() => { setStandardizeMessages(prev => [...prev, { type, text }]); resolve(); }, delay);
  });

  const runAudit = async () => {
    const dataToAudit = cleanedContacts.length > 0 ? cleanedContacts : contacts;
    if (dataToAudit.length === 0) { setAuditReport({ error: 'No data' }); return; }

    setIsAuditProcessing(true);
    setAuditProgress(0);
    setAuditReport(null);

    for (let i = 25; i <= 100; i += 25) {
      await new Promise(r => setTimeout(r, 250));
      setAuditProgress(i);
    }
    
    setAuditReport(generateAuditReport(dataToAudit));
    setIsAuditProcessing(false);
  };

  const startCleanup = async () => {
    if (contacts.length === 0) { setCleanupMessages([{ type: 'error', text: '❌ No contacts' }]); return; }

    setIsCleanupProcessing(true);
    setCleanupMessages([]);
    setCleanupProgress(0);

    const issues = analyzeIssues(contacts);
    
    await addCleanupMessage('bot', '🔍 Analyzing...', 300);
    setCleanupProgress(30);
    await addCleanupMessage('issue', `⚠️ ${issues.length} issues`, 400);
    setCleanupProgress(60);
    await handleCleanup();
    setCleanupProgress(90);
    await addCleanupMessage('success', `✅ Fixed!`, 300);
    setCleanupProgress(100);
    setIsCleanupProcessing(false);
  };

  const handleStandardize = async () => {
    if (cleanedContacts.length === 0 && contacts.length === 0) { setStandardizeMessages([{ type: 'error', text: '❌ No data' }]); return; }

    setIsStandardizeProcessing(true);
    setStandardizeMessages([]);
    setStandardizeProgress(0);

    await addStandardizeMessage('bot', '🔧 Formatting...', 300);
    setStandardizeProgress(50);

    try {
      const res = await fetch('/api/standardize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneFormat, nameFormat, emailFormat })
      });
      const data = await res.json();
      setStandardizeProgress(100);
      await addStandardizeMessage('success', `✅ Done!`, 300);
      if (setCleanedContacts) setCleanedContacts(data.standardized);
    } catch (err) {
      await addStandardizeMessage('error', '❌ ' + err.message, 300);
    }
    setIsStandardizeProcessing(false);
  };

  const msgStyle = {
    bot: 'bg-blue-50 border-blue-200 text-blue-700',
    issue: 'bg-amber-50 border-amber-200 text-amber-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    error: 'bg-red-50 border-red-200 text-red-700'
  };

  const getScoreColor = (s) => s >= 90 ? 'text-emerald-600' : s >= 70 ? 'text-amber-600' : s >= 50 ? 'text-orange-600' : 'text-red-600';
  const getScoreBg = (s) => s >= 90 ? 'bg-emerald-50 border-emerald-200' : s >= 70 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';

  return (
    <div className="grid grid-cols-4 gap-4">
      {/* Cleanup Bot */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center shadow-sm">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Cleanup Bot</h3>
            <p className="text-slate-500 text-xs">Fix data issues</p>
          </div>
        </div>

        {isCleanupProcessing && (
          <div className="px-4 py-2 bg-violet-50 border-b border-violet-100">
            <div className="h-1.5 bg-violet-100 rounded-full overflow-hidden">
              <div className="h-full bg-violet-500 transition-all duration-300 rounded-full" style={{ width: `${cleanupProgress}%` }} />
            </div>
          </div>
        )}

        <div className="p-3 flex-1 overflow-y-auto scrollbar-thin space-y-2 max-h-48 bg-white">
          {cleanupMessages.length === 0 && !isCleanupProcessing && (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-8">
              <Sparkles className="w-8 h-8 mb-2 opacity-60" />
              <p className="text-xs">Click to start cleanup</p>
            </div>
          )}
          {cleanupMessages.map((m, i) => (
            <div key={i} className={`p-2.5 rounded-lg border text-xs font-medium ${msgStyle[m.type]}`}>{m.text}</div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50">
          <button
            onClick={startCleanup}
            disabled={isCleanupProcessing || contacts.length === 0}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-violet-500 to-purple-500 text-white font-medium text-sm disabled:opacity-50 shadow-sm hover:shadow transition-all"
          >
            {isCleanupProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            {isCleanupProcessing ? 'Running...' : 'Start Cleanup'}
          </button>
        </div>
      </div>

      {/* Standardize Bot */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-sm">
            <Wand2 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Standardize</h3>
            <p className="text-slate-500 text-xs">Format data</p>
          </div>
        </div>

        {isStandardizeProcessing && (
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-100">
            <div className="h-1.5 bg-amber-100 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 transition-all duration-300 rounded-full" style={{ width: `${standardizeProgress}%` }} />
            </div>
          </div>
        )}

        <div className="p-3 flex-1 overflow-y-auto scrollbar-thin max-h-48 bg-white">
          {standardizeMessages.length === 0 && !isStandardizeProcessing ? (
            <div className="space-y-3">
              <div>
                <label className="text-slate-600 text-xs font-medium mb-1.5 block">Phone Format</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[{ v: 'dashes', l: '+1-555-123' }, { v: 'parentheses', l: '(555) 123' }].map(o => (
                    <button
                      key={o.v}
                      onClick={() => setPhoneFormat(o.v)}
                      className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        phoneFormat === o.v
                          ? 'bg-amber-100 text-amber-700 border border-amber-300'
                          : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-slate-600 text-xs font-medium mb-1.5 block">Name Format</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[{ v: 'title', l: 'Title' }, { v: 'upper', l: 'UPPER' }, { v: 'lower', l: 'lower' }].map(o => (
                    <button
                      key={o.v}
                      onClick={() => setNameFormat(o.v)}
                      className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        nameFormat === o.v
                          ? 'bg-blue-100 text-blue-700 border border-blue-300'
                          : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setEmailFormat(emailFormat === 'lowercase' ? 'original' : 'lowercase')}
                className={`w-full px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  emailFormat === 'lowercase'
                    ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                    : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {emailFormat === 'lowercase' ? '✓ Lowercase Email' : 'Keep Original'}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {standardizeMessages.map((m, i) => (
                <div key={i} className={`p-2.5 rounded-lg border text-xs font-medium ${msgStyle[m.type]}`}>{m.text}</div>
              ))}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50">
          <button
            onClick={handleStandardize}
            disabled={isStandardizeProcessing || (cleanedContacts.length === 0 && contacts.length === 0)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium text-sm disabled:opacity-50 shadow-sm hover:shadow transition-all"
          >
            {isStandardizeProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {isStandardizeProcessing ? 'Running...' : 'Standardize'}
          </button>
          {standardizeMessages.length > 0 && !isStandardizeProcessing && (
            <button onClick={() => setStandardizeMessages([])} className="w-full mt-2 text-xs text-slate-500 hover:text-slate-700 font-medium">
              ← Back to Options
            </button>
          )}
        </div>
      </div>

      {/* Audit Agent */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center shadow-sm">
            <ClipboardCheck className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Audit Agent</h3>
            <p className="text-slate-500 text-xs">Quality report</p>
          </div>
        </div>

        {isAuditProcessing && (
          <div className="px-4 py-2 bg-cyan-50 border-b border-cyan-100">
            <div className="h-1.5 bg-cyan-100 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-500 transition-all duration-300 rounded-full" style={{ width: `${auditProgress}%` }} />
            </div>
          </div>
        )}

        <div className="p-3 flex-1 overflow-y-auto scrollbar-thin max-h-48 bg-white">
          {!auditReport && !isAuditProcessing && (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-8">
              <ClipboardCheck className="w-8 h-8 mb-2 opacity-60" />
              <p className="text-xs">Run audit report</p>
            </div>
          )}
          
          {auditReport && !auditReport.error && (
            <div className="space-y-3">
              <div className={`p-3 rounded-lg border ${getScoreBg(auditReport.overallScore)}`}>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 text-xs font-medium">Quality Score</span>
                  <span className={`text-xl font-bold ${getScoreColor(auditReport.overallScore)}`}>
                    {auditReport.overallScore}%
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-slate-600 text-xs font-semibold">Field Completeness</p>
                {Object.entries(auditReport.completeness).map(([f, d]) => (
                  <div key={f} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <span className="text-slate-600 capitalize font-medium">{f}</span>
                    {d.missing > 0 ? (
                      <span className="text-red-600 flex items-center gap-1 font-medium">
                        <XCircle className="w-3.5 h-3.5" /> {d.missing} missing
                      </span>
                    ) : (
                      <span className="text-emerald-600 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {d.filled} complete
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {auditReport.criticalGaps.length > 0 && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-red-700 text-xs font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> {auditReport.criticalGaps.length} Critical Issues
                  </p>
                </div>
              )}

              {auditReport.recommendations.length > 0 && (
                <div className="space-y-1">
                  <p className="text-slate-600 text-xs font-semibold">Recommendations</p>
                  {auditReport.recommendations.slice(0, 2).map((r, i) => (
                    <p key={i} className="text-xs text-cyan-700 font-medium">• {r}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          {auditReport?.error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {auditReport.error}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50">
          <button
            onClick={runAudit}
            disabled={isAuditProcessing || (cleanedContacts.length === 0 && contacts.length === 0)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium text-sm disabled:opacity-50 shadow-sm hover:shadow transition-all"
          >
            {isAuditProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
            {isAuditProcessing ? 'Auditing...' : 'Run Audit'}
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col shadow-sm">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center shadow-sm">
            <CheckCircle className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-slate-800 font-semibold text-sm">Preview</h3>
            <p className="text-slate-500 text-xs">{cleanedContacts.length} contacts ready</p>
          </div>
        </div>

        <div className="p-3 flex-1 overflow-y-auto scrollbar-thin max-h-48 bg-white">
          {cleanedContacts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-8">
              <Zap className="w-8 h-8 mb-2 opacity-60" />
              <p className="text-xs text-center">Process data<br/>to see preview</p>
            </div>
          ) : (
            <div className="space-y-2">
              {cleanedContacts.slice(0, 6).map(c => (
                <div key={c.id} className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                  <p className="text-slate-800 font-semibold text-xs truncate">{c.firstName} {c.lastName}</p>
                  <p className="text-emerald-700 text-xs truncate">{c.email}</p>
                  <p className="text-slate-500 text-xs truncate">{c.phone}</p>
                </div>
              ))}
              {cleanedContacts.length > 6 && (
                <p className="text-center text-slate-500 text-xs font-medium">+{cleanedContacts.length - 6} more contacts</p>
              )}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50">
          <button
            onClick={pushToHubSpot}
            disabled={loading || cleanedContacts.length === 0}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm disabled:opacity-50 shadow-sm hover:shadow transition-all ${
              isConnected
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white'
                : 'bg-slate-100 text-slate-500 border border-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            {isConnected ? 'Push to HubSpot' : 'Connect First'}
          </button>
        </div>
      </div>
    </div>
  );
}
