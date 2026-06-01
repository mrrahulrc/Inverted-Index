import React, { useState } from 'react';
import { useSearchEngine } from '../context/SearchEngineContext';
import { Plus, Trash2, Edit2, Check, X, RotateCcw } from 'lucide-react';

export const DocumentInput: React.FC = () => {
  const {
    rawDocuments,
    selectedDocId,
    setSelectedDocId,
    addDocument,
    editDocument,
    deleteDocument,
    resetToSampleDocuments
  } = useSearchEngine();

  const [isAdding, setIsAdding] = useState(false);
  const [newId, setNewId] = useState('');
  const [newText, setNewText] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId.trim() || !newText.trim()) return;
    addDocument(newId.trim(), newText.trim());
    setIsAdding(false);
    setNewId('');
    setNewText('');
  };

  const startEdit = (id: string, text: string) => {
    setEditingId(id);
    setEditText(text);
  };

  const handleSaveEdit = (id: string) => {
    if (!editText.trim()) return;
    editDocument(id, editText.trim());
    setEditingId(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  return (
    <div className="bg-kibana-card border border-kibana-border rounded-lg p-5 shadow-lg flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 border-b border-kibana-border pb-3">
        <h2 className="text-lg font-semibold text-white tracking-wide flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-kibana-accent rounded-full animate-pulse"></span>
          Document Corpus
        </h2>
        <button
          onClick={resetToSampleDocuments}
          className="text-kibana-text-muted hover:text-white transition flex items-center gap-1.5 text-xs py-1 px-2.5 border border-kibana-border rounded hover:bg-kibana-hover"
          title="Reset corpus to original samples"
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto space-y-3 max-h-[350px] pr-1">
        {rawDocuments.map(doc => {
          const isSelected = selectedDocId === doc.id;
          const isEditing = editingId === doc.id;

          return (
            <div
              key={doc.id}
              onClick={() => !isEditing && setSelectedDocId(doc.id)}
              className={`p-3.5 rounded-md border transition cursor-pointer relative group flex flex-col gap-2 ${
                isSelected
                  ? 'border-kibana-accent bg-kibana-accent/5 shadow-[0_0_8px_rgba(0,180,160,0.15)]'
                  : 'border-kibana-border bg-kibana-bg hover:border-kibana-text-muted/40'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isSelected ? 'bg-kibana-accent text-kibana-bg' : 'bg-kibana-border text-kibana-text-muted'
                }`}>
                  Doc {doc.id}
                </span>
                
                <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition duration-200">
                  {isEditing ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveEdit(doc.id);
                        }}
                        className="text-emerald-400 hover:text-emerald-300 p-1 hover:bg-kibana-hover rounded"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCancelEdit();
                        }}
                        className="text-rose-400 hover:text-rose-300 p-1 hover:bg-kibana-hover rounded"
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(doc.id, doc.text);
                        }}
                        className="text-kibana-blue hover:text-blue-300 p-1 hover:bg-kibana-hover rounded"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDocument(doc.id);
                        }}
                        className="text-rose-400 hover:text-rose-300 p-1 hover:bg-kibana-hover rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isEditing ? (
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-kibana-bg border border-kibana-border text-white text-sm rounded p-2 focus:border-kibana-accent focus:outline-none resize-y min-h-[60px]"
                />
              ) : (
                <p className="text-sm text-gray-200 line-clamp-3 select-all">
                  "{doc.text}"
                </p>
              )}
            </div>
          );
        })}

        {rawDocuments.length === 0 && (
          <div className="text-center py-6 text-kibana-text-muted text-sm border border-dashed border-kibana-border rounded-md">
            No documents in corpus. Add one below.
          </div>
        )}
      </div>

      {/* Add Document Section */}
      <div className="mt-4 pt-3 border-t border-kibana-border">
        {isAdding ? (
          <form onSubmit={handleAdd} className="space-y-3 bg-kibana-bg p-3 border border-kibana-border rounded-md animate-fadeIn">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="ID (e.g. 4)"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                className="w-1/3 bg-kibana-card border border-kibana-border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-kibana-accent"
                required
              />
              <span className="text-xs text-kibana-text-muted self-center">Must be unique</span>
            </div>
            <textarea
              placeholder="Document text content..."
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              className="w-full bg-kibana-card border border-kibana-border rounded p-2 text-sm text-white focus:outline-none focus:border-kibana-accent resize-none h-16"
              required
            />
            <div className="flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 border border-kibana-border rounded text-kibana-text-muted hover:text-white hover:bg-kibana-hover transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 bg-kibana-accent text-kibana-bg font-semibold rounded hover:bg-emerald-400 transition"
              >
                Add Document
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="w-full flex items-center justify-center gap-2 py-2 border border-dashed border-kibana-border hover:border-kibana-accent text-kibana-text-muted hover:text-kibana-accent rounded-md text-sm transition"
          >
            <Plus size={16} />
            Add New Document
          </button>
        )}
      </div>
    </div>
  );
};
