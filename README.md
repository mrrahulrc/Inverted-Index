# Elasticsearch Inverted Index Visualizer

An interactive, production-grade educational sandbox and visualizer designed to teach search engine engineering. The application models and illuminates the internal mechanisms of **Apache Lucene** and **Elasticsearch**, including the text analysis pipeline, inverted index creation, postings lists traversal with skip lists, force-directed dictionary relationships, and Abstract Syntax Tree (AST) boolean query evaluations with fuzzy Levenshtein distance matrices.

The interface is styled with a premium, sleek **Kibana-dark theme**, offering smooth Framer Motion micro-animations, custom scrollbars, and highly interactive layout systems.

---

## 🚀 Key Visual & Technical Features

### 1. Document Corpus Console
*   **Dynamic Corpus Editor**: Add, edit, or delete document content in real time.
*   **Unique ID Constraints**: Validates document IDs and updates the downstream vocabulary and indexes dynamically.
*   **Sample Presets**: Preloaded with standard datasets for quick testing and demonstration.

### 2. Interactive Text Analysis Pipeline
*   **Step-by-Step Flow**: Shows how unstructured text transforms into searchable tokens across three core layers:
    1.  **Character Filters**: Removes HTML tags and maps special symbols (e.g., mapping `&` to `and`).
    2.  **Tokenizer**: Identifies word boundaries to produce discrete tokens with position coordinates and character offsets.
    3.  **Token Filters**: Runs case normalization (Lowercase) and removes low-value vocabulary (Stop Words).
*   **Bidirectional Highlighting**: Hovering over any token in the pipeline highlights the corresponding text segment in the raw document by matching exact character offsets.

### 3. Real-Time Index Store & Skip Lists
*   **Inverted Index Tab**: Renders the complete term dictionary, showing document frequencies (DF), term frequencies (TF), word positions, and token offsets. Includes a button to export the compiled structure as an organized JSON file.
*   **Forward vs. Inverted Index**: A side-by-side comparison illustrating traditional database indexing (Document $\rightarrow$ Terms) vs. search engine index structures (Term $\rightarrow$ Documents).
*   **Skip Lists Visualizer**: Displays skip-pointers (e.g., skip intervals of 2) overlaying the postings vectors to demonstrate how Lucene optimizes postings intersections during Boolean evaluation, skipping non-matching documents.

### 4. D3.js Force-Directed Dictionary Graph
*   **Relational Nodes**: Connects term nodes (yellow) to document nodes (blue) using a force simulation layout.
*   **Interactive Controls**: Supports responsive drag-and-drop, scroll-to-zoom, and panning.
*   **Association Highlights**: Hovering over a document or term node isolates all of its direct connections and displays an overlay detailing positional data, with dynamic moving dashes animating the active paths.

### 5. Abstract Syntax Tree (AST) Query Simulator
*   **Logical AST Tree Renderer**: Parses search queries and renders a hierarchical tree showing operator precedence (`NOT` $\rightarrow$ `AND` $\rightarrow$ `OR`).
*   **Query Capabilities**: Supports Boolean logic, phrase queries using word adjacency, wildcards (`*`), and fuzzy searches (`~`).
*   **Fuzzy Levenshtein Distance Matrix**: Visualizes a dynamic programming grid for fuzzy terms (e.g., `fox~1`), detailing the step-by-step edit distance calculations between query terms and dictionary terms.
*   **Detailed Execution Traces**: Prints a console-style debug log showing the index lookup and set intersection/union phases.

### 6. Interactive Educational Guide
*   An integrated handbook panel explaining concepts like tokenization, character offsets, postings list compression, and boolean intersections.

---

## 🛠️ Technology Stack

*   **Framework**: [React](https://react.dev/) + [TypeScript](https://www.typescript.org/) + [Vite](https://vite.dev/)
*   **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) for fluid, hardware-accelerated utility-based designs
*   **Visualizations**: [D3.js](https://d3js.org/) for force-directed mathematical layouts
*   **Animations**: [Framer Motion](https://www.framer.com/motion/) for timeline steps and card entries
*   **Icons**: [Lucide React](https://lucide.dev/) for vector iconography

---

## 📁 Repository Structure

```
Inverted Index/
├── src/
│   ├── components/
│   │   ├── DocumentInput.tsx       # Document management and preset controls
│   │   ├── AnalysisPipeline.tsx    # Animated text normalization pipeline
│   │   ├── IndexBuilder.tsx        # Inverted index tables, comparison, & skip lists
│   │   ├── GraphView.tsx           # D3.js force-directed relational map
│   │   ├── QuerySimulator.tsx      # Boolean AST tree and Levenshtein matrix
│   │   └── EducationalGuide.tsx    # Lucene concept handbook tabs
│   ├── context/
│   │   └── SearchEngineContext.tsx # Central state engine for documents, index, and query parser
│   ├── utils/
│   │   ├── analyzer.ts             # Character filtering, tokenization, & stop word removal
│   │   ├── indexer.ts              # Inverted index compilation, skip lists, & size metrics
│   │   └── queryParser.ts          # AST compiler, query evaluation tracer, & Levenshtein matrix
│   ├── App.tsx                     # Main dashboard container assembly
│   ├── index.css                   # Custom Kibana-dark theme styling rules
│   └── main.tsx                    # React application mount point
├── package.json                    # Configuration and dependencies
└── vite.config.ts                  # Vite compilation parameters
```

---

## ⚙️ Getting Started & Local Setup

Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 1. Install Dependencies
Clone the repository and run:
```bash
npm install
```

### 2. Start the Development Server
Run the local Vite server:
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your web browser to interact with the dashboard.

### 3. Build for Production
To build optimized static assets:
```bash
npm run build
```
Vite compiles files into the `./dist` folder. You can preview the production bundle locally:
```bash
npm run preview
```
