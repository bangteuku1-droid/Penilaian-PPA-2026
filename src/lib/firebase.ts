import { FirebaseError, getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

export const signInWithGoogle = () => signInWithPopup(auth, googleAuthProvider);
export const signInWithGoogleRedirect = () =>
  signInWithRedirect(auth, googleAuthProvider);
export const resolveGoogleRedirectResult = () => getRedirectResult(auth);
export const logOut = () => signOut(auth);

export function isEmbeddedInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface AuthErrorDetails {
  code: string;
  message: string;
  canOfferNewTab: boolean;
  canOfferRedirect: boolean;
}

export function describeFirebaseAuthError(error: unknown): AuthErrorDetails {
  const inIframe = isEmbeddedInIframe();
  const code =
    error instanceof FirebaseError
      ? error.code
      : typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? 'auth/unknown')
        : 'auth/unknown';

  const hostname =
    typeof window !== 'undefined' ? window.location.hostname : 'domain-ini';

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message: inIframe
          ? `Jendela masuk Google diblokir di pratinjau (${code}). Izinkan popup untuk situs ini atau buka aplikasi di tab baru.`
          : `Jendela masuk Google diblokir peramban (${code}). Izinkan popup atau gunakan metode pengalihan halaman.`,
        canOfferNewTab: inIframe,
        canOfferRedirect: !inIframe,
      };

    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: inIframe
          ? `Proses masuk akun Google tertutup atau dibatasi pratinjau/ekstensi (${code}). Coba buka aplikasi di tab baru atau nonaktifkan ekstensi pemblokir sementara.`
          : `Jendela masuk Google ditutup sebelum selesai (${code}). Silakan coba lagi atau gunakan login pengalihan halaman.`,
        canOfferNewTab: inIframe,
        canOfferRedirect: !inIframe,
      };

    case 'auth/unauthorized-domain':
      return {
        code,
        message: `Domain "${hostname}" belum terdaftar di Authorized Domains Firebase (${code}). Tambahkan domain tersebut di Firebase Console -> Authentication -> Settings.`,
        canOfferNewTab: false,
        canOfferRedirect: false,
      };

    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return {
        code,
        message: `Login Google belum aktif pada proyek Firebase ini (${code}). Aktifkan penyedia Google di Firebase Console -> Authentication -> Sign-in method.`,
        canOfferNewTab: false,
        canOfferRedirect: false,
      };

    case 'auth/network-request-failed':
      return {
        code,
        message: `Gagal terhubung ke layanan masuk Google (${code}). Periksa koneksi internet, VPN, atau ekstensi peramban yang mencegat permintaan jaringan.`,
        canOfferNewTab: inIframe,
        canOfferRedirect: false,
      };

    case 'auth/web-storage-unsupported':
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        message: `Penyimpanan sesi peramban dibatasi pada lingkungan ini (${code}). Aktifkan cookie/penyimpanan situs atau buka di tab baru.`,
        canOfferNewTab: inIframe,
        canOfferRedirect: false,
      };

    default:
      return {
        code,
        message: inIframe
          ? `Proses masuk akun Google belum berhasil (${code}). Buka aplikasi di tab baru untuk masuk dengan lebih stabil.`
          : `Proses masuk akun Google belum berhasil (${code}). Silakan coba lagi atau gunakan login pengalihan halaman.`,
        canOfferNewTab: inIframe,
        canOfferRedirect: !inIframe,
      };
  }
}

export async function authFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
