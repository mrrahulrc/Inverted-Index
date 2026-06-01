import type { InvertedIndex } from './indexer';

export type QueryNode =
  | { type: 'TERM'; term: string }
  | { type: 'AND'; left: QueryNode; right: QueryNode }
  | { type: 'OR'; left: QueryNode; right: QueryNode }
  | { type: 'NOT'; left: QueryNode; right: QueryNode }
  | { type: 'PHRASE'; terms: string[] }
  | { type: 'WILDCARD'; pattern: string }
  | { type: 'FUZZY'; term: string; maxDistance: number; editMatrix?: number[][] };

export interface ExecutionStep {
  id: string;
  title: string;
  description: string;
  postings: string[]; // Doc IDs
  details?: string;
}

export interface ParseResult {
  ast: QueryNode;
  termsToScore: string[]; // Standard terms to pass to BM25
  steps: ExecutionStep[];
  matchedDocIds: string[];
}

// Helper to compute Levenshtein distance between two strings
export function getLevenshteinDistance(s1: string, s2: string): { distance: number; matrix: number[][] } {
  const m = s1.length;
  const n = s2.length;
  const d: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) d[i][0] = i;
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1,      // deletion
        d[i][j - 1] + 1,      // insertion
        d[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return { distance: d[m][n], matrix: d };
}

/**
 * Parses query strings like "quick AND fox", "fox NOT dog", "qu*ck", "fox~1", '"quick brown"'
 */
export function parseQueryString(queryStr: string): QueryNode {
  const clean = queryStr.trim();
  if (!clean) {
    return { type: 'TERM', term: '' };
  }

  // 1. Check for Phrases: starts and ends with double quotes
  if (clean.startsWith('"') && clean.endsWith('"') && clean.length > 2) {
    const phraseContent = clean.slice(1, -1);
    const terms = phraseContent.split(/\s+/).filter(Boolean).map(t => t.toLowerCase());
    return { type: 'PHRASE', terms };
  }

  // 2. Check for Fuzzy: e.g., "fox~1"
  if (clean.includes('~')) {
    const parts = clean.split('~');
    const term = parts[0].toLowerCase();
    const dist = parseInt(parts[1], 10) || 1;
    return { type: 'FUZZY', term, maxDistance: dist };
  }

  // 3. Check for Wildcard: contains "*" or "?"
  if (clean.includes('*') || clean.includes('?')) {
    return { type: 'WILDCARD', pattern: clean.toLowerCase() };
  }

  // 4. Tokenize to check for boolean operators
  // We will split on spaces while preserving phrases, but a simpler split suffices if phrases are handled above.
  const tokens: string[] = [];
  const regex = /"[^"]+"|[^\s]+/g;
  let match;
  while ((match = regex.exec(clean)) !== null) {
    tokens.push(match[0]);
  }

  if (tokens.length === 0) {
    return { type: 'TERM', term: '' };
  }

  // A rudimentary parser that resolves AND, OR, NOT in order of precedence:
  // Precedence: NOT -> AND -> OR
  
  // Parse OR first (lowest precedence, so we split by OR)
  const orIndices: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'OR') orIndices.push(i);
  }
  
  if (orIndices.length > 0) {
    const splitIndex = orIndices[0];
    const leftTokens = tokens.slice(0, splitIndex);
    const rightTokens = tokens.slice(splitIndex + 1);
    return {
      type: 'OR',
      left: parseQueryString(leftTokens.join(' ')),
      right: parseQueryString(rightTokens.join(' '))
    };
  }

  // Parse AND second (split by AND)
  const andIndices: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'AND') andIndices.push(i);
  }

  if (andIndices.length > 0) {
    const splitIndex = andIndices[0];
    const leftTokens = tokens.slice(0, splitIndex);
    const rightTokens = tokens.slice(splitIndex + 1);
    return {
      type: 'AND',
      left: parseQueryString(leftTokens.join(' ')),
      right: parseQueryString(rightTokens.join(' '))
    };
  }

  // Parse NOT third (split by NOT)
  const notIndices: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'NOT') notIndices.push(i);
  }

  if (notIndices.length > 0) {
    const splitIndex = notIndices[0];
    const leftTokens = tokens.slice(0, splitIndex);
    const rightTokens = tokens.slice(splitIndex + 1);
    return {
      type: 'NOT',
      left: parseQueryString(leftTokens.join(' ')),
      right: parseQueryString(rightTokens.join(' '))
    };
  }

  // Single word term
  return { type: 'TERM', term: clean.toLowerCase() };
}

/**
 * Executes a QueryNode against the InvertedIndex, returning the matches and steps.
 */
