import React, { useState } from 'react';
import { Check, Copy, Lock, X } from 'lucide-react';
import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  ADMIN_PRESET_EMAIL,
  auth,
  db,
  isAuthorizedAdminAccount,
} from '../firebase';
import { TranslationSet } from '../i18n/translations';
import { Lang } from '../types';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
  lang: Lang;
  t: TranslationSet;
}

async function verifyIsAuthorizedAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (isAuthorizedAdminAccount(uid, email, emailVerified)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  lang,
  t,
}) => {
  const [email, setEmail] = useState(ADMIN_PRESET_EMAIL);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingAdminUid, setPendingAdminUid] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  if (!open) return null;

  const handleCopyUid = async () => {
    if (!pendingAdminUid) return;
    try {
      await navigator.clipboard.writeText(pendingAdminUid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setPendingAdminUid(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const allowed = await verifyIsAuthorizedAdmin(
        cred.user.uid,
        cred.user.email,
        cred.user.emailVerified
      );
      if (!allowed) {
        const isUnverifiedPreset =
          cred.user.email?.toLowerCase() === ADMIN_PRESET_EMAIL.toLowerCase() &&
          !cred.user.emailVerified;
        if (isUnverifiedPreset) {
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // Ignore verification email rate limits
          }
          const uid = cred.user.uid;
          await signOut(auth);
          setPendingAdminUid(uid);
          setErrorMsg(
            lang === 'bn'
              ? `পাসওয়ার্ড সঠিক, তবে অ্যাকাউন্টটি এখনো ভেরিফাই/অনুমোদিত নয়। DULAL@gmail.com-এ পাঠানো লিংকটি কনফার্ম করুন অথবা নিচের UID-টি কপি করে Firestore-এর admins কালেকশনে যোগ করুন।`
              : lang === 'ur'
              ? `پاس ورڈ درست ہے، مگر اکاؤنٹ ابھی تصدیق شدہ نہیں ہے۔ ان باکس میں لنک کی تصدیق کریں یا نیچے دی گئی UID کاپی کر کے Firestore کے admins میں شامل کریں۔`
              : `Password accepted, but account is not verified yet. Confirm the link sent to your inbox or copy the UID below into the Firestore admins collection.`
          );
        } else {
          await signOut(auth);
          setErrorMsg(
            lang === 'bn'
              ? 'অনুমতি নেই। এই অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়।'
              : lang === 'ur'
              ? 'رسائی مسترد۔ یہ اکاؤنٹ ایڈمن کے طور پر مجاز نہیں ہے۔'
              : 'Access denied. This account is not authorized as a vendor admin.'
          );
        }
        setLoading(false);
        return;
      }
      setLoading(false);
      onAuthenticated();
    } catch (err: unknown) {
      setLoading(false);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          lang === 'bn'
            ? 'Firebase Console-এ Email/Password লগইন এখনো চালু নেই। Authentication → Sign-in method থেকে Email/Password চালু করুন এবং Users-এ DULAL@gmail.com যোগ করুন।'
            : lang === 'ur'
            ? 'Firebase Console میں Email/Password لاگ ان فعال نہیں ہے۔ Authentication → Sign-in method سے اسے آن کریں۔'
            : 'Email/Password sign-in is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method and add the user under Users.'
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg(
          lang === 'bn'
            ? 'লগইন হয়নি: পাসওয়ার্ড ভুল অথবা Firebase Console → Authentication → Users-এ DULAL@gmail.com অ্যাকাউন্টটি এখনো যোগ করা হয়নি।'
            : lang === 'ur'
            ? 'لاگ ان ناکام: پاس ورڈ غلط ہے یا Firebase Console → Authentication → Users میں DULAL@gmail.com ابھی شامل نہیں کیا گیا۔'
            : 'Invalid password, or DULAL@gmail.com has not been added yet under Firebase Console → Authentication → Users.'
        );
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg(
          lang === 'bn'
            ? 'অনেকবার ভুল চেষ্টার কারণে সাময়িকভাবে ব্লক হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : lang === 'ur'
            ? 'بہت زیادہ ناکام کوششوں کی وجہ سے عارضی طور پر روک دیا گیا ہے۔ تھوڑی دیر بعد کوشش کریں۔'
            : 'Too many attempts. Please wait a moment and try again.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.adminLoginTitle}
    >
      <div
        className="w-full max-w-sm bg-white border border-stone-200 rounded-2xl p-6 space-y-5"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#F3F1EC] flex items-center justify-center text-zinc-900">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900">{t.adminLoginTitle}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">{t.adminNoRegistrationNote}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-stone-100 flex items-center justify-center text-zinc-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-600 leading-relaxed">{t.adminLoginSubtitle}</p>

        <form onSubmit={handleEmailSignIn} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              {t.adminEmailLabel}
            </label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">
              {t.adminPasswordLabel}
            </label>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-amber-700"
            />
          </div>

          {errorMsg && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 space-y-2 leading-relaxed">
              <p>{errorMsg}</p>
              {pendingAdminUid && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-red-200/80">
                  <span className="font-mono-nums text-[11px] text-red-900 truncate" dir="ltr">
                    {pendingAdminUid}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-red-200 rounded text-red-900 hover:bg-red-100 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedUid ? (
                      <Check className="w-3 h-3 text-emerald-700" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedUid ? t.copied : 'Copy UID'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {t.adminSignInBtn}
          </button>
        </form>
      </div>
    </div>
  );
};
