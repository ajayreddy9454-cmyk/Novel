// Modular data & persistence service for STORYVERSE Novel Studio.
// Connected to Cloud Firestore (Spark plan compatible) with real-time onSnapshot sync,
// plus local IndexedDB/localStorage fallback and one-click local draft migration.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

const LEGACY_LS_KEY = "storyverse_studio_v1";
const DB_NAME = "storyverse_studio_db";
const DB_VERSION = 1;
const STORE_NAME = "studio_store";
const STUDIO_DOC_KEY = "novel_studio_main";
const SYNC_FLAG_KEY = "storyverse_firestore_synced";

const META_DOC_REF = () => doc(db, "storyverse", "novel_meta");
const EPISODES_COL_REF = () => collection(db, "storyverse", "novel_meta", "episodes");
const EPISODE_DOC_REF = (id) => doc(db, "storyverse", "novel_meta", "episodes", id);

const SEASON_TITLES = [
  "Season I — The Gathering Storm",
  "Season II — Crown of Ashes",
  "Season III — The Obsidian Vault",
  "Season IV — Winter of the Iron Pact",
  "Season V — Echoes of the Fallen",
  "Season VI — The Eternal Sovereign",
];

function createEmptyEpisode(seasonNumber, episodeNumber) {
  const isFirst = seasonNumber === 1 && episodeNumber === 1;
  return {
    id: `s${seasonNumber}-e${episodeNumber}`,
    seasonNumber,
    episodeNumber,
    title: isFirst ? "The Last Ember of Valenmoor" : `Episode ${String(episodeNumber).padStart(2, "0")}`,
    subtitle: isFirst ? "Prologue of the Ash Crown" : "",
    synopsis: isFirst
      ? "Torchlight flickers over the high battlements as ancient oaths are tested."
      : "",
    status: isFirst ? "Draft" : "Empty", // 'Empty' | 'Draft' | 'Completed'
    dropCap: isFirst,
    contentJson: isFirst
      ? {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "The torchlight along the eastern battlements guttered against the mountain wind, casting long, trembling shadows across the ancient flagstones. Below the parapet, the valley lay drowned in silver fog, as though the kingdom itself were holding its breath before the dawn.",
                },
              ],
            },
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "King Aldric had not spoken since the bells of the High Sept tolled midnight. Upon the obsidian table between us rested the broken signet—its gold filigree blackened by hearth-smoke, its crest split cleanly in two.",
                },
              ],
            },
            { type: "sceneDivider" },
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "\"Empires do not fall in a single battle,\" he murmured at last, his voice scarcely louder than the rain tapping against the leaded glass. \"They unravel in quiet rooms, one forgotten promise at a time.\"",
                },
              ],
            },
          ],
        }
      : { type: "doc", content: [{ type: "paragraph" }] },
    wordCount: isFirst ? 112 : 0,
    lineCount: isFirst ? 4 : 0,
    readingTimeMinutes: 1,
    updatedAt: new Date().toISOString(),
  };
}

function createInitialStudioData() {
  const seasons = Array.from({ length: 6 }, (_, sIdx) => {
    const seasonNumber = sIdx + 1;
    return {
      seasonNumber,
      title: SEASON_TITLES[sIdx] || `Season ${seasonNumber}`,
      description: `Chronicle Volume ${seasonNumber} — 10 Episodes`,
      episodes: Array.from({ length: 10 }, (_, eIdx) =>
        createEmptyEpisode(seasonNumber, eIdx + 1)
      ),
    };
  });

  return {
    novelTitle: "The Crown of Ashes",
    novelSubtitle: "A Royal Chronicle in Six Seasons",
    authorName: "AJAY REDDY",
    genre: "Medieval Epic",
    customAudioUrl: "",
    seasons,
    updatedAt: new Date().toISOString(),
  };
}

