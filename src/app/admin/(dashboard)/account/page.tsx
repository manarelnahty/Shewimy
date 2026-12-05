"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

import { useAdminAuth } from "@/lib/firebase/hooks";

interface StatusMessage {
  readonly type: "success" | "error";
  readonly text: string;
}

const MINIMUM_PASSWORD_LENGTH = 10;

export default function AdminAccountPage() {
  const { user, logout, changeEmail, changePassword } = useAdminAuth();

  const [newEmail, setNewEmail] = useState("");
  const [emailUpdating, setEmailUpdating] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState<StatusMessage | null>(null);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      window.location.replace("/admin/login");
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : "فشل تسجيل الخروج";
      setMessage({ type: "error", text: errorText });
      setLoggingOut(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newEmail.trim() || !newEmail.includes("@")) {
      setMessage({ type: "error", text: "يرجى كتابة بريد إلكتروني صالح" });
      return;
    }

    try {
      setEmailUpdating(true);
      setMessage(null);
      const res = await changeEmail(newEmail);
      if (res.success) {
        setMessage({
          type: "success",
          text: res.message || "تم تحديث البريد الإلكتروني بنجاح!",
        });
        setNewEmail("");
      } else {
        setMessage({ type: "error", text: res.error || "فشل تحديث البريد الإلكتروني" });
      }
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : "حدث خطأ أثناء تحديث البريد الإلكتروني";
      setMessage({ type: "error", text: errorText });
    } finally {
      setEmailUpdating(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < MINIMUM_PASSWORD_LENGTH) {
      setMessage({
        type: "error",
        text: `كلمة المرور الجديدة يجب ألا تقل عن ${MINIMUM_PASSWORD_LENGTH} أحرف`,
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "كلمة المرور الجديدة غير متطابقة مع خانة التأكيد" });
      return;
    }

    try {
      setPasswordUpdating(true);
      setMessage(null);
      const res = await changePassword(newPassword);
      if (res.success) {
        setMessage({
          type: "success",
          text: res.message || "تم تحديث كلمة المرور بنجاح!",
        });
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setMessage({ type: "error", text: res.error || "فشل تحديث كلمة المرور" });
      }
    } catch (err: unknown) {
      const errorText = err instanceof Error ? err.message : "حدث خطأ أثناء تحديث كلمة المرور";
      setMessage({ type: "error", text: errorText });
    } finally {
      setPasswordUpdating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans text-[#1b1c1a]">
      {/* Page Header */}
      <div className="pb-4 border-b border-[#e7e5e0]">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#855224] font-semibold mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>حماية لوحة التحكم</span>
        </span>
        <h1 className="text-2xl font-bold text-[#1b1c1a] font-display">
          الأمان وحساب المسؤول
        </h1>
        <p className="text-xs sm:text-sm text-[#5e6368] mt-1">
          إدارة بيانات تسجيل الدخول، البريد الإلكتروني، وكلمة المرور الخاصة بحسابك
        </p>
      </div>

      {/* Feedback Banner */}
      {message && (
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-xl text-xs sm:text-sm flex items-center justify-between gap-3 ${
            message.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-xs font-medium text-[#5e6368] hover:text-[#1b1c1a] cursor-pointer shrink-0"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* 1. Active Session Card */}
      <section className="bg-white border border-[#e7e5e0] rounded-2xl p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[#e7e5e0]">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#855224]/10 border border-[#855224]/20 flex items-center justify-center text-[#855224] shrink-0">
              <UserCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#1b1c1a] font-display">
                  حساب المسؤول العام
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  جلسة نشطة
                </span>
              </div>
              <p className="text-xs text-[#5e6368] mt-1">
                البريد الحالي المسجل:{" "}
                <span className="font-mono font-bold text-[#1b1c1a] bg-[#f8f6f2] px-2 py-0.5 rounded border border-[#e7e5e0]">
                  {user?.email || "admin@shewimy.com"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl transition-all cursor-pointer shadow-2xs hover:shadow-xs disabled:opacity-50"
          >
            {loggingOut ? (
              <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
            ) : (
              <LogOut className="w-4 h-4 text-rose-600" />
            )}
            <span>تسجيل الخروج</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 text-xs">
          <div className="p-3.5 rounded-xl bg-[#fbf9f5] border border-[#e7e5e0]">
            <span className="text-[#6e7276] block mb-1">معرّف الحساب:</span>
            <span className="font-mono font-bold text-[#1b1c1a] truncate block">
              {user?.uid || "admin-master"}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#fbf9f5] border border-[#e7e5e0]">
            <span className="text-[#6e7276] block mb-1">صلاحية الحساب:</span>
            <span className="font-semibold text-emerald-800">
              تحكم كامل في لوحة الإدارة والكتالوج
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-[#fbf9f5] border border-[#e7e5e0]">
            <span className="text-[#6e7276] block mb-1">حالة الحساب:</span>
            <span className="font-semibold text-[#855224]">نشط ومؤمّن</span>
          </div>
        </div>
      </section>

      {/* 2. Change Admin Email Card */}
      <form
        onSubmit={handleUpdateEmail}
        className="bg-white border border-[#e7e5e0] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5"
      >
        <div>
          <h3 className="text-base font-bold text-[#1b1c1a] font-display flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#855224]" />
            <span>تغيير البريد الإلكتروني للمسؤول</span>
          </h3>
          <p className="text-xs text-[#5e6368] mt-1">
            يتم تطبيق البريد الإلكتروني الجديد فوراً على حساب تسجيل الدخول للوحة التحكم.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="current-admin-email"
              className="block text-xs font-semibold text-[#1b1c1a] mb-1.5 font-display"
            >
              البريد الإلكتروني الحالي
            </label>
            <input
              id="current-admin-email"
              type="text"
              disabled
              value={user?.email || "admin@shewimy.com"}
              className="w-full bg-[#f8f6f2] border border-[#d6d3cd] rounded-xl px-3.5 py-2.5 text-xs text-[#5e6368] font-mono cursor-not-allowed"
              dir="ltr"
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-email"
              className="block text-xs font-semibold text-[#1b1c1a] mb-1.5 font-display"
            >
              البريد الإلكتروني الجديد *
            </label>
            <input
              id="new-admin-email"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="مثال: ceo@shewimy.com"
              autoComplete="email"
              className="w-full bg-[#fbf9f5] border border-[#d6d3cd] rounded-xl px-3.5 py-2.5 text-xs text-[#1b1c1a] focus:outline-none focus:border-[#855224] focus:ring-1 focus:ring-[#855224] transition-all"
              dir="ltr"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={emailUpdating || !newEmail.trim()}
            className="inline-flex items-center gap-2 bg-[#1F5E4B] hover:bg-[#164638] text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {emailUpdating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>حفظ البريد الإلكتروني</span>
          </button>
        </div>
      </form>

      {/* 3. Change Admin Password Card */}
      <form
        onSubmit={handleUpdatePassword}
        className="bg-white border border-[#e7e5e0] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5"
      >
        <div>
          <h3 className="text-base font-bold text-[#1b1c1a] font-display flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#855224]" />
            <span>تغيير كلمة المرور</span>
          </h3>
          <p className="text-xs text-[#5e6368] mt-1">
            قم بتعيين كلمة مرور قوية لتأمين لوحة التحكم. التغيير يطبق فوراً على جلسات الدخول القادمة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="new-admin-password"
              className="block text-xs font-semibold text-[#1b1c1a] mb-1.5 font-display"
            >
              كلمة المرور الجديدة *
            </label>
            <div className="relative">
              <input
                id="new-admin-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={`${MINIMUM_PASSWORD_LENGTH} أحرف على الأقل`}
                autoComplete="new-password"
                className="w-full bg-[#fbf9f5] border border-[#d6d3cd] rounded-xl px-3.5 py-2.5 pl-10 text-xs text-[#1b1c1a] focus:outline-none focus:border-[#855224] focus:ring-1 focus:ring-[#855224] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-2.5 top-2.5 text-[#5e6368] hover:text-[#1b1c1a] cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-admin-password"
              className="block text-xs font-semibold text-[#1b1c1a] mb-1.5 font-display"
            >
              تأكيد كلمة المرور الجديدة *
            </label>
            <input
              id="confirm-admin-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="أعد كتابة كلمة المرور الجديدة"
              autoComplete="new-password"
              className="w-full bg-[#fbf9f5] border border-[#d6d3cd] rounded-xl px-3.5 py-2.5 text-xs text-[#1b1c1a] focus:outline-none focus:border-[#855224] focus:ring-1 focus:ring-[#855224] transition-all"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={passwordUpdating || !newPassword || !confirmPassword}
            className="inline-flex items-center gap-2 bg-[#855224] hover:bg-[#6e431c] text-white text-xs sm:text-sm font-semibold px-6 py-2.5 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer disabled:opacity-50"
          >
            {passwordUpdating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>حفظ كلمة المرور الجديدة</span>
          </button>
        </div>
      </form>
    </div>
  );
}
