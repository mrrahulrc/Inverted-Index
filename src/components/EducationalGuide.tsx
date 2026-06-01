import React, { useState } from 'react';
import { BookOpen, Layers, Cpu } from 'lucide-react';

export const EducationalGuide: React.FC = () => {
  const [eduTab, setEduTab] = useState<'tokenization' | 'postings'>('tokenization');

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b border-kibana-border pb-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <BookOpen size={18} className="text-kibana-accent" />
            Lucene Educational Guide
          </h2>
          <p className="text-xs text-kibana-text-muted">
            Deep dive into the core algorithms and data structures powering search indexes
          </p>
        </div>

        {/* Tab selection */}
        <div className="flex bg-kibana-bg p-1 rounded border border-kibana-border text-xs gap-1">
          <button
            onClick={() => setEduTab('tokenization')}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 ${eduTab === 'tokenization' ? 'bg-kibana-accent text-kibana-bg font-bold' : 'text-kibana-text-muted hover:text-white'}`}
          >
            <Cpu size={12} />
            Tokenization
          </button>
          <button
            onClick={() => setEduTab('postings')}
            className={`px-2.5 py-1 rounded transition flex items-center gap-1 ${eduTab === 'postings' ? 'bg-kibana-accent text-kibana-bg font-bold' : 'text-kibana-text-muted hover:text-white'}`}
          >
            <Layers size={12} />
            Postings Lists
          </button>


        </div>
      </div>

      {/* Educational Contents */}
      <div className="flex-1 overflow-y-auto max-h-[460px] text-sm text-gray-300 space-y-4 leading-relaxed pr-1">
        {eduTab === 'tokenization' && (
          <div className="space-y-3 animate-fadeIn">
            <h3 className="text-white font-bold text-base flex items-center gap-1.5">
              What is Text Analysis & Tokenization?
            </h3>
            <p>
              In Elasticsearch, full-text fields undergo an **Analysis Pipeline** before being stored. This process transforms unstructured sentences into normalized **Tokens** (discrete terms). The analysis pipeline consists of three sequential layers:
            </p>
            <ol className="list-decimal pl-5 space-y-2 text-xs">
              <li>
                <strong className="text-white">Character Filters</strong>: Modifies the stream of characters. It strips HTML tags (e.g. `<a>link</a>` &rarr; `  link  `) and maps character symbols (e.g., `&` &rarr; `and`).
              </li>
              <li>
                <strong className="text-white">Tokenizer</strong>: Breaks strings into individual words or tokens. The standard tokenizer splits by spaces and punctuation, maintaining position coordinates.
              </li>
              <li>
                <strong className="text-white">Token Filters</strong>: Filters or modifies terms in the array. This includes lowercasing (to ensure case-insensitivity), removing low-value **Stop Words** (like `the`, `is`, `a`), and **Stemming** (simplifying words to roots).
              </li>
            </ol>
            <div className="bg-kibana-bg border border-kibana-border rounded p-3 text-xs">
              <span className="font-bold text-white block mb-1">Example Pipeline:</span>
              <div className="font-mono text-kibana-text-muted space-y-1">
                <div>Input: <span className="text-white">"The Quick Dogs!"</span></div>
                <div>Tokenizer: <span className="text-kibana-blue">["The", "Quick", "Dogs"]</span></div>
                <div>Lowercase: <span className="text-kibana-blue">["the", "quick", "dogs"]</span></div>
                <div>Stopwords: <span className="text-kibana-blue">["quick", "dogs"]</span></div>
                <div>Stemmer: <span className="text-kibana-accent font-bold">["quick", "dog"]</span></div>
              </div>
            </div>
          </div>
        )}

        {eduTab === 'postings' && (
          <div className="space-y-3 animate-fadeIn">
            <h3 className="text-white font-bold text-base flex items-center gap-1.5">
              What is an Inverted Index and Postings List?
            </h3>
            <p>
              Traditional databases index rows (Doc &rarr; Content). An **Inverted Index** reverses this mapping (Term &rarr; Docs).
            </p>
            <p>
              For every unique term, Lucene stores a sorted vector of document matches called a **Postings List**. Along with the Doc ID, the postings list stores:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li><strong className="text-white">Term Frequency (TF)</strong>: How many times the term appears in that specific document (used to score relevance).</li>
              <li><strong className="text-white">Positions</strong>: The exact word offset coordinates (used to run Phrase or proximity queries).</li>
              <li><strong className="text-white">Offsets</strong>: Character start/end boundaries (used for text highlighting).</li>
            </ul>

            <h4 className="text-white font-semibold text-xs mt-3">What are Skip Lists?</h4>
            <p className="text-xs">
              When executing boolean queries like `termA AND termB`, Lucene must intersect their postings lists. If a postings list contains millions of documents, scanning them linearly is slow. Lucene writes **Skip Lists** (using skip pointers) on top of postings lists. This allows the search query evaluator to skip large blocks of non-matching IDs, jumping forward instantly.
            </p>
          </div>
        )}


      </div>
    </div>
  );
};