// --- IndexedDB local cache helpers ---
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const idb = req.result;
      if (!idb.objectStoreNames.contains(STORE_NAME)) {
        idb.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const idb = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(key, value) {
  try {
    const idb = await openDB();
    await new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, "readwrite");
      const req = tx.objectStore(STORE_NAME).put(value, key);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

function mergeStudioWithFirestore(metaData, episodeMap) {
  const base = createInitialStudioData();
  const merged = {
    ...base,
    ...(metaData || {}),
    seasons: base.seasons.map((season) => ({
      ...season,
      episodes: season.episodes.map((ep) => {
        const remote = episodeMap[ep.id];
        return remote ? { ...ep, ...remote } : ep;
      }),
    })),
  };
  return merged;
}

// Compress image via canvas so embedded base64 stays safely under Firestore 1 MB limit
async function compressImageToDataUrl(file, maxWidth = 1200, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const novelService = {
  normalizeImageUrl(url) {
    if (!url) return "";
    const trimmed = url.trim();
    // Convert standard Google Drive share link to direct image link
    const gdriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (gdriveMatch && gdriveMatch[1]) {
      return `https://drive.google.com/uc?export=view&id=${gdriveMatch[1]}`;
    }
    return trimmed;
  },

  async getNovelStudio() {
    try {
      const [metaSnap, epsSnap] = await Promise.all([
        getDoc(META_DOC_REF()),
        getDocs(EPISODES_COL_REF()),
      ]);

      const metaData = metaSnap.exists() ? metaSnap.data() : null;
      const epMap = {};
      epsSnap.forEach((d) => {
        epMap[d.id] = d.data();
      });

      const merged = mergeStudioWithFirestore(metaData, epMap);
      await idbSet(STUDIO_DOC_KEY, merged);
      return merged;
    } catch {
      const local = (await idbGet(STUDIO_DOC_KEY)) || createInitialStudioData();
      return local;
    }
  },

  subscribeToNovelStudio(onUpdate) {
    let metaData = null;
    let epMap = {};
    let initializedMeta = false;
    let initializedEps = false;

    const emit = async () => {
      if (!initializedMeta || !initializedEps) return;
      const merged = mergeStudioWithFirestore(metaData, epMap);
      await idbSet(STUDIO_DOC_KEY, merged);
      onUpdate(merged);
    };

    const unsubMeta = onSnapshot(
      META_DOC_REF(),
      (snap) => {
        metaData = snap.exists() ? snap.data() : null;
        initializedMeta = true;
        emit();
      },
      () => {
        initializedMeta = true;
      }
    );

    const unsubEps = onSnapshot(
      EPISODES_COL_REF(),
      (snap) => {
        const nextMap = {};
        snap.forEach((d) => {
          nextMap[d.id] = d.data();
        });
        epMap = nextMap;
        initializedEps = true;
        emit();
      },
      () => {
        initializedEps = true;
      }
    );

    return () => {
      unsubMeta();
      unsubEps();
    };
  },

  async updateNovelMeta(updates) {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    await setDoc(META_DOC_REF(), payload, { merge: true });
    const current = (await idbGet(STUDIO_DOC_KEY)) || createInitialStudioData();
    const next = { ...current, ...payload };
    await idbSet(STUDIO_DOC_KEY, next);
    return next;
  },

  async saveEpisode(seasonNumber, episodeNumber, updates) {
    const epId = `s${seasonNumber}-e${episodeNumber}`;
    const current = (await idbGet(STUDIO_DOC_KEY)) || createInitialStudioData();
    let existingEp = createEmptyEpisode(seasonNumber, episodeNumber);

    for (const s of current.seasons) {
      if (s.seasonNumber === Number(seasonNumber)) {
        const found = s.episodes.find((e) => e.episodeNumber === Number(episodeNumber));
        if (found) existingEp = found;
      }
    }

    const merged = {
      ...existingEp,
      ...updates,
      id: epId,
      seasonNumber: Number(seasonNumber),
      episodeNumber: Number(episodeNumber),
      updatedAt: new Date().toISOString(),
    };

    if (merged.status !== "Completed") {
      merged.status = (merged.wordCount || 0) > 0 ? "Draft" : "Empty";
    }

    // Guard against Firestore's 1 MB per-document limit
    const docSizeBytes = new Blob([JSON.stringify(merged)]).size;
    if (docSizeBytes > 950000) {
      throw new Error(
        `Episode size (${Math.round(docSizeBytes / 1024)} KB) is too large for Firestore's 1 MB limit. Use external image URLs or smaller images.`
      );
    }

    // Update local cache immediately
    const nextLocal = {
      ...current,
      seasons: current.seasons.map((s) =>
        s.seasonNumber === Number(seasonNumber)
          ? {
              ...s,
              episodes: s.episodes.map((e) =>
                e.episodeNumber === Number(episodeNumber) ? merged : e
              ),
            }
          : s
      ),
      updatedAt: merged.updatedAt,
    };
    await idbSet(STUDIO_DOC_KEY, nextLocal);

    // Save directly to Cloud Firestore
    await setDoc(EPISODE_DOC_REF(epId), merged, { merge: true });
    return nextLocal;
  },

  async uploadImage(file) {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

    // Optional free Cloudinary unsigned upload if configured in .env
    if (cloudName && uploadPreset) {
      const form = new FormData();
      form.append("file", file);
      form.append("upload_preset", uploadPreset);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: form }
      );
      if (!res.ok) {
        throw new Error("Cloudinary upload failed");
      }
      const data = await res.json();
      return data.secure_url;
    }

    // Spark-plan compatible auto-compressed embedded image
    return compressImageToDataUrl(file, 1200, 0.78);
  },

  async hasUnsyncedLocalDrafts() {
    if (localStorage.getItem(SYNC_FLAG_KEY) === "true") return false;
    const legacy = localStorage.getItem(LEGACY_LS_KEY);
    const idbData = await idbGet(STUDIO_DOC_KEY);
    const source = legacy ? JSON.parse(legacy) : idbData;
    if (!source?.seasons) return false;
    return source.seasons.some((s) =>
      s.episodes.some((e) => (e.wordCount || 0) > 0 && !(e.seasonNumber === 1 && e.episodeNumber === 1 && e.wordCount === 112))
    );
  },

  async syncLocalDraftsToFirebase() {
    const legacy = localStorage.getItem(LEGACY_LS_KEY);
    const source = legacy ? JSON.parse(legacy) : await idbGet(STUDIO_DOC_KEY);
    if (!source?.seasons) return null;

    const batch = writeBatch(db);
    batch.set(
      META_DOC_REF(),
      {
        novelTitle: source.novelTitle || "The Crown of Ashes",
        novelSubtitle: source.novelSubtitle || "A Royal Chronicle in Six Seasons",
        authorName: source.authorName || "AJAY REDDY",
        genre: source.genre || "Medieval Epic",
        customAudioUrl: source.customAudioUrl || "",
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    source.seasons.forEach((s) => {
      s.episodes.forEach((ep) => {
        if ((ep.wordCount || 0) > 0 || ep.status === "Completed") {
          batch.set(EPISODE_DOC_REF(ep.id), ep, { merge: true });
        }
      });
    });

    await batch.commit();
    localStorage.setItem(SYNC_FLAG_KEY, "true");
    return this.getNovelStudio();
  },

  getStats(data) {
    if (!data?.seasons) {
      return { totalWords: 0, completed: 0, drafts: 0, empty: 60, totalEpisodes: 60 };
    }
    let totalWords = 0;
    let completed = 0;
    let drafts = 0;
    let empty = 0;

    data.seasons.forEach((s) => {
      s.episodes.forEach((ep) => {
        totalWords += ep.wordCount || 0;
        if (ep.status === "Completed") completed += 1;
        else if (ep.status === "Draft") drafts += 1;
        else empty += 1;
      });
    });

    return {
      totalWords,
      completed,
      drafts,
      empty,
      totalEpisodes: 60,
    };
  },

  async exportBackupJson() {
    const data = await this.getNovelStudio();
    return JSON.stringify(data, null, 2);
  },

  async importBackupJson(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed || !Array.isArray(parsed.seasons)) {
      throw new Error("Invalid STORYVERSE backup file");
    }
    await idbSet(STUDIO_DOC_KEY, parsed);
    const batch = writeBatch(db);
    batch.set(
      META_DOC_REF(),
      {
        novelTitle: parsed.novelTitle || "The Crown of Ashes",
        novelSubtitle: parsed.novelSubtitle || "A Royal Chronicle in Six Seasons",
        authorName: parsed.authorName || "AJAY REDDY",
        genre: parsed.genre || "Medieval Epic",
        customAudioUrl: parsed.customAudioUrl || "",
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    parsed.seasons.forEach((s) => {
      s.episodes.forEach((ep) => {
        if ((ep.wordCount || 0) > 0 || ep.status === "Completed") {
          batch.set(EPISODE_DOC_REF(ep.id), ep, { merge: true });
        }
      });
    });
    await batch.commit();
    return parsed;
  },
};
