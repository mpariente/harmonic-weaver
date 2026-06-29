/**
 * Local persistence layer that mimics the Base44 SDK entity API
 * (.list(), .create(), .update(), .delete()) over IndexedDB.
 *
 * Each entity is a JS object kept in its own object store. The shape is
 * intentionally compatible with the original schema in
 * base44/entities/ChordProgression.jsonc so a future cloud adapter can
 * drop in without UI changes.
 */
import { openDB } from 'idb';

const DB_NAME = 'harmony-weaver';
const DB_VERSION = 1;

const dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
        if (!db.objectStoreNames.contains('progressions')) {
            const store = db.createObjectStore('progressions', { keyPath: 'id' });
            store.createIndex('created_date', 'created_date');
            store.createIndex('is_favorite', 'is_favorite');
        }
    }
});

function uid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildEntity(storeName) {
    return {
        async list(sort) {
            const db = await dbPromise;
            const records = await db.getAll(storeName);
            if (!sort) return records;
            const desc = sort.startsWith('-');
            const field = desc ? sort.slice(1) : sort;
            return [...records].sort((a, b) => {
                const av = a[field];
                const bv = b[field];
                if (av === bv) return 0;
                if (av == null) return 1;
                if (bv == null) return -1;
                return (av < bv ? -1 : 1) * (desc ? -1 : 1);
            });
        },

        async get(id) {
            const db = await dbPromise;
            return db.get(storeName, id);
        },

        async create(data) {
            const db = await dbPromise;
            const now = new Date().toISOString();
            const record = {
                id: uid(),
                created_date: now,
                updated_date: now,
                ...data
            };
            await db.put(storeName, record);
            return record;
        },

        async update(id, patch) {
            const db = await dbPromise;
            const existing = await db.get(storeName, id);
            if (!existing) throw new Error(`${storeName}: no record with id ${id}`);
            const next = {
                ...existing,
                ...patch,
                id: existing.id,
                created_date: existing.created_date,
                updated_date: new Date().toISOString()
            };
            await db.put(storeName, next);
            return next;
        },

        async delete(id) {
            const db = await dbPromise;
            await db.delete(storeName, id);
        },

        async bulkCreate(records) {
            const db = await dbPromise;
            const tx = db.transaction(storeName, 'readwrite');
            const now = new Date().toISOString();
            const result = [];
            for (const data of records) {
                const record = {
                    id: data.id ?? uid(),
                    created_date: data.created_date ?? now,
                    updated_date: now,
                    ...data
                };
                await tx.store.put(record);
                result.push(record);
            }
            await tx.done;
            return result;
        },

        async clear() {
            const db = await dbPromise;
            await db.clear(storeName);
        }
    };
}

export const ChordProgression = buildEntity('progressions');
