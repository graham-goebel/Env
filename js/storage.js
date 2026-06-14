/* ============================================================
   storage.js
   Everything is kept locally in the visitor's browser:
     - Text fields / selections -> localStorage (JSON)
     - Photo evidence           -> IndexedDB (as Blobs)
   Nothing is ever sent to a server — this is a fully static
   GitHub Pages site with no backend.
   ============================================================ */

const LS_KEY = "vrboComplaintBuilder.state.v1";
const DB_NAME = "vrboComplaintBuilder";
const DB_VERSION = 1;
const STORE_NAME = "evidenceImages";

/* ---------- Text / form state (localStorage) ---------- */

function defaultState() {
  return {
    contact: { name: "", email: "", phone: "", address: "" },
    listing: {
      propertyName: "", listingUrl: "", registrationNumber: "",
      address: "", jurisdiction: "unincorporated-walton",
      hostName: "", platform: "Vrbo",
      checkIn: "", checkOut: "", bookingDate: "",
      confirmationNumber: "", amountPaid: "", guests: ""
    },
    issues: [],
    violations: {},
    selectedRefs: {}
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultState(), parsed, {
      contact: Object.assign(defaultState().contact, parsed.contact || {}),
      listing: Object.assign(defaultState().listing, parsed.listing || {}),
      issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      violations: parsed.violations || {},
      selectedRefs: parsed.selectedRefs || {}
    });
  } catch (e) {
    console.warn("Could not load saved data, starting fresh.", e);
    return defaultState();
  }
}

function saveState(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function clearState() {
  localStorage.removeItem(LS_KEY);
}

/* ---------- Photo evidence (IndexedDB) ---------- */

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function addImage({ id, name, caption, type, blob }) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({
      id, name, caption, type, blob, dateAdded: new Date().toISOString()
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllImages() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function updateImageCaption(id, caption) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (record) {
        record.caption = caption;
        store.put(record);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteImage(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearImages() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* Helper: read a File/Blob as a data URL (for export/print views) */
function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
