export interface PrivateDesignAssets {
  originalDataUrl: string | null
  originalFileName: string | null
  printPngDataUrl: string
  updatedAt: string
}

const DB_NAME = 'dgh_private_designs_db'
const STORE_NAME = 'designs'
const memoryFallback = new Map<string, PrivateDesignAssets>()

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function savePrivateDesignAssets(
  key: string,
  assets: PrivateDesignAssets,
): Promise<void> {
  memoryFallback.set(key, assets)
  const db = await openDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(assets, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

export async function loadPrivateDesignAssets(key: string): Promise<PrivateDesignAssets | null> {
  const mem = memoryFallback.get(key)
  if (mem) return mem

  const db = await openDb()
  if (!db) return null

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(key)
      req.onsuccess = () => resolve((req.result as PrivateDesignAssets | undefined) ?? null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function deletePrivateDesignAssets(key: string): Promise<void> {
  memoryFallback.delete(key)
  const db = await openDb()
  if (!db) return

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}
