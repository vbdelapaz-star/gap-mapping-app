/**
 * Reference & Qualification Standards Library Engine (IndexedDB)
 * Stores and parses National Qualification Standards (PDF, DOCX, TXT, MD, CSV, JSON)
 * directly in the user's browser for offline Gap Mapping & AI Evaluation grounding.
 */

const LIB_DB_NAME = 'tvet_reference_library_db_v1';
const LIB_STORE_NAME = 'documents';

class ReferenceLibraryStore {
  constructor() {
    this.dbPromise = this.openDB();
  }

  openDB() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB is not supported in this browser.'));
        return;
      }
      const req = indexedDB.open(LIB_DB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(LIB_STORE_NAME)) {
          const store = db.createObjectStore(LIB_STORE_NAME, { keyPath: 'id' });
          store.createIndex('programId', 'programId', { unique: false });
          store.createIndex('docType', 'docType', { unique: false });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  generateId() {
    return `lib-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  async parseFileToText(file) {
    const ext = file.name.split('.').pop().toLowerCase();

    if (['txt', 'md', 'csv', 'json'].includes(ext)) {
      return await file.text();
    }

    if (ext === 'pdf') {
      if (!window.pdfjsLib) {
        throw new Error('PDF.js library not loaded. Ensure internet access to CDN or upload .txt/.docx.');
      }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        fullText += `\n--- Page ${i} ---\n` + content.items.map(item => item.str).join(' ');
      }
      return fullText.trim();
    }

    if (ext === 'docx') {
      if (!window.mammoth) {
        throw new Error('Mammoth.js DOCX parser not loaded. Ensure internet access to CDN or upload .txt/.pdf.');
      }
      const arrayBuffer = await file.arrayBuffer();
      const result = await window.mammoth.extractRawText({ arrayBuffer });
      return (result.value || '').trim();
    }

    throw new Error(`Unsupported file format (.${ext}). Please upload PDF, DOCX, TXT, MD, CSV, or JSON.`);
  }

  extractCompetencyUnits(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const units = [];
    const unitRegex = /^(unit\s+of\s+competency|core\s+competenc|basic\s+competenc|common\s+competenc|module\s+\d+|uc\s*\d+|lo\s*\d+|competency\s*:)/i;
    for (const line of lines) {
      if (unitRegex.test(line) && line.length >= 10 && line.length <= 160) {
        units.push(line);
      }
      if (units.length >= 25) break;
    }
    if (units.length === 0) {
      for (const line of lines) {
        if (line.length >= 18 && line.length <= 110 && /^[A-Z0-9]/.test(line)) {
          units.push(line);
        }
        if (units.length >= 12) break;
      }
    }
    return [...new Set(units)];
  }

  extractTopKeywords(text) {
    const stopWords = new Set([
      'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was',
      'were', 'have', 'has', 'will', 'shall', 'must', 'can', 'such', 'their',
      'they', 'them', 'which', 'when', 'where', 'what', 'who', 'all', 'any',
      'both', 'each', 'more', 'most', 'other', 'some', 'not', 'only', 'than',
      'unit', 'competency', 'standard', 'training', 'regulations', 'section', 'page'
    ]);
    const matches = text.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g) || [];
    const words = matches.filter(w => !stopWords.has(w));
    const freq = {};
    for (const w of words) {
      freq[w] = (freq[w] || 0) + 1;
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);
  }

  async createDocument({ file, title, code, docType, programId, notes, rawTextOverride }) {
    const extractedText = rawTextOverride !== undefined
      ? rawTextOverride.trim()
      : await this.parseFileToText(file);

    if (!extractedText || extractedText.length < 10) {
      throw new Error('Document contains insufficient readable text (scanned image-only PDFs require OCR first).');
    }

    const docRecord = {
      id: this.generateId(),
      title: (title || file?.name || 'Untitled Standard').trim(),
      code: (code || 'STD-REF').trim(),
      docType: docType || 'National Qualification Standard / TR',
      programId: programId || 'ALL',
      fileName: file ? file.name : 'manual-entry.txt',
      fileSize: file ? file.size : extractedText.length,
      extractedText,
      competencyUnits: this.extractCompetencyUnits(extractedText),
      keywords: this.extractTopKeywords(extractedText),
      notes: (notes || '').trim(),
      uploadedBy: window.store?.getCurrentUser()?.name || 'System User',
      uploadedAt: new Date().toISOString()
    };

    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LIB_STORE_NAME, 'readwrite');
      tx.objectStore(LIB_STORE_NAME).put(docRecord);
      tx.oncomplete = () => {
        window.store?.logAction('LIBRARY_DOC_ADDED', `Added reference standard "${docRecord.code} - ${docRecord.title}".`);
        resolve(docRecord);
      };
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async getAllDocuments() {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LIB_STORE_NAME, 'readonly');
      const req = tx.objectStore(LIB_STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async getDocumentsByProgram(programId) {
    const all = await this.getAllDocuments();
    return all.filter(d => d.programId === programId || d.programId === 'ALL');
  }

  async updateDocument(id, updates) {
    const db = await this.dbPromise;
    const all = await this.getAllDocuments();
    const existing = all.find(d => d.id === id);
    if (!existing) throw new Error('Reference document not found.');

    const updated = { ...existing, ...updates };
    if (updates.extractedText !== undefined) {
      updated.competencyUnits = this.extractCompetencyUnits(updates.extractedText);
      updated.keywords = this.extractTopKeywords(updates.extractedText);
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction(LIB_STORE_NAME, 'readwrite');
      tx.objectStore(LIB_STORE_NAME).put(updated);
      tx.oncomplete = () => {
        window.store?.logAction('LIBRARY_DOC_UPDATED', `Updated reference standard "${updated.title}".`);
        resolve(updated);
      };
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async deleteDocument(id) {
    const db = await this.dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LIB_STORE_NAME, 'readwrite');
      tx.objectStore(LIB_STORE_NAME).delete(id);
      tx.oncomplete = () => {
        window.store?.logAction('LIBRARY_DOC_DELETED', `Deleted reference document (${id}).`);
        resolve();
      };
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async buildEvaluationContext(programId, maxChars = 4500) {
    const docs = await this.getDocumentsByProgram(programId);
    if (docs.length === 0) {
      return { docs: [], units: [], keywords: [], contextExcerpt: '' };
    }
    const units = [...new Set(docs.flatMap(d => d.competencyUnits || []))];
    const keywords = [...new Set(docs.flatMap(d => d.keywords || []))];
    let excerpt = '';
    const perDocBudget = Math.floor(maxChars / docs.length);
    for (const d of docs) {
      excerpt += `\n[Standard: ${d.code} - ${d.title} (${d.docType})]\n` +
        (d.extractedText || '').slice(0, perDocBudget) + '\n';
    }
    return { docs, units, keywords, contextExcerpt: excerpt.trim() };
  }
}

window.libraryStore = new ReferenceLibraryStore();
