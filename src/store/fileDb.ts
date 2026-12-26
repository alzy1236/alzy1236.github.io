import { openDB } from 'idb'

const DB_NAME = 'kaoyan-daka-files'
const STORE_NAME = 'files'

const dbPromise = openDB(DB_NAME, 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME)
    }
  },
})

export async function putFileBlob(id: string, blob: Blob) {
  const db = await dbPromise
  await db.put(STORE_NAME, blob, id)
}

export async function getFileBlob(id: string) {
  const db = await dbPromise
  return (await db.get(STORE_NAME, id)) as Blob | undefined
}

export async function deleteFileBlob(id: string) {
  const db = await dbPromise
  await db.delete(STORE_NAME, id)
}
