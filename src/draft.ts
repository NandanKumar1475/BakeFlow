// A single workstation draft, separate from the signed-in server records.
export async function draft(data?: object): Promise<any> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("BakeFlow", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("menus");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("menus", data ? "readwrite" : "readonly");
      const store = tx.objectStore("menus");
      const op = data ? store.put(data, "draft") : store.get("draft");
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
