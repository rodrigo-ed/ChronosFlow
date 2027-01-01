import {
  collection,
  doc,
  getDocs,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as T;
}

function logFirestoreError(operation: string, path: string, error: unknown): void {
  const info = {
    error: error instanceof Error ? error.message : String(error),
    operationType: operation,
    path,
    userId: auth.currentUser?.uid || null,
  };
  console.warn('Firestore Sync Warning:', JSON.stringify(info));
}

export async function saveUserItems<T extends { id: string }>(
  userId: string,
  subcollection: string,
  items: T[],
  previousIds?: string[]
): Promise<void> {
  if (!userId) return;
  const path = `users/${userId}/${subcollection}`;
  try {
    const colRef = collection(db, 'users', userId, subcollection);
    const batch = writeBatch(db);
    const nextIds = new Set(items.map((item) => item.id));

    for (const item of items) {
      const docRef = doc(colRef, item.id);
      batch.set(docRef, stripUndefined(item), { merge: true });
    }

    if (previousIds) {
      for (const oldId of previousIds) {
        if (!nextIds.has(oldId)) {
          batch.delete(doc(colRef, oldId));
        }
      }
    }

    await batch.commit();
  } catch (error) {
    logFirestoreError('write', path, error);
  }
}

export async function loadUserItems<T>(
  userId: string,
  subcollection: string
): Promise<T[]> {
  if (!userId) return [];
  const path = `users/${userId}/${subcollection}`;
  try {
    const colRef = collection(db, 'users', userId, subcollection);
    const snapshot = await getDocs(colRef);
    return snapshot.docs.map((d) => d.data() as T);
  } catch (error) {
    logFirestoreError('list', path, error);
    return [];
  }
}

export async function deleteUserItem(
  userId: string,
  subcollection: string,
  itemId: string
): Promise<void> {
  if (!userId) return;
  const path = `users/${userId}/${subcollection}/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, subcollection, itemId));
  } catch (error) {
    logFirestoreError('delete', path, error);
  }
}
