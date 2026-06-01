export interface Token {
  text: string;
  position: number;      // 1-based index in the document
  startOffset: number;   // character index start in original text
  endOffset: number;     // character index end in original text
}

export interface AnalysisStage {
  id: string;
  name: string;
  description: string;
  type: 'string' | 'token-strings' | 'tokens';
  value: string | string[] | Token[];
}

export interface AnalysisResult {
  originalText: string;
  stages: AnalysisStage[];
  finalTokens: Token[];
}

const STOP_WORDS = new Set([
  'the', 'is', 'and', 'a', 'an', 'or', 'of', 'to', 'in', 'at', 'for', 'on', 'with', 'as', 'by', 'are', 'it', 'this', 'that', 'from'
]);

/**
 * A basic English stemmer that handles common suffixes
 */
export function stemWord(word: string): string {
  let w = word.toLowerCase();
  
  if (w.length <= 2) return w;

  // Handle plurals and simple endings
  if (w.endsWith('ies') && !w.endsWith('eies')) {
    w = w.slice(0, -3) + 'i'; // e.g. flies -> fli, studies -> studi
  } else if (w.endsWith('es') && (w.endsWith('xes') || w.endsWith('shes') || w.endsWith('ches') || w.endsWith('sses'))) {
    w = w.slice(0, -2); // e.g. foxes -> fox, classes -> class
  } else if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is') && !w.endsWith('as')) {
    w = w.slice(0, -1); // e.g. dogs -> dog, animals -> animal
  }

  // Handle participles and adjectives
  if (w.endsWith('eed')) {
    if (w.length > 4) {
      w = w.slice(0, -1); // agreed -> agree
    }
  } else if (w.endsWith('ing') && w.length > 5) {
    w = w.slice(0, -3); // jumping -> jump
    // adjust double consonants (e.g. running -> runn -> run)
    if (w.endsWith('bb') || w.endsWith('dd') || w.endsWith('ff') || w.endsWith('gg') || w.endsWith('mm') || w.endsWith('nn') || w.endsWith('pp') || w.endsWith('rr') || w.endsWith('tt')) {
      w = w.slice(0, -1);
    }
  } else if (w.endsWith('ed') && w.length > 4) {
    w = w.slice(0, -2); // jumped -> jump
    if (w.endsWith('bb') || w.endsWith('dd') || w.endsWith('ff') || w.endsWith('gg') || w.endsWith('mm') || w.endsWith('nn') || w.endsWith('pp') || w.endsWith('rr') || w.endsWith('tt')) {
      w = w.slice(0, -1);
    }
  }

  // Handle other common suffixes
  if (w.endsWith('y') && w.length > 3) {
    // e.g. loyalty -> loyalt, happy -> happi
    const vowels = ['a', 'e', 'i', 'o', 'u'];
    const charBeforeY = w.charAt(w.length - 2);
    if (!vowels.includes(charBeforeY)) {
      w = w.slice(0, -1) + 'i';
    }
  } else if (w.endsWith('fully')) {
    w = w.slice(0, -5); // beautifully -> beauti
  } else if (w.endsWith('ly')) {
    w = w.slice(0, -2); // quickly -> quick
  } else if (w.endsWith('ness')) {
    w = w.slice(0, -4); // darkness -> dark
  } else if (w.endsWith('ment') && w.length > 6) {
    w = w.slice(0, -4); // movement -> move
  }

  return w;
}

/**
 * Character filter: strips HTML tags and maps special symbols
 */
function applyCharacterFilters(text: string): { text: string; details: string } {
  // 1. Strip HTML tags: e.g. <p>Hello</p> -> " Hello " (retains length spacing)
  let cleanText = text.replace(/<[^>]*>/g, (match) => ' '.repeat(match.length));
  
  // 2. Character mapping: map "&" to " and "
  cleanText = cleanText.replace(/&/g, ' and ');

  return {
    text: cleanText,
    details: 'HTML tags removed; "&" replaced with "and"'
  };
}

/**
 * Tokenizer: splits into word tokens while maintaining character offsets
 */
function applyTokenizer(text: string): Token[] {
  const tokens: Token[] = [];
  // Regex to match words, including words with apostrophes or hyphens
  const wordRegex = /[a-zA-Z0-9]+(?:'[a-zA-Z]+)?/g;
  let match;
  let position = 1;

  while ((match = wordRegex.exec(text)) !== null) {
    tokens.push({
      text: match[0],
      position: position++,
      startOffset: match.index,
      endOffset: match.index + match[0].length
    });
  }

  return tokens;
}

/**
 * Analyzes raw document text through the Lucene/Elasticsearch pipeline.
 * Runs character filters, tokenization, lowercasing, stop word filtering, and optional stemming.
 */
export function analyzeText(text: string, enableStemming: boolean = true): AnalysisResult {
  const stages: AnalysisStage[] = [];

  // Stage 0: Original
  stages.push({
    id: 'original',
    name: 'Original Text',
    description: 'The raw document content as entered by the user.',
    type: 'string',
    value: text
  });

  // Stage 1: Char Filter
  const charFilterResult = applyCharacterFilters(text);
  stages.push({
    id: 'char_filters',
    name: 'Character Filters',
    description: 'Strips HTML tags and maps special characters (e.g. "&" -> "and").',
    type: 'string',
    value: charFilterResult.text
  });

  // Stage 2: Tokenizer
  const tokens = applyTokenizer(charFilterResult.text);
  stages.push({
    id: 'tokenizer',
    name: 'Tokenizer',
    description: 'Splits characters into discrete terms on word boundaries, recording position and character offsets.',
    type: 'tokens',
    value: JSON.parse(JSON.stringify(tokens)) // deep copy
  });

  // Stage 3: Lowercasing
  const lowercased = tokens.map(t => ({
    ...t,
    text: t.text.toLowerCase()
  }));
  stages.push({
    id: 'lowercase',
    name: 'Lowercase Filter',
    description: 'Normalizes case to make matches case-insensitive.',
    type: 'tokens',
    value: JSON.parse(JSON.stringify(lowercased))
  });

  // Stage 4: Stop Words Removal
  const stopWordsRemoved = lowercased.filter(t => !STOP_WORDS.has(t.text));
  stages.push({
    id: 'stop_words',
    name: 'Stop Filter',
    description: 'Removes extremely common, low-information words like "the", "is", and "and".',
    type: 'tokens',
    value: JSON.parse(JSON.stringify(stopWordsRemoved))
  });

  // Stage 5: Stemming
  let finalTokens = stopWordsRemoved;
  if (enableStemming) {
    finalTokens = stopWordsRemoved.map(t => ({
      ...t,
      text: stemWord(t.text)
    }));
    stages.push({
      id: 'stemmer',
      name: 'Stemmer Filter (Porter-like)',
      description: 'Stems words to their base grammatical root (e.g., "dogs" -> "dog", "jumping" -> "jump").',
      type: 'tokens',
      value: JSON.parse(JSON.stringify(finalTokens))
    });
  }

  return {
    originalText: text,
    stages,
    finalTokens
  };
}
