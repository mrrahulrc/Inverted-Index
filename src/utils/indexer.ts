import type { Token } from './analyzer';

export interface Document {
  id: string;
  text: string;
  tokens: Token[];
  length: number; // Count of final tokens
}

export interface Posting {
  docId: string;
  tf: number;
  positions: number[];
  offsets: { startOffset: number; endOffset: number }[];
}

export type InvertedIndex = Record<string, Posting[]>;

export interface SkipPointer {
  fromIndex: number;
  toIndex: number;
  targetDocId: string;
}

export interface SkipListInfo {
  postings: Posting[];
  skips: SkipPointer[];
}

export interface MemoryFootprint {
  termDictionaryBytes: number; // FST compressed terms
  postingsListBytes: number;    // Doc IDs + TFs
  positionalIndexBytes: number; // Positions + Offsets
  totalBytes: number;
}

/**
 * Builds an inverted index from a set of documents
 */
export function buildInvertedIndex(documents: Document[]): InvertedIndex {
  const index: InvertedIndex = {};

  for (const doc of documents) {
    for (const token of doc.tokens) {
      const term = token.text;

      if (!index[term]) {
        index[term] = [];
      }

      let posting = index[term].find(p => p.docId === doc.id);

      if (!posting) {
        posting = {
          docId: doc.id,
          tf: 0,
          positions: [],
          offsets: []
        };
        index[term].push(posting);
      }

      posting.tf += 1;
      posting.positions.push(token.position);
      posting.offsets.push({
        startOffset: token.startOffset,
        endOffset: token.endOffset
      });
    }
  }

  // Sort postings list by doc ID (usually integer strings or standard sorting)
  for (const term in index) {
    index[term].sort((a, b) => a.docId.localeCompare(b.docId, undefined, { numeric: true }));
  }

  return index;
}

/**
 * Build Skip List information for a postings list
 * For visual demonstrations, we place a skip pointer every 'step' items.
 */
export function buildSkipList(postings: Posting[], step: number = 3): SkipListInfo {
  const skips: SkipPointer[] = [];
  if (postings.length <= step) {
    return { postings, skips };
  }

  for (let i = 0; i < postings.length; i += step) {
    const nextIndex = i + step;
    if (nextIndex < postings.length) {
      skips.push({
        fromIndex: i,
        toIndex: nextIndex,
        targetDocId: postings[nextIndex].docId
      });
    }
  }

  return { postings, skips };
}

/**
 * Estimates the memory footprint of Lucene-like index structures
 */
export function estimateMemoryFootprint(index: InvertedIndex): MemoryFootprint {
  let rawTermLengthBytes = 0;
  let termCount = 0;
  let postingsCount = 0;
  let positionsCount = 0;

  for (const term in index) {
    termCount++;
    rawTermLengthBytes += term.length; // 1 byte per ASCII char

    const postings = index[term];
    postingsCount += postings.length;

    for (const posting of postings) {
      positionsCount += posting.positions.length;
    }
  }

  // Lucene uses FST (Finite State Transducers) to compress terms.
  // Term Dictionary (FST representation is highly compressed, typically ~30% of raw terms + some overhead)
  const termDictionaryBytes = Math.round(rawTermLengthBytes * 0.35 + termCount * 12);

  // Postings lists: storing docId (4 bytes) + term frequency (4 bytes)
  const postingsListBytes = postingsCount * 8;

  // Positions index: positions (4 bytes each) + offsets (8 bytes each: start + end)
  const positionalIndexBytes = positionsCount * 12;

  const totalBytes = termDictionaryBytes + postingsListBytes + positionalIndexBytes;

  return {
    termDictionaryBytes,
    postingsListBytes,
    positionalIndexBytes,
    totalBytes
  };
}

/**
 * Generates standard term vocabulary list from the inverted index
 */
export function getTermDictionary(index: InvertedIndex): { term: string; docFreq: number; totalTermFreq: number }[] {
  return Object.keys(index).map(term => {
    const postings = index[term];
    return {
      term,
      docFreq: postings.length,
      totalTermFreq: postings.reduce((sum, p) => sum + p.tf, 0)
    };
  }).sort((a, b) => a.term.localeCompare(b.term));
}
