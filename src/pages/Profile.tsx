import React, { useState, useEffect } from "react";
import {
  User,
  Mail,
  Shield,
  Bell,
  CheckCircle2,
  Camera,
  Save,
  Lock,
  Loader2,
  XCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  useGetUsersMeQuery,
  useUpdateUsersMeMutation,
  useUploadUserPhotoMutation,
} from "../redux/features/members/membersApi";
import { useResetPasswordMutation } from "../redux/features/auth/authApi";
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferenceMutation,
} from "../redux/features/notifications/notificationsApi";
import { useI18n } from "../i18n";

export default function Profile() {
  const { translate } = useI18n();
  // API Hooks
  const { data: apiUser, isLoading: isLoadingUser } = useGetUsersMeQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateUsersMeMutation();
  const [resetPassword, { isLoading: isResettingPassword }] =
    useResetPasswordMutation();
  const [uploadPhoto, { isLoading: isUploadingPhoto }] =
    useUploadUserPhotoMutation();

  // Notification Preferences
  const { data: preferences, isLoading: isLoadingPrefs } =
    useGetNotificationPreferencesQuery();
  const [updatePreference] = useUpdateNotificationPreferenceMutation();

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    mobile: "",
    street_address: "",
    city: "",
    postal_code: "",
    country: "",
    company_name: "",
    company_role: "",
    company_website: "",
    company_siret: "",
    society: "",
    department: "",
    address: "",
  });

  useEffect(() => {
    if (apiUser) {
      setFormData({
        first_name: apiUser.first_name || "",
        last_name: apiUser.last_name || "",
        email: apiUser.email || "",
        phone: apiUser.phone || "",
        mobile: apiUser.mobile || "",
        street_address: apiUser.street_address || "",
        city: apiUser.city || "",
        postal_code: apiUser.postal_code || "",
        country: apiUser.country || "",
        company_name: apiUser.company_name || "",
        company_role: apiUser.company_role || "",
        company_website: apiUser.company_website || "",
        company_siret: apiUser.company_siret || "",
        society: apiUser.society || "",
        department: apiUser.department || "",
        address: apiUser.address || "",
      });
    }
  }, [apiUser]);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const translateRole = (role?: string) => {
    if (role === "admin") return translate("profilePage.roleAdmin");
    if (role === "moderator") return translate("profilePage.roleModerator");
    if (role === "auditeur") return translate("profilePage.roleAuditeur");
    if (role === "partenaires_technicopro") {
      return translate("profilePage.rolePartners");
    }
    if (role === "comite_coproprietaire") {
      return translate("profilePage.roleCommittee");
    }
    return translate("profilePage.roleMember");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile(formData).unwrap();
      showToast(translate("profilePage.profileUpdated"), "success");
    } catch (err: any) {
      console.error("Failed to update profile:", err);
      const errorMsg =
        err.data?.detail ||
        err.data?.message ||
        translate("profilePage.profileUpdateError");
      showToast(errorMsg, "error");
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !apiUser?.id) return;

    try {
      await uploadPhoto({ userId: apiUser.id, photo: file }).unwrap();
      showToast(translate("profilePage.photoUpdated"), "success");
    } catch (err: any) {
      console.error("Failed to upload photo:", err);
      showToast(translate("profilePage.photoUpdateError"), "error");
    }
  };

  const handlePhotoClick = () => {
    document.getElementById("profile-photo-input")?.click();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showToast(translate("profilePage.passwordsDoNotMatch"), "error");
      return;
    }

    try {
      await resetPassword({
        old_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
      }).unwrap();

      showToast(translate("profilePage.passwordChanged"), "success");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err: any) {
      console.error("Failed to change password:", err);
      const errorMsg =
        err.data?.detail ||
        err.data?.message ||
        translate("profilePage.passwordChangeError");
      showToast(errorMsg, "error");
    }
  };

  const handleTogglePreference = async (
    type: string,
    currentEnabled: boolean,
  ) => {
    try {
      await updatePreference({
        notification_type: type,
        email_enabled: !currentEnabled,
      }).unwrap();
      showToast(translate("profilePage.notificationUpdated"), "success");
    } catch (err) {
      console.error("Failed to update preference:", err);
      showToast(translate("profilePage.notificationUpdateError"), "error");
    }
  };

  if (isLoadingUser) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8  space-y-8 text-slate-900 relative">
      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -20, x: "-50%" }}
            className={`fixed top-10 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm min-w-[300px] border ${
              toast.type === "success"
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-red-600 text-white border-red-500"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <header>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
          {translate("profilePage.title")}
        </h2>
        <p className="text-slate-500 mt-6">
          {translate("profilePage.description")}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full bg-primary flex items-center justify-center text-4xl font-extrabold text-slate-900 border-4 border-white shadow-xl overflow-hidden relative">
                {apiUser?.avatar_url ? (
                  <img
                    src={apiUser.avatar_url}
                    alt={translate("profilePage.profileAlt")}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  apiUser?.initials
                )}
                {isUploadingPhoto && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handlePhotoClick}
                disabled={isUploadingPhoto}
                className="absolute bottom-0 right-0 p-2 bg-slate-900 text-white rounded-full shadow-lg hover:scale-110 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                id="profile-photo-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
            <h3 className="text-xl font-bold mt-4">
              {apiUser?.first_name} {apiUser?.last_name}
            </h3>
            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mt-1">
              {translateRole(apiUser?.role)}
            </p>
            <div className="w-full mt-6 pt-6 border-t border-slate-50 space-y-3">
              <div className="flex items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-tighter text-left">
                <Shield className="w-3.5 h-3.5 text-primary" />{" "}
                {translate("profilePage.verifiedMember")}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 font-bold uppercase tracking-tighter text-left">
                <Bell className="w-3.5 h-3.5 text-primary" />{" "}
                {translate("profilePage.activeNotifications")}
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary-dark" />{" "}
              {translate("profilePage.emailNotifications")}
            </h3>
            <p className="text-slate-500 text-xs text-left leading-relaxed">
              {translate("profilePage.emailNotificationsDescription")}
            </p>

            <div className="space-y-3 pt-2">
              {isLoadingPrefs ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="w-6 h-6 text-primary animate-spin" />
                </div>
              ) : (
                preferences?.map((pref) => (
                  <div
                    key={pref.id}
                    className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-primary/30 transition-all"
                  >
                    <div className="text-left">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {pref.notification_type.replace(/_/g, " ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleTogglePreference(
                          pref.notification_type,
                          pref.email_enabled,
                        )
                      }
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        pref.email_enabled ? "bg-primary" : "bg-slate-200"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          pref.email_enabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <User className="w-5 h-5 text-primary-dark" />{" "}
              {translate("profilePage.generalInformation")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.firstName")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.first_name}
                  onChange={(e) =>
                    setFormData({ ...formData, first_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.lastName")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.last_name}
                  onChange={(e) =>
                    setFormData({ ...formData, last_name: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                {translate("profilePage.emailAddress")}
              </label>
              <input
                type="email"
                disabled
                className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl outline-none cursor-not-allowed opacity-60"
                value={formData.email}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.phone")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.mobile")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.mobile}
                  onChange={(e) =>
                    setFormData({ ...formData, mobile: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                {translate("profilePage.address")}
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.city")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.society")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                  value={formData.society}
                  onChange={(e) =>
                    setFormData({ ...formData, society: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                {translate("profilePage.department")}
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                value={formData.department}
                onChange={(e) =>
                  setFormData({ ...formData, department: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 items-center">
            <button
              type="submit"
              disabled={isUpdating}
              className="flex items-center gap-2 px-8 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-xl uppercase tracking-widest disabled:bg-slate-400 disabled:cursor-not-allowed min-w-[160px] justify-center"
            >
              {isUpdating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />{" "}
                  {translate("profilePage.saveChanges")}
                </>
              )}
            </button>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary-dark" />{" "}
              {translate("profilePage.security")}
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {translate("profilePage.currentPassword")}
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    className="w-full px-4 pr-12 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    value={passwordData.currentPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        currentPassword: e.target.value,
                      })
                    }
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {translate("profilePage.newPassword")}
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      className="w-full px-4 pr-12 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={passwordData.newPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          newPassword: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {translate("profilePage.confirmNewPassword")}
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      className="w-full px-4 pr-12 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      value={passwordData.confirmPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          confirmPassword: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={isResettingPassword}
                  onClick={handlePasswordSubmit}
                  className="px-6 py-2 bg-slate-100 text-slate-900 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all uppercase tracking-widest disabled:opacity-50"
                >
                  {isResettingPassword ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    translate("profilePage.updatePassword")
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
