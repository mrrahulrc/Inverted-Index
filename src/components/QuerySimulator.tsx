import React, { useState } from 'react';
import { useSearchEngine } from '../context/SearchEngineContext';
import type { QueryNode } from '../utils/queryParser';
import { Search, Play, CornerDownRight } from 'lucide-react';

export const QuerySimulator: React.FC = () => {
  const {
    query,
    setQuery,
    parseResult
  } = useSearchEngine();

  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(0);

  const sampleQueries = [
    'fox',
    'quick AND fox',
    'quick OR dog',
    'fox NOT dog',
    'qu*ck',
    'fox~1',
    '"quick brown fox"'
  ];

  // Helper to render AST tree visually
  const renderASTNode = (node: QueryNode, depth: number = 0): React.ReactNode => {
    const indent = depth * 14;
    
    switch (node.type) {
      case 'TERM':
        return (
          <div style={{ paddingLeft: `${indent}px` }} className="flex items-center gap-1.5 text-xs font-mono py-0.5">
            <CornerDownRight size={10} className="text-kibana-text-muted" />
            <span className="text-kibana-text-muted">TERM:</span>
            <span className="text-kibana-accent font-bold">"{node.term || 'empty'}"</span>
          </div>
        );
      case 'AND':
      case 'OR':
      case 'NOT':
        return (
          <div style={{ paddingLeft: `${indent}px` }} className="space-y-0.5 py-0.5">
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <CornerDownRight size={10} className="text-kibana-text-muted" />
              <span className="text-kibana-blue font-bold uppercase">{node.type}</span>
            </div>
            {renderASTNode(node.left, depth + 1)}
            {renderASTNode(node.right, depth + 1)}
          </div>
        );
      case 'PHRASE':
        return (
          <div style={{ paddingLeft: `${indent}px` }} className="flex items-center gap-1.5 text-xs font-mono py-0.5">
            <CornerDownRight size={10} className="text-kibana-text-muted" />
            <span className="text-kibana-text-muted">PHRASE:</span>
            <span className="text-kibana-yellow font-bold">"{node.terms.join(' ')}"</span>
          </div>
        );
      case 'WILDCARD':
        return (
          <div style={{ paddingLeft: `${indent}px` }} className="flex items-center gap-1.5 text-xs font-mono py-0.5">
            <CornerDownRight size={10} className="text-kibana-text-muted" />
            <span className="text-kibana-text-muted">WILDCARD:</span>
            <span className="text-kibana-yellow font-bold">"{node.pattern}"</span>
          </div>
        );
      case 'FUZZY':
        return (
          <div style={{ paddingLeft: `${indent}px` }} className="flex items-center gap-1.5 text-xs font-mono py-0.5">
            <CornerDownRight size={10} className="text-kibana-text-muted" />
            <span className="text-kibana-text-muted">FUZZY:</span>
            <span className="text-kibana-yellow font-bold">"{node.term}"</span>
            <span className="text-[10px] bg-kibana-border px-1 rounded text-kibana-text-muted">
              maxEdit:{node.maxDistance}
            </span>
          </div>
        );
    }
  };

  // Helper to render Levenshtein Edit Distance Matrix for fuzzy search queries
  const renderLevenshteinMatrix = (node: QueryNode) => {
    if (node.type !== 'FUZZY' || !node.editMatrix) return null;

    const source = node.term;
    const matrix = node.editMatrix;
    
    // We'll show the matrix for node.term (which we split)
    // To make it educational, we'll map the first candidate match or show a standard mock
    const target = parseResult?.termsToScore[0] || 'fox'; // fallback to first matched term or fox

    const sChars = ['', ...source.split('')];
    const tChars = ['', ...target.split('')];

    return (
      <div className="bg-kibana-card border border-kibana-border rounded p-3 text-xs space-y-2 max-w-full overflow-x-auto">
        <div className="font-bold text-white flex items-center gap-1">
          <span>Levenshtein Distance Matrix:</span>
          <span className="text-kibana-yellow font-mono">"{source}"</span>
          <span>→</span>
          <span className="text-kibana-accent font-mono">"{target}"</span>
        </div>
        <p className="text-[11px] text-kibana-text-muted">
          Dynamic programming grid computing minimal edits (insert, delete, replace) to match vocabulary.
        </p>
        <div className="inline-grid gap-1 font-mono" style={{ gridTemplateColumns: `repeat(${tChars.length + 1}, minmax(30px, 1fr))` }}>
          {/* Header Row */}
          <div className="text-center font-bold text-kibana-text-muted"></div>
          {tChars.map((c, i) => (
            <div key={`col-${i}`} className="text-center font-bold text-kibana-accent bg-kibana-accent/10 rounded">
              {c || 'Ø'}
            </div>
          ))}

          {/* Matrix Rows */}
          {sChars.map((sChar, sIdx) => (
            <React.Fragment key={`row-${sIdx}`}>
              <div className="text-center font-bold text-kibana-yellow bg-kibana-yellow/10 rounded self-center py-1">
                {sChar || 'Ø'}
              </div>
              {tChars.map((_, tIdx) => {
                // Safely grab matrix cell
                const val = matrix[sIdx]?.[tIdx] !== undefined ? matrix[sIdx][tIdx] : 0;
                const isLastCell = sIdx === sChars.length - 1 && tIdx === tChars.length - 1;

                return (
                  <div
                    key={`cell-${sIdx}-${tIdx}`}
                    className={`text-center py-1.5 border rounded ${
                      isLastCell
                        ? 'bg-kibana-accent border-white text-kibana-bg font-bold'
                        : 'bg-kibana-bg border-kibana-border text-gray-300'
                    }`}
                  >
                    {val}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <div className="text-[10px] text-kibana-text-muted mt-1">
          Bottom-right value represents edit distance. Final match requires distance &le; {node.maxDistance}.
        </div>
      </div>
    );
  };

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 border-b border-kibana-border pb-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Boolean & Text Query Simulator
          </h2>
          <p className="text-xs text-kibana-text-muted">
            Parse query strings into Abstract Syntax Trees (AST) and trace index execution
          </p>
        </div>
      </div>

      {/* Query input field */}
      <div className="space-y-4">
        <div className="relative">
          <input
            type="text"
            placeholder='Enter search query (e.g. quick AND fox, "quick brown", fox~1)'
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveStepIdx(0);
            }}
            className="w-full bg-kibana-bg border border-kibana-border rounded-md pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-kibana-accent font-mono shadow-inner"
          />
          <Search size={16} className="absolute left-3.5 top-3 text-kibana-text-muted" />
        </div>

        {/* Suggestion capsules */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-xs text-kibana-text-muted flex items-center gap-0.5">
            Presets:
          </span>
          {sampleQueries.map((q, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(q);
                setActiveStepIdx(0);
              }}
              className="text-[10.5px] font-mono bg-kibana-bg border border-kibana-border hover:border-kibana-accent hover:text-white px-2 py-0.5 rounded text-kibana-text-muted transition"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Execution Visualizer Panels */}
      {parseResult ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 mt-5 flex-1 min-h-[300px]">
          {/* AST Tree Panel (Col 4) */}
          <div className="xl:col-span-4 bg-kibana-bg border border-kibana-border rounded-lg p-3.5 flex flex-col">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3 border-b border-kibana-border pb-1.5">
              Abstract Syntax Tree (AST)
            </h3>
            <div className="flex-1 bg-kibana-card rounded p-3 border border-kibana-border overflow-y-auto max-h-[220px]">
              {renderASTNode(parseResult.ast)}
            </div>
            {/* Render DP matrix for fuzzy node */}
            <div className="mt-3.5">
              {renderLevenshteinMatrix(parseResult.ast)}
            </div>
          </div>

          {/* Trace Steps (Col 8) */}
          <div className="xl:col-span-8 bg-kibana-bg border border-kibana-border rounded-lg p-3.5 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3 border-b border-kibana-border pb-1.5">
                Index Lookup Execution Trace
              </h3>

              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {parseResult.steps.map((step, idx) => {
                  const isActive = activeStepIdx === idx;

                  return (
                    <div
                      key={step.id}
                      onClick={() => setActiveStepIdx(idx)}
                      className={`p-3 rounded-md border cursor-pointer transition flex flex-col gap-1.5 ${
                        isActive
                          ? 'border-kibana-accent bg-kibana-accent/5'
                          : 'border-kibana-border bg-kibana-card/50 hover:bg-kibana-card'
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-white flex items-center gap-1.5">
                          <span className={`w-4 h-4 rounded-full flex items-center justify-center leading-none font-bold text-[9px] ${
                            isActive ? 'bg-kibana-accent text-kibana-bg' : 'bg-kibana-border text-kibana-text-muted'
                          }`}>{idx + 1}</span>
                          {step.title}
                        </span>
                        <span className="text-[10px] font-mono text-kibana-text-muted font-semibold">
                          matches: {step.postings.length}
                        </span>
                      </div>
                      
                      <p className="text-[11px] text-kibana-text-muted">
                        {step.description}
                      </p>

                      {isActive && (
                        <div className="mt-1 bg-kibana-bg rounded p-2.5 border border-kibana-border text-xs space-y-1.5 animate-fadeIn">
                          <div className="font-mono text-gray-300 font-semibold">
                            {step.details}
                          </div>
                          
                          {/* Highlight matching documents visually */}
                          <div className="flex items-center gap-1.5 mt-2">
                            <span className="text-[10px] text-kibana-text-muted uppercase font-bold">Doc Matches:</span>
                            {step.postings.length > 0 ? (
                              <div className="flex gap-1">
                                {step.postings.map(docId => (
                                  <span key={docId} className="bg-kibana-accent/10 border border-kibana-accent text-kibana-accent px-1.5 py-0.5 rounded text-[10px] font-bold font-mono">
                                    Doc {docId}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[10px] text-rose-400 italic">None</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Results summary bar */}
            <div className="bg-kibana-card border border-kibana-border rounded p-3.5 flex justify-between items-center text-xs mt-3">
              <span className="text-kibana-text-muted font-sans flex items-center gap-1">
                <Play size={12} className="text-kibana-accent animate-pulse" />
                Query evaluation complete.
              </span>
              <span className="text-white font-bold font-mono">
                Found matches: {parseResult.matchedDocIds.length} docs
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-kibana-text-muted text-sm border border-dashed border-kibana-border rounded-md mt-5">
          Enter a search query above to compile and execute it.
        </div>
      )}
    </div>
  );
};
