import React, { useState } from 'react';
import { Upload, Bot, GitCompare, Settings, Sparkles, AlertTriangle, CheckCircle } from 'lucide-react';
import ContactsTab from './components/ContactsTab';
import CleanupTab from './components/CleanupTab';
import CompareTab from './components/CompareTab';

export default function App() {
  const [activeTab, setActiveTab] = useState('contacts');
  const [contacts, setContacts] = useState([]);
  const [originalContacts, setOriginalContacts] = useState([]);
  const [cleanedContacts, setCleanedContacts] = useState([]);
  const [apiKey, setApiKey] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);

  const tabs = [
    { id: 'contacts', label: 'Contacts', icon: Upload },
    { id: 'cleanup', label: 'Cleanup Bot', icon: Bot },
    { id: 'compare', label: 'Compare', icon: GitCompare }
  ];

  const connectHubSpot = async () => {
    try {
      const res = await fetch('/api/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey })
      });
      if (res.ok) {
        setIsConnected(true);
        setShowSettings(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const generateSample = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/generate-sample', { method: 'POST' });
      const data = await res.json();
      setContacts(data.contacts);
      setOriginalContacts(data.original);
      setCleanedContacts([]);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleCleanup = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      const data = await res.json();
      setCleanedContacts(data.cleaned);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const pushToHubSpot = async () => {
    if (!isConnected) {
      setShowSettings(true);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/push-hubspot', { method: 'POST' });
      const data = await res.json();
      alert(`Successfully pushed ${data.count} contacts to HubSpot!`);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      {/* Header */}
      <header className="bg-white rounded-2xl p-5 mb-5 card-shadow border border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-800">HubSpot Contact Cleaner</h1>
              <p className="text-slate-500 text-sm">Upload, clean, and sync your contacts</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium ${isConnected ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-amber-50 text-amber-600 border border-amber-200'}`}>
              {isConnected ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>{isConnected ? 'Connected' : 'Not Connected'}</span>
            </div>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition-all border border-slate-200"
            >
              <Settings className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-slate-700 font-medium mb-3 text-sm">HubSpot API Configuration</h3>
            <div className="flex gap-3">
              <input
                type="password"
                placeholder="Enter your HubSpot API Key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
              <button
                onClick={connectHubSpot}
                className="px-5 py-2.5 rounded-lg bg-indigo-500 text-white font-medium text-sm hover:bg-indigo-600 transition-all shadow-sm"
              >
                Connect
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Tabs */}
      <div className="bg-white rounded-xl p-1.5 mb-5 inline-flex gap-1 card-shadow border border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-sm transition-all ${
              activeTab === tab.id
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-800 hover:bg-slate-100'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <main className="bg-white rounded-2xl p-5 card-shadow border border-slate-200">
        {activeTab === 'contacts' && (
          <ContactsTab
            contacts={contacts}
            setContacts={setContacts}
            setOriginalContacts={setOriginalContacts}
            generateSample={generateSample}
            loading={loading}
          />
        )}
        {activeTab === 'cleanup' && (
          <CleanupTab
            contacts={contacts}
            cleanedContacts={cleanedContacts}
            setCleanedContacts={setCleanedContacts}
            handleCleanup={handleCleanup}
            pushToHubSpot={pushToHubSpot}
            loading={loading}
            isConnected={isConnected}
          />
        )}
        {activeTab === 'compare' && (
          <CompareTab
            original={originalContacts}
            current={contacts}
            cleaned={cleanedContacts}
          />
        )}
      </main>
    </div>
  );
}
