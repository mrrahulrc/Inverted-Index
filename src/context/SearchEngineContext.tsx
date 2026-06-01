import React, { createContext, useContext, useState, useEffect } from 'react';
import { analyzeText } from '../utils/analyzer';
import type { Document, InvertedIndex, MemoryFootprint } from '../utils/indexer';
import { buildInvertedIndex, estimateMemoryFootprint } from '../utils/indexer';
import type { ParseResult } from '../utils/queryParser';
import { parseQueryString, executeQuery } from '../utils/queryParser';

interface SearchEngineContextType {
  documents: Document[];
  rawDocuments: { id: string; text: string }[];
  enableStemming: boolean;
  setEnableStemming: (val: boolean) => void;
  invertedIndex: InvertedIndex;
  memoryFootprint: MemoryFootprint;
  
  // Selection details
  selectedDocId: string | null;
  setSelectedDocId: (id: string | null) => void;
  
  // Document actions
  addDocument: (id: string, text: string) => void;
  editDocument: (id: string, text: string) => void;
  deleteDocument: (id: string) => void;
  resetToSampleDocuments: () => void;
  
  // Query operations
  query: string;
  setQuery: (q: string) => void;
  parseResult: ParseResult | null;
  
  // Educational settings
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const SearchEngineContext = createContext<SearchEngineContextType | undefined>(undefined);

const PRELOADED_DOCUMENTS = [
  { id: '1', text: 'The quick brown fox jumps over the lazy dog' },
  { id: '2', text: 'The fox is quick and clever' },
  { id: '3', text: 'Dogs are loyal animals' }
];

export const SearchEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rawDocuments, setRawDocuments] = useState<{ id: string; text: string }[]>(PRELOADED_DOCUMENTS);
  const [enableStemming, setEnableStemming] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [invertedIndex, setInvertedIndex] = useState<InvertedIndex>({});
  const [memoryFootprint, setMemoryFootprint] = useState<MemoryFootprint>({
    termDictionaryBytes: 0,
    postingsListBytes: 0,
    positionalIndexBytes: 0,
    totalBytes: 0
  });
  
  const [selectedDocId, setSelectedDocId] = useState<string | null>('1');
  const [query, setQuery] = useState('');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [activeTab, setActiveTab] = useState('pipeline');

  // 1. Process documents whenever raw docs or settings change
  useEffect(() => {
    const processed: Document[] = rawDocuments.map(raw => {
      const analysis = analyzeText(raw.text, enableStemming);
      return {
        id: raw.id,
        text: raw.text,
        tokens: analysis.finalTokens,
        length: analysis.finalTokens.length
      };
    });
    setDocuments(processed);
    
    const index = buildInvertedIndex(processed);
    setInvertedIndex(index);
    setMemoryFootprint(estimateMemoryFootprint(index));
  }, [rawDocuments, enableStemming]);

  // 2. Solve query whenever input string, documents, or index updates
  useEffect(() => {
    if (!query.trim()) {
      setParseResult(null);
      return;
    }

    const allIds = documents.map(d => d.id);
    const parsed = parseQueryString(query);
    const execResult = executeQuery(parsed, invertedIndex, allIds);
    
    setParseResult(execResult);
  }, [query, documents, invertedIndex]);

  // Document Management Methods
  const addDocument = (id: string, text: string) => {
    if (rawDocuments.some(d => d.id === id)) {
      alert(`Document ID ${id} already exists.`);
      return;
    }
    const newDocs = [...rawDocuments, { id, text }];
    setRawDocuments(newDocs);
  };

  const editDocument = (id: string, text: string) => {
    const updated = rawDocuments.map(d => d.id === id ? { ...d, text } : d);
    setRawDocuments(updated);
  };

  const deleteDocument = (id: string) => {
    const filtered = rawDocuments.filter(d => d.id !== id);
    setRawDocuments(filtered);

    if (selectedDocId === id) {
      setSelectedDocId(filtered.length > 0 ? filtered[0].id : null);
    }
  };

  const resetToSampleDocuments = () => {
    setRawDocuments(PRELOADED_DOCUMENTS);
    setSelectedDocId('1');
    setQuery('');
  };

  return (
    <SearchEngineContext.Provider value={{
      documents,
      rawDocuments,
      enableStemming,
      setEnableStemming,
      invertedIndex,
      memoryFootprint,
      selectedDocId,
      setSelectedDocId,
      addDocument,
      editDocument,
      deleteDocument,
      resetToSampleDocuments,
      query,
      setQuery,
      parseResult,
      activeTab,
      setActiveTab
    }}>
      {children}
    </SearchEngineContext.Provider>
  );
};

export const useSearchEngine = () => {
  const context = useContext(SearchEngineContext);
  if (!context) {
    throw new Error('useSearchEngine must be used within SearchEngineProvider');
  }
  return context;
};
