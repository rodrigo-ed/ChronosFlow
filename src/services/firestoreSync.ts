import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  deleteDoc,
  limit,
  query,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean as T;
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
    handleFirestoreError(error, OperationType.WRITE, path);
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
    const boundedQuery = query(colRef, limit(200));
    const snapshot = await getDocs(boundedQuery);
    return snapshot.docs.map((d) => d.data() as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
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
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
