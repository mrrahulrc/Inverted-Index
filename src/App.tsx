import React, { useState } from 'react';
import { SearchEngineProvider, useSearchEngine } from './context/SearchEngineContext';
import { DocumentInput } from './components/DocumentInput';
import { AnalysisPipeline } from './components/AnalysisPipeline';
import { IndexBuilder } from './components/IndexBuilder';
import { GraphView } from './components/GraphView';
import { QuerySimulator } from './components/QuerySimulator';
import { EducationalGuide } from './components/EducationalGuide';
import { Terminal, Cpu, Database, BookOpen } from 'lucide-react';

const DashboardContent: React.FC = () => {
  const {
    documents,
    invertedIndex,
    activeTab,
    setActiveTab
  } = useSearchEngine();

  const [showEduGuide, setShowEduGuide] = useState(true);

  const termCount = Object.keys(invertedIndex).length;

  return (
    <div className="min-h-screen bg-kibana-bg flex flex-col font-sans select-none antialiased">
      {/* Kibana Top Header Banner */}
      <header className="bg-kibana-card border-b border-kibana-border py-3.5 px-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 select-none shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          {/* Elastic Logo Shape */}
          <div className="w-7 h-7 bg-kibana-accent rounded flex items-center justify-center font-black text-kibana-bg text-sm tracking-tight shadow-md animate-pulse">
            e
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white tracking-wide uppercase flex items-center gap-2">
              Elasticsearch Inverted Index Visualizer
            </h1>
            <p className="text-[11px] text-kibana-text-muted">
              Interactive sandbox representing Lucene index creation, boolean queries, and scoring mechanics
            </p>
          </div>
        </div>

        {/* Global Cluster Stats */}
        <div className="flex flex-wrap gap-4 text-xs font-mono">
          <div className="bg-kibana-bg border border-kibana-border rounded px-3 py-1.5 flex flex-col justify-center shadow-inner">
            <span className="text-[9px] text-kibana-text-muted uppercase">Documents</span>
            <span className="text-white font-bold text-sm">{documents.length}</span>
          </div>
          <div className="bg-kibana-bg border border-kibana-border rounded px-3 py-1.5 flex flex-col justify-center shadow-inner">
            <span className="text-[9px] text-kibana-text-muted uppercase">Vocabulary</span>
            <span className="text-white font-bold text-sm">{termCount} Terms</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 p-5 min-h-0 overflow-y-auto">
        {/* Left Side: Document input console (Width 3) */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <DocumentInput />
          
          <button
            onClick={() => setShowEduGuide(!showEduGuide)}
            className={`w-full flex items-center justify-center gap-2 py-2 rounded-md text-xs font-bold transition border ${
              showEduGuide
                ? 'bg-kibana-accent/15 border-kibana-accent text-kibana-accent'
                : 'border-kibana-border text-kibana-text-muted hover:text-white hover:bg-kibana-hover'
            }`}
          >
            <BookOpen size={14} />
            {showEduGuide ? 'Hide Educational Guide' : 'Show Educational Guide'}
          </button>
        </div>

        {/* Center Side: Active Visualizer Workspace (Width 6 or 9 depending on guide) */}
        <div className={showEduGuide ? 'xl:col-span-6 flex flex-col gap-4' : 'xl:col-span-9 flex flex-col gap-4'}>
          {/* Main Workspace Navigation Header */}
          <div className="bg-kibana-card border border-kibana-border rounded-lg p-2 flex flex-wrap gap-2 select-none shadow-md shrink-0">
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition font-semibold ${
                activeTab === 'pipeline'
                  ? 'bg-kibana-accent text-kibana-bg shadow-sm'
                  : 'text-kibana-text-muted hover:text-white hover:bg-kibana-hover'
              }`}
            >
              <Cpu size={14} />
              Text Analysis
            </button>
            <button
              onClick={() => setActiveTab('indexStore')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition font-semibold ${
                activeTab === 'indexStore'
                  ? 'bg-kibana-accent text-kibana-bg shadow-sm'
                  : 'text-kibana-text-muted hover:text-white hover:bg-kibana-hover'
              }`}
            >
              <Database size={14} />
              Index Store & Graph
            </button>
            <button
              onClick={() => setActiveTab('queryEngine')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs transition font-semibold ${
                activeTab === 'queryEngine'
                  ? 'bg-kibana-accent text-kibana-bg shadow-sm'
                  : 'text-kibana-text-muted hover:text-white hover:bg-kibana-hover'
              }`}
            >
              <Terminal size={14} />
              Query Simulator
            </button>


          </div>

          {/* Active View Container */}
          <div className="flex-1 min-h-[500px]">
            {activeTab === 'pipeline' && <AnalysisPipeline />}
            {activeTab === 'indexStore' && (
              <div className="grid grid-cols-1 gap-5">
                <IndexBuilder />
                <GraphView />
              </div>
            )}
            {activeTab === 'queryEngine' && <QuerySimulator />}


          </div>
        </div>

        {/* Right Side: Educational Guide (Width 3) */}
        {showEduGuide && (
          <div className="xl:col-span-3">
            <EducationalGuide />
          </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <SearchEngineProvider>
      <DashboardContent />
    </SearchEngineProvider>
  );
}
