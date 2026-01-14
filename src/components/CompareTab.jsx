import React, { useState } from 'react';
import { ArrowRight, Check, X, Minus, TrendingUp, TrendingDown, Equal } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function CompareTab({ original, current, cleaned }) {
  const [viewMode, setViewMode] = useState('side-by-side');

  const hasCleanedData = cleaned.length > 0;

  const countIssues = (data) => {
    let issues = 0;
    data.forEach(c => {
      if (!c.email) issues++;
      else if (!c.email.includes('@')) issues++;
      if (!c.phone) issues++;
      if (!c.firstName || !c.lastName) issues++;
      if (!c.company) issues++;
      if (c.firstName && c.firstName === c.firstName.toLowerCase()) issues++;
    });
    return issues;
  };

  const flawedIssues = countIssues(current);
  const cleanedIssues = hasCleanedData ? countIssues(cleaned) : flawedIssues;
  const improvement = flawedIssues > 0 ? Math.round(((flawedIssues - cleanedIssues) / flawedIssues) * 100) : 0;
  
  const dataToCompare = hasCleanedData ? cleaned : current;
  const comparisonLabel = hasCleanedData ? 'Cleaned' : 'Current (Flawed)';

  const comparisonData = [
    { name: 'Flawed Data', issues: flawedIssues, fill: '#ef4444' },
    { name: comparisonLabel, issues: cleanedIssues, fill: hasCleanedData ? '#10b981' : '#f97316' }
  ];

  const fieldCompare = (orig, curr) => {
    if (!orig && !curr) return 'unchanged';
    if (!orig && curr) return 'added';
    if (orig && !curr) return 'removed';
    if (orig !== curr) return 'changed';
    return 'unchanged';
  };

  const statusIcon = {
    added: <Check className="w-4 h-4 text-emerald-600" />,
    removed: <X className="w-4 h-4 text-red-600" />,
    changed: <ArrowRight className="w-4 h-4 text-blue-600" />,
    unchanged: <Minus className="w-4 h-4 text-slate-400" />
  };

  const statusBg = {
    added: 'bg-emerald-50',
    removed: 'bg-red-50',
    changed: 'bg-blue-50',
    unchanged: 'bg-transparent'
  };

  if (current.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Equal className="w-10 h-10 text-slate-400" />
        </div>
        <h3 className="text-lg font-semibold text-slate-700 mb-2">No Data to Compare</h3>
        <p className="text-slate-500 text-sm">Upload contacts and run cleanup to see comparison</p>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p className="text-slate-500 text-xs font-medium mb-1">Flawed Data Issues</p>
          <p className="text-2xl font-bold text-red-600">{flawedIssues}</p>
        </div>
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p className="text-slate-500 text-xs font-medium mb-1">{hasCleanedData ? 'Cleaned' : 'Current'} Issues</p>
          <p className={`text-2xl font-bold ${hasCleanedData ? 'text-emerald-600' : 'text-orange-600'}`}>{cleanedIssues}</p>
        </div>
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p className="text-slate-500 text-xs font-medium mb-1">Improvement</p>
          <div className="flex items-center gap-2">
            {improvement > 0 ? <TrendingUp className="w-5 h-5 text-emerald-600" /> : improvement < 0 ? <TrendingDown className="w-5 h-5 text-red-600" /> : <Equal className="w-5 h-5 text-slate-400" />}
            <p className={`text-2xl font-bold ${improvement > 0 ? 'text-emerald-600' : improvement < 0 ? 'text-red-600' : 'text-slate-500'}`}>{improvement}%</p>
          </div>
        </div>
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
          <p className="text-slate-500 text-xs font-medium mb-1">Total Records</p>
          <p className="text-2xl font-bold text-slate-800">{current.length}</p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-200">
        <h3 className="text-slate-700 font-semibold mb-4 text-sm">Issues Comparison</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={comparisonData} layout="vertical">
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
            <YAxis type="category" dataKey="name" width={100} tick={{ fill: '#64748b', fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
            <Bar dataKey="issues" radius={[0, 6, 6, 0]}>{comparisonData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* View Toggle */}
      <div className="flex gap-2 mb-4">
        <button onClick={() => setViewMode('side-by-side')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${viewMode === 'side-by-side' ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'}`}>
          Side by Side
        </button>
        <button onClick={() => setViewMode('diff')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${viewMode === 'diff' ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'}`}>
          Diff View
        </button>
      </div>

      {/* Comparison Table */}
      {viewMode === 'side-by-side' ? (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
            <div className="p-3 border-b border-slate-200 bg-red-50">
              <h4 className="text-red-700 font-semibold text-sm">Flawed Data</h4>
            </div>
            <div className="max-h-80 overflow-y-auto scrollbar-thin">
              {current.map((contact, idx) => (
                <div key={idx} className="p-3 border-b border-slate-100 hover:bg-slate-50">
                  <p className="text-slate-800 font-medium text-sm">{contact.firstName} {contact.lastName}</p>
                  <p className="text-slate-500 text-xs">{contact.email || '—'}</p>
                  <div className="flex gap-4 text-xs text-slate-400 mt-1">
                    <span>{contact.phone || 'No phone'}</span>
                    <span>{contact.company || 'No company'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
            <div className={`p-3 border-b border-slate-200 ${hasCleanedData ? 'bg-emerald-50' : 'bg-orange-50'}`}>
              <h4 className={`font-semibold text-sm ${hasCleanedData ? 'text-emerald-700' : 'text-orange-700'}`}>{comparisonLabel}</h4>
            </div>
            <div className="max-h-80 overflow-y-auto scrollbar-thin">
              {dataToCompare.map((contact, idx) => {
                const flawed = current[idx] || {};
                const nameChanged = contact.firstName !== flawed.firstName || contact.lastName !== flawed.lastName;
                const emailChanged = contact.email !== flawed.email;
                const phoneChanged = contact.phone !== flawed.phone;

                return (
                  <div key={idx} className="p-3 border-b border-slate-100 hover:bg-slate-50">
                    <p className={`font-medium text-sm ${nameChanged ? 'text-blue-600' : 'text-slate-800'}`}>
                      {contact.firstName} {contact.lastName}
                      {nameChanged && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">changed</span>}
                    </p>
                    <p className={`text-xs ${emailChanged ? 'text-blue-600' : 'text-slate-500'}`}>
                      {contact.email || '—'}
                      {emailChanged && <span className="ml-2 text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">changed</span>}
                    </p>
                    <div className="flex gap-4 text-xs mt-1">
                      <span className={phoneChanged ? 'text-blue-600' : 'text-slate-400'}>{contact.phone || 'No phone'}</span>
                      <span className="text-slate-400">{contact.company || 'No company'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <h4 className="text-slate-700 font-semibold text-sm">Changes Diff</h4>
          </div>
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            <table className="w-full">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">Field</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">Flawed</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">{comparisonLabel}</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {current.map((flawed, idx) => {
                  const cleanedItem = dataToCompare[idx] || {};
                  const fields = ['firstName', 'lastName', 'email', 'phone', 'company'];
                  
                  return fields.map((field) => {
                    const status = fieldCompare(flawed[field], cleanedItem[field]);
                    if (status === 'unchanged') return null;
                    
                    return (
                      <tr key={`${idx}-${field}`} className={statusBg[status]}>
                        <td className="px-4 py-2 text-slate-600 text-xs font-medium">#{idx + 1} - {field}</td>
                        <td className="px-4 py-2 text-red-600 text-xs">{flawed[field] || '(empty)'}</td>
                        <td className="px-4 py-2 text-emerald-600 text-xs">{cleanedItem[field] || '(empty)'}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            {statusIcon[status]}
                            <span className="text-xs text-slate-600 capitalize font-medium">{status}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
