import { Injectable, signal } from '@angular/core';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  OAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User,
  Auth
} from 'firebase/auth';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot, Firestore } from 'firebase/firestore';

export interface UserProfile {
  email?: string | null;
  xp: number;
  level: number;
  role: 'student' | 'teacher' | 'admin';
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Firestore | null = null;

  currentUser = signal<User | null>(null);
  userProfile = signal<UserProfile | null>(null);

  constructor() {
    // We try to initialize if keys are present, but don't crash if not
    this.tryInitialize();
  }

  private tryInitialize() {
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
    if (!apiKey) {
      console.warn('Firebase API Key is missing. Auth features will be disabled.');
      return false;
    }

    const firebaseConfig = {
      apiKey: apiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID
    };

    try {
      this.app = initializeApp(firebaseConfig);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      onAuthStateChanged(this.auth, (user) => {
        this.currentUser.set(user);
        if (user) {
          this.syncUserProfile(user.uid);
        } else {
          this.userProfile.set(null);
        }
      });
      return true;
    } catch (error) {
      console.error('Firebase initialization failed:', error);
      return false;
    }
  }

  private ensureInitialized() {
    if (!this.auth) {
      const success = this.tryInitialize();
      if (!success) {
        throw new Error('Firebase is not initialized. Please check your environment variables.');
      }
    }
  }

  async loginWithGoogle() {
    this.ensureInitialized();
    const provider = new GoogleAuthProvider();
    return signInWithPopup(this.auth!, provider);
  }

  async loginWithApple() {
    this.ensureInitialized();
    const provider = new OAuthProvider('apple.com');
    return signInWithPopup(this.auth!, provider);
  }

  async logout() {
    if (!this.auth) return;
    return signOut(this.auth);
  }

  private syncUserProfile(uid: string) {
    if (!this.db) return;
    const userDoc = doc(this.db, 'users', uid);
    onSnapshot(userDoc, (snapshot) => {
      if (snapshot.exists()) {
        this.userProfile.set(snapshot.data() as UserProfile);
      } else {
        const initialData: UserProfile = {
          email: this.currentUser()?.email,
          xp: 0,
          level: 1,
          role: 'student',
          createdAt: new Date().toISOString()
        };
        setDoc(userDoc, initialData);
        this.userProfile.set(initialData);
      }
    });
  }

  async updateProfile(data: Partial<UserProfile>) {
    const user = this.currentUser();
    if (!user || !this.db) return;
    const userDoc = doc(this.db, 'users', user.uid);
    return setDoc(userDoc, data, { merge: true });
  }
}
