import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

export const firebaseConfig = {
  apiKey: 'AIzaSyCuI5v8G6GFHpOXqYLJFSePgRMe6gxDHTY',
  authDomain: 'zenly-de1ae.firebaseapp.com',
  databaseURL: 'https://zenly-de1ae-default-rtdb.firebaseio.com',
  projectId: 'zenly-de1ae',
  storageBucket: 'zenly-de1ae.firebasestorage.app',
  messagingSenderId: '90247601039',
  appId: '1:90247601039:web:8df4ffa304fc9f66c389fa',
  measurementId: 'G-J7CRRXNPYW',
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getDatabase(app);
export default app;

