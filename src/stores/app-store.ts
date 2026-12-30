"use client";

import { create } from "zustand";
import type {
  LanguagePref,
  ModuleAccess,
  PlanCode,
  SubscriptionPlan,
  UserRole,
} from "@/types/domain";

export const APP_LANG_STORAGE_KEY = "mpsc_app_lang_v1";

export interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  onboardingCompleted?: boolean;
  preferredLanguage: LanguagePref;
  planCode: PlanCode;
  moduleAccess?: ModuleAccess;
}

interface AppState {
  user: ClientUser | null;
  activePlan: SubscriptionPlan | null;
  lang: LanguagePref;
  translatorOpen: boolean;
  unreadNotifications: number;
  lastMeSyncedAt: number;
  setUser: (user: ClientUser | null) => void;
  setActivePlan: (plan: SubscriptionPlan | null) => void;
  setLang: (lang: LanguagePref, opts?: { persistUser?: boolean }) => void;
  setTranslatorOpen: (open: boolean) => void;
  setUnreadNotifications: (count: number) => void;
  markMeSynced: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  activePlan: null,
  lang: "BOTH",
  translatorOpen: false,
  unreadNotifications: 0,
  lastMeSyncedAt: 0,
  setUser: (user) =>
    set((prev) => {
      if (!user) {
        return { user: null, lastMeSyncedAt: 0 };
      }
      let storedLang: LanguagePref | null = null;
      if (typeof window !== "undefined") {
        const raw = window.localStorage.getItem(APP_LANG_STORAGE_KEY);
        if (raw === "EN" || raw === "HI" || raw === "MR" || raw === "BOTH") {
          storedLang = raw;
        }
      }
      const switchedUser = prev.user?.id && prev.user.id !== user.id;
      const nextLang = switchedUser
        ? user.preferredLanguage
        : user.preferredLanguage ?? storedLang ?? prev.lang;
      return {
        user,
        lang: nextLang,
      };
    }),
  setActivePlan: (activePlan) => set({ activePlan }),
  setLang: (lang, opts) => {
    set({ lang });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(APP_LANG_STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang =
        lang === "HI" ? "hi" : lang === "MR" ? "mr" : "en";
    }
    const shouldPersist = opts?.persistUser ?? true;
    const currentUser = get().user;
    if (shouldPersist && currentUser && typeof window !== "undefined") {
      set({ user: { ...currentUser, preferredLanguage: lang } });
      fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLanguage: lang }),
      }).catch(() => {});
    }
  },
  setTranslatorOpen: (translatorOpen) => set({ translatorOpen }),
  setUnreadNotifications: (unreadNotifications) => set({ unreadNotifications }),
  markMeSynced: () => set({ lastMeSyncedAt: Date.now() }),
}));