export function executeQuery(
  node: QueryNode,
  index: InvertedIndex,
  allDocIds: string[]
): ParseResult {
  const steps: ExecutionStep[] = [];
  const termsToScore: string[] = [];

  function evaluate(n: QueryNode): string[] {
    switch (n.type) {
      case 'TERM': {
        const term = n.term;
        if (!term) return [];
        
        termsToScore.push(term);
        const postings = index[term] || [];
        const matched = postings.map(p => p.docId);
        
        steps.push({
          id: `term_${term}`,
          title: `Lookup Term: "${term}"`,
          description: `Locate the postings list for term "${term}".`,
          postings: matched,
          details: postings.length > 0
            ? `Found postings: ${JSON.stringify(matched)} (Total matches: ${postings.length})`
            : `Term not found in dictionary.`
        });
        return matched;
      }

      case 'AND': {
        const leftIds = evaluate(n.left);
        const rightIds = evaluate(n.right);
        const intersected = leftIds.filter(id => rightIds.includes(id));
        
        steps.push({
          id: `and_${leftIds.join('_')}_${rightIds.join('_')}`,
          title: 'Boolean INTERSECT (AND)',
          description: 'Intersects the postings lists from the left and right operations.',
          postings: intersected,
          details: `Intersect ${JSON.stringify(leftIds)} AND ${JSON.stringify(rightIds)} -> Result: ${JSON.stringify(intersected)}`
        });
        return intersected;
      }

      case 'OR': {
        const leftIds = evaluate(n.left);
        const rightIds = evaluate(n.right);
        // Union and sort
        const union = Array.from(new Set([...leftIds, ...rightIds]))
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        steps.push({
          id: `or_${leftIds.join('_')}_${rightIds.join('_')}`,
          title: 'Boolean UNION (OR)',
          description: 'Combines the postings lists from the left and right operations.',
          postings: union,
          details: `Union ${JSON.stringify(leftIds)} OR ${JSON.stringify(rightIds)} -> Result: ${JSON.stringify(union)}`
        });
        return union;
      }

      case 'NOT': {
        const leftIds = evaluate(n.left);
        const rightIds = evaluate(n.right);
        const diff = leftIds.filter(id => !rightIds.includes(id));

        steps.push({
          id: `not_${leftIds.join('_')}_${rightIds.join('_')}`,
          title: 'Boolean DIFFERENCE (NOT)',
          description: 'Filters out documents present in the right-hand postings list.',
          postings: diff,
          details: `Difference ${JSON.stringify(leftIds)} NOT ${JSON.stringify(rightIds)} -> Result: ${JSON.stringify(diff)}`
        });
        return diff;
      }

      case 'PHRASE': {
        const terms = n.terms;
        if (terms.length === 0) return [];
        
        terms.forEach(t => termsToScore.push(t));

        // Find docs that contain all phrase terms
        const docsWithAllTerms = allDocIds.filter(docId => {
          return terms.every(term => {
            const postings = index[term] || [];
            return postings.some(p => p.docId === docId);
          });
        });

        const phraseMatches: string[] = [];

        // Verify adjacency: for each doc containing all terms
        for (const docId of docsWithAllTerms) {
          const firstTermPostings = index[terms[0]].find(p => p.docId === docId)!;
          
          // Check if there is a position sequence
          const isMatch = firstTermPostings.positions.some(pos => {
            // Check if terms[i] exists at position pos + i
            return terms.slice(1).every((term, idx) => {
              const termPosting = index[term].find(p => p.docId === docId);
              return termPosting?.positions.includes(pos + idx + 1);
            });
          });

          if (isMatch) {
            phraseMatches.push(docId);
          }
        }

        steps.push({
          id: `phrase_${terms.join('_')}`,
          title: `Phrase Lookup: "${terms.join(' ')}"`,
          description: 'Locates postings with positional overlaps. Tokens must be adjacent and in exact order.',
          postings: phraseMatches,
          details: `Adjacency check across candidate documents: ${JSON.stringify(docsWithAllTerms)} -> Found matches: ${JSON.stringify(phraseMatches)}`
        });
        return phraseMatches;
      }

      case 'WILDCARD': {
        const pattern = n.pattern;
        // Escape regex special chars except * and ?
        const regexStr = '^' + pattern
          .replace(/[-\/\\^$*+?.()|[\]{}]/g, (m) => (m === '*' ? '.*' : m === '?' ? '.' : '\\' + m)) + '$';
        const regex = new RegExp(regexStr);

        const matchedTerms = Object.keys(index).filter(term => regex.test(term));
        matchedTerms.forEach(t => termsToScore.push(t));

        // Merge postings of matched terms
        const docSet = new Set<string>();
        matchedTerms.forEach(term => {
          index[term].forEach(p => docSet.add(p.docId));
        });
        const matchedDocs = Array.from(docSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        steps.push({
          id: `wildcard_${pattern}`,
          title: `Wildcard Match: "${pattern}"`,
          description: `Searches the term dictionary for terms matching the pattern, then unions postings.`,
          postings: matchedDocs,
          details: matchedTerms.length > 0
            ? `Matched terms: ${JSON.stringify(matchedTerms)} -> Postings Union: ${JSON.stringify(matchedDocs)}`
            : `No matching terms found in the dictionary.`
        });
        return matchedDocs;
      }

      case 'FUZZY': {
        const term = n.term;
        const maxDist = n.maxDistance;

        const matchedTerms: string[] = [];
        let editDetails = '';

        for (const dictTerm in index) {
          const { distance, matrix } = getLevenshteinDistance(term, dictTerm);
          if (distance <= maxDist) {
            matchedTerms.push(dictTerm);
            editDetails += `"${dictTerm}" (distance: ${distance})\n`;
            // Attach the matrix to the node if it's the target term (for single-word fuzzy viz)
            if (dictTerm === term || matchedTerms.length === 1) {
              n.editMatrix = matrix;
            }
          }
        }
        matchedTerms.forEach(t => termsToScore.push(t));

        const docSet = new Set<string>();
        matchedTerms.forEach(t => {
          index[t].forEach(p => docSet.add(p.docId));
        });
        const matchedDocs = Array.from(docSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        steps.push({
          id: `fuzzy_${term}_${maxDist}`,
          title: `Fuzzy Match: "${term}~${maxDist}"`,
          description: `Finds terms within Levenshtein edit distance of ${maxDist} from the term dictionary.`,
          postings: matchedDocs,
          details: matchedTerms.length > 0
            ? `Matched dictionary terms:\n${editDetails} -> Union: ${JSON.stringify(matchedDocs)}`
            : `No terms within edit distance ${maxDist} found in dictionary.`
        });
        return matchedDocs;
      }
    }
  }

  const finalDocIds = evaluate(node);

  return {
    ast: node,
    termsToScore: Array.from(new Set(termsToScore)),
    steps,
    matchedDocIds: finalDocIds
  };
}
