import React, { useState } from 'react';
import { useSearchEngine } from '../context/SearchEngineContext';
import { analyzeText } from '../utils/analyzer';
import type { Token } from '../utils/analyzer';
import { motion } from 'framer-motion';
import { ArrowRight, HelpCircle } from 'lucide-react';

export const AnalysisPipeline: React.FC = () => {
  const {
    rawDocuments,
    selectedDocId,
    enableStemming
  } = useSearchEngine();

  const [hoveredToken, setHoveredToken] = useState<Token | null>(null);

  const selectedDoc = rawDocuments.find(d => d.id === selectedDocId);
  
  if (!selectedDoc) {
    return (
      <div className="bg-kibana-card border border-kibana-border rounded-lg p-6 text-center text-kibana-text-muted h-full flex items-center justify-center">
        Select a document on the left to see the analysis pipeline.
      </div>
    );
  }

  const analysisResult = analyzeText(selectedDoc.text, enableStemming);

  // Helper to render highlit text based on hovered token offset
  const renderHighlightedText = (text: string) => {
    if (!hoveredToken) return <span>"{text}"</span>;

    const { startOffset, endOffset } = hoveredToken;
    
    // Bounds check
    if (startOffset < 0 || endOffset > text.length || startOffset >= endOffset) {
      return <span>"{text}"</span>;
    }

    const before = text.substring(0, startOffset);
    const match = text.substring(startOffset, endOffset);
    const after = text.substring(endOffset);

    return (
      <span className="font-mono">
        "{before}
        <span className="bg-kibana-accent/30 text-kibana-accent border border-kibana-accent/60 px-0.5 rounded font-bold animate-pulse">
          {match}
        </span>
        {after}"
      </span>
    );
  };

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 border-b border-kibana-border pb-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            Text Analysis Pipeline
          </h2>
          <p className="text-xs text-kibana-text-muted">
            Step-by-step transformation from raw document characters to searchable tokens
          </p>
        </div>
      </div>

      {/* Pipeline Container */}
      <div className="flex-1 overflow-y-auto space-y-6 pr-1 max-h-[500px]">
        {analysisResult.stages.map((stage, idx) => {
          const isLast = idx === analysisResult.stages.length - 1;

          return (
            <div key={stage.id} className="relative flex flex-col">
              {/* Connector Arrow */}
              {idx > 0 && (
                <div className="absolute -top-5 left-[28px] -translate-x-1/2 text-kibana-accent flex flex-col items-center">
                  <ArrowRight size={14} className="rotate-90 text-kibana-accent/60 animate-bounce" />
                </div>
              )}

              <div className="bg-kibana-bg/50 border border-kibana-border rounded-lg p-4 relative hover:border-kibana-accent/40 transition duration-300">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2.5">
                    {/* Stage number bubble */}
                    <div className="w-6 h-6 rounded-full bg-kibana-border text-white border border-kibana-accent text-xs font-bold flex items-center justify-center leading-none shadow-md">{idx + 1}</div>
                    <h3 className="text-sm font-semibold text-white">{stage.name}</h3>
                  </div>
                  <div className="text-xs text-kibana-text-muted flex items-center gap-1">
                    <span className="capitalize px-1.5 py-0.5 rounded bg-kibana-border text-[10px]">
                      {stage.id === 'original' || stage.id === 'char_filters' ? 'CharFilter' : stage.id === 'tokenizer' ? 'Tokenizer' : 'TokenFilter'}
                    </span>
                  </div>
                </div>
                
                <p className="text-xs text-kibana-text-muted mb-3 italic">
                  {stage.description}
                </p>

                {/* Stage Values */}
                <div className="bg-kibana-bg rounded-md p-3 border border-kibana-border">
                  {stage.type === 'string' ? (
                    <div className="text-sm text-gray-300 font-mono break-all whitespace-pre-wrap select-all">
                      {stage.id === 'original' 
                        ? renderHighlightedText(stage.value as string) 
                        : `"${stage.value as string}"`}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(stage.value as Token[]).map((tok, tIdx) => {
                        const isHovered = hoveredToken && hoveredToken.position === tok.position;
                        
                        return (
                          <motion.div
                            key={`${tok.text}-${tIdx}`}
                            onMouseEnter={() => setHoveredToken(tok)}
                            onMouseLeave={() => setHoveredToken(null)}
                            whileHover={{ scale: 1.05 }}
                            className={`px-2.5 py-1 rounded text-xs border font-mono flex items-center gap-1.5 transition ${
                              isHovered
                                ? 'bg-kibana-accent/20 border-kibana-accent text-kibana-accent'
                                : isLast
                                  ? 'bg-kibana-blue/10 border-kibana-blue/40 text-kibana-blue hover:border-kibana-blue'
                                  : 'bg-kibana-card border-kibana-border text-gray-300 hover:border-kibana-text-muted'
                            }`}
                          >
                            <span className="font-semibold">{tok.text}</span>
                            <span className="text-[9px] text-kibana-text-muted bg-kibana-border px-1 rounded">
                              p:{tok.position}
                            </span>
                            <span className="text-[8px] text-kibana-text-muted hidden sm:inline">
                              [{tok.startOffset}-{tok.endOffset}]
                            </span>
                          </motion.div>
                        );
                      })}
                      {(stage.value as Token[]).length === 0 && (
                        <span className="text-xs text-rose-400 italic">No tokens matched. All terms removed as stop words.</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-kibana-border flex items-center justify-between text-xs text-kibana-text-muted">
        <span className="flex items-center gap-1.5">
          <HelpCircle size={14} />
          Hover over token filters to highlight term offsets in Original Text.
        </span>
      </div>
    </div>
  );
};
