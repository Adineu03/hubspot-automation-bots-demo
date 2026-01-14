import React, { useState } from 'react';
import { Upload, FileSpreadsheet, Users, AlertCircle, Mail, Phone, Building, User } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import Papa from 'papaparse';

export default function ContactsTab({ contacts, setContacts, setOriginalContacts, generateSample, loading }) {
  const [dragActive, setDragActive] = useState(false);

  const analyzeIssues = () => {
    const issues = { missingEmail: 0, invalidEmail: 0, missingPhone: 0, missingName: 0, missingCompany: 0, lowercaseName: 0 };
    contacts.forEach(c => {
      if (!c.email) issues.missingEmail++;
      else if (!c.email.includes('@')) issues.invalidEmail++;
      if (!c.phone) issues.missingPhone++;
      if (!c.firstName || !c.lastName) issues.missingName++;
      if (!c.company) issues.missingCompany++;
      if (c.firstName && c.firstName === c.firstName.toLowerCase()) issues.lowercaseName++;
    });
    return issues;
  };

  const issues = analyzeIssues();
  const totalIssues = Object.values(issues).reduce((a, b) => a + b, 0);
  const healthScore = contacts.length > 0 ? Math.round(((contacts.length * 6 - totalIssues) / (contacts.length * 6)) * 100) : 100;

  const pieData = [
    { name: 'Healthy', value: healthScore, color: '#10b981' },
    { name: 'Issues', value: 100 - healthScore, color: '#ef4444' }
  ];

  const barData = [
    { name: 'Missing Email', value: issues.missingEmail, color: '#ef4444' },
    { name: 'Invalid Email', value: issues.invalidEmail, color: '#f97316' },
    { name: 'Missing Phone', value: issues.missingPhone, color: '#eab308' },
    { name: 'Missing Name', value: issues.missingName, color: '#8b5cf6' },
    { name: 'Missing Company', value: issues.missingCompany, color: '#3b82f6' },
    { name: 'Lowercase Name', value: issues.lowercaseName, color: '#ec4899' }
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  };

  const handleFile = (file) => {
    Papa.parse(file, {
      header: true,
      complete: async (results) => {
        const mapped = results.data.filter(r => r.email || r.firstName).map(r => ({
          firstName: r.firstName || r.first_name || r.name?.split(' ')[0] || '',
          lastName: r.lastName || r.last_name || r.name?.split(' ')[1] || '',
          email: r.email || '',
          phone: r.phone || r.telephone || '',
          company: r.company || r.organization || ''
        }));
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ csvData: JSON.stringify(mapped) })
          });
          const data = await res.json();
          setContacts(data.contacts);
          setOriginalContacts(data.original);
        } catch (err) { console.error(err); }
      }
    });
  };

  const getFieldStatus = (value, type) => {
    if (!value) return 'missing';
    if (type === 'email' && !value.includes('@')) return 'invalid';
    if (type === 'name' && value === value.toLowerCase()) return 'warning';
    return 'valid';
  };

  const statusColors = { valid: 'text-emerald-600', warning: 'text-amber-600', invalid: 'text-orange-600', missing: 'text-red-500' };

  return (
    <div>
      {contacts.length === 0 ? (
        <div className="text-center py-16">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-16 transition-all ${
              dragActive ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 hover:border-slate-400 bg-slate-50'
            }`}
          >
            <Upload className="w-14 h-14 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-700 mb-2">Upload CSV File</h3>
            <p className="text-slate-500 mb-6 text-sm">Drag and drop your contacts CSV or click to browse</p>
            <input type="file" accept=".csv" onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])} className="hidden" id="file-upload" />
            <label htmlFor="file-upload" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-500 text-white font-medium cursor-pointer hover:bg-indigo-600 transition-all shadow-sm">
              <FileSpreadsheet className="w-5 h-5" /> Choose File
            </label>
          </div>
          <div className="mt-6">
            <p className="text-slate-500 mb-3 text-sm">Or generate sample data with synthetic flaws</p>
            <button onClick={generateSample} disabled={loading} className="px-6 py-3 rounded-xl bg-slate-100 text-slate-700 font-medium hover:bg-slate-200 transition-all border border-slate-200 disabled:opacity-50">
              {loading ? 'Generating...' : 'Generate Sample Data'}
            </button>
          </div>
        </div>
      ) : (
        <div>
          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-slate-500 text-xs font-medium">Total Contacts</p>
                  <p className="text-2xl font-bold text-slate-800">{contacts.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-slate-500 text-xs font-medium">Total Issues</p>
                  <p className="text-2xl font-bold text-slate-800">{totalIssues}</p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${healthScore > 70 ? 'bg-emerald-100' : healthScore > 40 ? 'bg-amber-100' : 'bg-red-100'}`}>
                  <span className={`text-lg font-bold ${healthScore > 70 ? 'text-emerald-600' : healthScore > 40 ? 'text-amber-600' : 'text-red-600'}`}>%</span>
                </div>
                <div>
                  <p className="text-slate-500 text-xs font-medium">Health Score</p>
                  <p className="text-2xl font-bold text-slate-800">{healthScore}%</p>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <button onClick={generateSample} disabled={loading} className="w-full h-full flex items-center justify-center gap-2 text-indigo-600 hover:text-indigo-700 transition-all font-medium">
                <Upload className="w-5 h-5" /> Reload Data
              </button>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <h3 className="text-slate-700 font-semibold mb-4 text-sm">Data Health</h3>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-6">
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span className="text-slate-600 text-xs font-medium">Healthy</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span className="text-slate-600 text-xs font-medium">Issues</span></div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
              <h3 className="text-slate-700 font-semibold mb-4 text-sm">Issues Breakdown</h3>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={barData} layout="vertical">
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>{barData.map((entry, index) => <Cell key={index} fill={entry.color} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Contacts Table */}
          <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-slate-700 font-semibold text-sm">Contact Details</h3>
            </div>
            <div className="overflow-x-auto max-h-80 scrollbar-thin">
              <table className="w-full">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Phone</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Company</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contacts.map((contact) => {
                    const nameStatus = getFieldStatus(contact.firstName, 'name');
                    const emailStatus = getFieldStatus(contact.email, 'email');
                    const phoneStatus = getFieldStatus(contact.phone, 'phone');
                    const companyStatus = getFieldStatus(contact.company, 'company');
                    const hasIssue = [nameStatus, emailStatus, phoneStatus, companyStatus].some(s => s !== 'valid');

                    return (
                      <tr key={contact.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <User className={`w-4 h-4 ${statusColors[nameStatus]}`} />
                            <span className={`text-sm ${statusColors[nameStatus]}`}>{contact.firstName || '—'} {contact.lastName || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Mail className={`w-4 h-4 ${statusColors[emailStatus]}`} />
                            <span className={`text-sm ${statusColors[emailStatus]}`}>{contact.email || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Phone className={`w-4 h-4 ${statusColors[phoneStatus]}`} />
                            <span className={`text-sm ${statusColors[phoneStatus]}`}>{contact.phone || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Building className={`w-4 h-4 ${statusColors[companyStatus]}`} />
                            <span className={`text-sm ${statusColors[companyStatus]}`}>{contact.company || '—'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${hasIssue ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {hasIssue ? 'Needs Review' : 'Clean'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
