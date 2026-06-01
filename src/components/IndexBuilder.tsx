import React, { useState } from 'react';
import { useSearchEngine } from '../context/SearchEngineContext';
import { buildSkipList } from '../utils/indexer';
import { Download, Info, Database, Layers, ArrowRight, Share2 } from 'lucide-react';

export const IndexBuilder: React.FC = () => {
  const {
    documents,
    invertedIndex,
    selectedDocId,
    setSelectedDocId
  } = useSearchEngine();

  const [subTab, setSubTab] = useState<'inverted' | 'comparison' | 'skipLists'>('inverted');
  const [hoveredTerm, setHoveredTerm] = useState<string | null>(null);

  // Export index as JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(invertedIndex, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "elasticsearch_inverted_index.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Convert inverted index into standard vocabulary rows
  const termRows = Object.keys(invertedIndex).sort();

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b border-kibana-border pb-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Index Store Engine
          </h2>
          <p className="text-xs text-kibana-text-muted">
            Inspect the internal Lucene directory, memory layouts, and posting pointers
          </p>
        </div>

        {/* Sub tabs */}
        <div className="flex bg-kibana-bg p-1 rounded border border-kibana-border text-xs gap-1">
          <button
            onClick={() => setSubTab('inverted')}
            className={`px-2.5 py-1 rounded transition ${subTab === 'inverted' ? 'bg-kibana-accent text-kibana-bg font-bold' : 'text-kibana-text-muted hover:text-white'}`}
          >
            Inverted Index
          </button>
          <button
            onClick={() => setSubTab('comparison')}
            className={`px-2.5 py-1 rounded transition ${subTab === 'comparison' ? 'bg-kibana-accent text-kibana-bg font-bold' : 'text-kibana-text-muted hover:text-white'}`}
          >
            Forward vs Inverted
          </button>
          <button
            onClick={() => setSubTab('skipLists')}
            className={`px-2.5 py-1 rounded transition ${subTab === 'skipLists' ? 'bg-kibana-accent text-kibana-bg font-bold' : 'text-kibana-text-muted hover:text-white'}`}
          >
            Skip Lists
          </button>
        </div>
      </div>

      {/* Sub Tab Contents */}
      <div className="flex-1 overflow-y-auto max-h-[480px]">
        {subTab === 'inverted' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-kibana-text-muted">
                Showing {termRows.length} unique terms in dictionary.
              </span>
              <button
                onClick={handleExportJSON}
                className="flex items-center gap-1 text-kibana-accent hover:text-white transition py-1 px-2 border border-kibana-accent/25 hover:border-kibana-accent rounded bg-kibana-accent/5"
              >
                <Download size={12} />
                Export JSON
              </button>
            </div>

            {/* Inverted Index Table */}
            <div className="border border-kibana-border rounded-md overflow-hidden bg-kibana-bg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-kibana-card text-kibana-text-muted border-b border-kibana-border uppercase text-[10px] tracking-wider">
                    <th className="p-3 font-semibold">Term</th>
                    <th className="p-3 font-semibold">Doc Freq (DF)</th>
                    <th className="p-3 font-semibold text-center">Postings List [DocID (Term Freq) [Positions]]</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-kibana-border font-mono">
                  {termRows.map(term => {
                    const postings = invertedIndex[term];
                    const isHovered = hoveredTerm === term;

                    return (
                      <tr
                        key={term}
                        onMouseEnter={() => setHoveredTerm(term)}
                        onMouseLeave={() => setHoveredTerm(null)}
                        className={`transition ${isHovered ? 'bg-kibana-hover' : 'hover:bg-kibana-hover/30'}`}
                      >
                        <td className="p-3 font-bold text-white max-w-[120px] truncate">{term}</td>
                        <td className="p-3 text-kibana-accent font-semibold">{postings.length}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                            {postings.map(post => {
                              const isDocSelected = selectedDocId === post.docId;
                              
                              return (
                                <div
                                  key={post.docId}
                                  onClick={() => setSelectedDocId(post.docId)}
                                  className={`px-2 py-1 rounded text-[11px] border cursor-pointer transition flex items-center gap-1.5 ${
                                    isDocSelected
                                      ? 'bg-kibana-accent/20 border-kibana-accent text-kibana-accent'
                                      : 'bg-kibana-card border-kibana-border text-gray-300 hover:border-kibana-text-muted'
                                  }`}
                                  title={`Positions: ${post.positions.join(', ')}`}
                                >
                                  <span className="font-bold">Doc {post.docId}</span>
                                  <span className="text-[10px] px-1 bg-kibana-bg rounded text-kibana-yellow">
                                    tf:{post.tf}
                                  </span>
                                  <span className="text-[9px] text-kibana-text-muted font-sans">
                                    pos:[{post.positions.join(',')}]
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {termRows.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center p-8 text-kibana-text-muted italic">
                        No index records found. Add documents first.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {subTab === 'comparison' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-fadeIn">
            {/* Forward Index */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 border-b border-kibana-border pb-2">
                <Database size={14} className="text-kibana-blue" />
                Forward Index (Document → Terms)
              </h3>
              <p className="text-xs text-kibana-text-muted">
                Stores documents alongside the list of tokens they contain. Optimized for document retrieval, sorting, and aggregations (doc values).
              </p>
              <div className="space-y-3">
                {documents.map(doc => (
                  <div key={doc.id} className="bg-kibana-bg border border-kibana-border rounded p-3 text-xs">
                    <div className="flex justify-between items-center mb-2 font-mono">
                      <span className="font-bold text-kibana-blue">Doc {doc.id}</span>
                      <span className="text-kibana-text-muted font-sans">length: {doc.length} tokens</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono">
                      {doc.tokens.map((t, idx) => (
                        <span key={idx} className="bg-kibana-card border border-kibana-border px-1.5 py-0.5 rounded text-gray-300">
                          {t.text}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inverted Index Summary */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 border-b border-kibana-border pb-2">
                <Layers size={14} className="text-kibana-accent" />
                Inverted Index (Term → Documents)
              </h3>
              <p className="text-xs text-kibana-text-muted">
                Stores term dictionary entries mapping back to candidate document postings lists. Optimized for sub-millisecond search lookups.
              </p>
              <div className="space-y-3">
                {termRows.slice(0, 8).map(term => (
                  <div key={term} className="bg-kibana-bg border border-kibana-border rounded p-3 text-xs font-mono">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-bold text-kibana-accent">"{term}"</span>
                      <span className="text-[10px] text-kibana-text-muted font-sans">df: {invertedIndex[term].length} docs</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowRight size={12} className="text-kibana-text-muted" />
                      <div className="flex gap-2">
                        {invertedIndex[term].map(p => (
                          <span key={p.docId} className="bg-kibana-card border border-kibana-border text-gray-300 px-2 py-0.5 rounded text-[10px]">
                            Doc {p.docId}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
                {termRows.length > 8 && (
                  <div className="text-center text-xs text-kibana-text-muted italic py-1">
                    + {termRows.length - 8} more terms in dictionary
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {subTab === 'skipLists' && (
          <div className="space-y-4 animate-fadeIn">
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5 border-b border-kibana-border pb-2">
              <Share2 size={14} className="text-kibana-yellow" />
              Lucene Postings Skip Lists
            </h3>
            <p className="text-xs text-kibana-text-muted">
              Lucene builds **Skip Lists** on top of postings. For terms matching many documents, it writes skip pointers (e.g. step size 3) to skip blocks of documents during search intersections ($O(\log N)$ instead of $O(N)$).
            </p>

            <div className="space-y-4">
              {termRows.slice(0, 4).map(term => {
                const postings = invertedIndex[term];
                const skipList = buildSkipList(postings, 2); // Show skipping every 2 postings for visibility

                return (
                  <div key={term} className="bg-kibana-bg border border-kibana-border rounded-lg p-4 font-mono text-xs">
                    <div className="text-white font-bold text-sm mb-3">
                      Term: <span className="text-kibana-accent">"{term}"</span>
                    </div>

                    {/* Visual Skip List Representation */}
                    <div className="flex flex-col gap-4 relative">
                      {/* Skip Level */}
                      {skipList.skips.length > 0 && (
                        <div className="flex items-center pl-4 py-1.5 bg-kibana-yellow/5 border border-kibana-yellow/20 rounded">
                          <span className="text-[10px] text-kibana-yellow font-bold uppercase w-20">Skip Layer:</span>
                          <div className="flex items-center gap-6">
                            {skipList.skips.map((skip, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-1 border border-dashed border-kibana-yellow/50 px-2 py-0.5 rounded text-kibana-yellow">
                                <span>Skip index {skip.fromIndex}</span>
                                <ArrowRight size={10} />
                                <span className="font-bold">Doc {skip.targetDocId}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Postings Level */}
                      <div className="flex items-center pl-4 py-1.5 bg-kibana-card rounded border border-kibana-border">
                        <span className="text-[10px] text-kibana-text-muted font-bold uppercase w-20">Postings:</span>
                        <div className="flex gap-4">
                          {postings.map((p, pIdx) => (
                            <div key={p.docId} className="bg-kibana-bg border border-kibana-border px-3 py-1 rounded flex flex-col items-center gap-0.5">
                              <span className="font-bold text-white">Doc {p.docId}</span>
                              <span className="text-[9px] text-kibana-text-muted font-sans">Index {pIdx}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      <div className="mt-4 pt-3 border-t border-kibana-border flex items-center justify-between text-xs text-kibana-text-muted">
        <span className="flex items-center gap-1">
          <Info size={14} />
          Click on DocID boxes to highlight specific corpus texts.
        </span>
      </div>
    </div>
  );
};
