import React, { useState } from "react";
import {
  Search,
  Filter,
  MapPin,
  Mail,
  Phone,
  Trash2,
  Edit2,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { UserRole } from "../types";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useI18n } from "../i18n";
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useExportUsersCsvMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} from "../redux/features/members/membersApi";
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User as ApiUser,
} from "../redux/features/members/membersTypes";

const PAGE_SIZE = 10;
const VALID_MEMBER_ROLES = [
  UserRole.ADMIN,
  UserRole.MODERATOR,
  UserRole.MEMBRE,
] as const;

const roleLabelKeys: Record<string, string> = {
  [UserRole.ADMIN]: "memberDirectory.roleAdmin",
  [UserRole.MODERATOR]: "memberDirectory.roleModerator",
  [UserRole.MEMBRE]: "memberDirectory.roleMember",
};

type ToastState = {
  type: "success" | "error";
  message: string;
};

type MemberFormData = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  mobile: string;
  city: string;
  society: string;
  department: string;
  address: string;
  role: string;
  status: string;
  is_payment_validated: boolean;
  avatar: File | null;
};

const emptyMemberForm: MemberFormData = {
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  phone: "",
  mobile: "",
  city: "",
  society: "",
  department: "",
  address: "",
  role: UserRole.MEMBRE,
  status: "active",
  is_payment_validated: true,
  avatar: null,
};

const formatRole = (
  role: string | null | undefined,
  translate: (key: string, params?: Record<string, string | number>) => string,
) => {
  if (!role) return translate("memberDirectory.roleMember");
  return roleLabelKeys[role] ? translate(roleLabelKeys[role]) : role.replace(/_/g, " ");
};

const formatStatus = (
  status: string | null | undefined,
  translate: (key: string, params?: Record<string, string | number>) => string,
) => {
  if (!status) return translate("memberDirectory.unknownStatus");

  const statusKey = `memberDirectory.${status}`;
  const translatedStatus = translate(statusKey);
  return translatedStatus === statusKey ? status.replace(/_/g, " ") : translatedStatus;
};

const getDisplayName = (
  member: ApiUser,
  translate: (key: string, params?: Record<string, string | number>) => string,
) => {
  const fullName = [member.first_name, member.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return fullName || member.email || translate("memberDirectory.unnamedMember");
};

const getInitials = (member: ApiUser) => {
  if (member.initials) return member.initials;

  const initials = [member.first_name, member.last_name]
    .map((part) => part?.[0])
    .filter(Boolean)
    .join("")
    .toUpperCase();

  return initials || member.email?.[0]?.toUpperCase() || "U";
};

const getStatusClassName = (status?: string | null) => {
  if (status === "active") return "bg-emerald-100 text-emerald-700";
  if (status === "pending") return "bg-amber-100 text-amber-700";
  if (status === "suspended") return "bg-red-100 text-red-700";
  return "bg-slate-100 text-slate-600";
};

const trimOrUndefined = (value: string) => {
  const trimmed = value.trim();
  return trimmed || undefined;
};

const downloadFile = (file: Blob, filename: string) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 0);
};

const buildFormData = (member?: ApiUser): MemberFormData => {
  if (!member) return emptyMemberForm;

  return {
    first_name: member.first_name || "",
    last_name: member.last_name || "",
    email: member.email || "",
    password: "",
    phone: member.phone || "",
    mobile: member.mobile || "",
    city: member.city || "",
    society: member.society || "",
    department: member.department || "",
    address: member.address || "",
    role: member.role || UserRole.MEMBRE,
    status: member.status || "active",
    is_payment_validated: member.is_payment_validated,
    avatar: null,
  };
};

export default function MemberDirectory() {
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;
  const { translate } = useI18n();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingMember, setEditingMember] = useState<ApiUser | null>(null);
  const [formData, setFormData] = useState<MemberFormData>(emptyMemberForm);
  const [toast, setToast] = useState<ToastState | null>(null);

  const {
    data: usersData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetUsersQuery({
    archived: false,
    page,
    pageSize: PAGE_SIZE,
    search: search.trim() || undefined,
    role: roleFilter !== "all" ? roleFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  const [createUser, { isLoading: isCreatingMember }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdatingMember }] = useUpdateUserMutation();
  const [deleteUser, { isLoading: isDeletingMember }] = useDeleteUserMutation();
  const [exportUsersCsv, { isLoading: isExportingUsers }] =
    useExportUsersCsvMutation();

  const members = usersData?.results || [];
  const totalMembers = usersData?.total || members.length;
  const totalPages = usersData
    ? Math.max(
        1,
        usersData.total_pages ||
          Math.ceil(usersData.total / (usersData.page_size || PAGE_SIZE)),
      )
    : 1;
  const isSaving = isCreatingMember || isUpdatingMember;

  const notify = (message: string, type: ToastState["type"] = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleOpenModal = (member?: ApiUser) => {
    if (!isAdmin) return;
    setEditingMember(member || null);
    setFormData(buildFormData(member));
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingMember && formData.password.trim().length < 8) {
      notify(translate("memberDirectory.passwordMinError"), "error");
      return;
    }

    try {
      if (editingMember) {
        const body: UpdateUserRequest = {
          first_name: trimOrUndefined(formData.first_name),
          last_name: trimOrUndefined(formData.last_name),
          phone: trimOrUndefined(formData.phone),
          mobile: trimOrUndefined(formData.mobile),
          city: trimOrUndefined(formData.city),
          society: trimOrUndefined(formData.society),
          department: trimOrUndefined(formData.department),
          address: trimOrUndefined(formData.address),
          role: formData.role,
          status: formData.status,
          is_payment_validated: formData.is_payment_validated,
          avatar: formData.avatar,
        };

        await updateUser({ id: editingMember.id, body }).unwrap();
      } else {
        const body: CreateUserRequest &
          Pick<UpdateUserRequest, "city" | "status" | "is_payment_validated"> =
          {
            email: formData.email.trim(),
            password: formData.password,
            first_name: trimOrUndefined(formData.first_name),
            last_name: trimOrUndefined(formData.last_name),
            phone: trimOrUndefined(formData.phone),
            mobile: trimOrUndefined(formData.mobile),
            city: trimOrUndefined(formData.city),
            society: trimOrUndefined(formData.society),
            department: trimOrUndefined(formData.department),
            address: trimOrUndefined(formData.address),
            role: formData.role,
            status: formData.status,
            is_payment_validated: formData.is_payment_validated,
            avatar: formData.avatar,
          };

        await createUser(body).unwrap();
      }

      setIsModalOpen(false);
      setEditingMember(null);
      setFormData(emptyMemberForm);
      notify(
        editingMember
          ? translate("memberDirectory.memberUpdated")
          : translate("memberDirectory.memberCreated"),
      );
    } catch (err) {
      console.error("Failed to save member:", err);
      notify(translate("memberDirectory.saveError"), "error");
    }
  };

  const confirmDelete = (id: string) => {
    if (!isAdmin) return;
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      await deleteUser(deletingId).unwrap();
      setDeletingId(null);
      setIsConfirmOpen(false);
      notify(translate("memberDirectory.memberDeleted"));
    } catch (err) {
      console.error("Failed to delete member:", err);
      notify(translate("memberDirectory.deleteError"), "error");
    }
  };

  const handleExportUsers = async () => {
    try {
      const response = await exportUsersCsv().unwrap();
      downloadFile(response.file, response.filename);
      notify(translate("memberDirectory.membersExported"));
    } catch (err) {
      console.error("Failed to export members:", err);
      notify(translate("memberDirectory.exportError"), "error");
    }
  };

  return (
    <div className="p-8 space-y-8">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 font-bold ${
              toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
            {translate("memberDirectory.title")}
          </h2>
          <p className="text-slate-500 mt-4 text-sm">
            {translate("memberDirectory.description")}
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleExportUsers}
              disabled={isExportingUsers}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-white text-slate-900 border border-slate-200 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isExportingUsers ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              {translate("memberDirectory.exportCsv")}
            </button>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95"
            >
              <UserPlus className="w-5 h-5" />
              {translate("memberDirectory.addMember")}
            </button>
          </div>
        )}
      </header>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder={translate("memberDirectory.searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all text-sm font-medium"
          >
            <option value="all">{translate("memberDirectory.allRoles")}</option>
            {VALID_MEMBER_ROLES.map((role) => (
              <option key={role} value={role}>
                {formatRole(role, translate)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all text-sm font-medium"
          >
            <option value="all">{translate("memberDirectory.allStatuses")}</option>
            <option value="active">{translate("memberDirectory.active")}</option>
            <option value="pending">{translate("memberDirectory.pending")}</option>
            <option value="suspended">{translate("memberDirectory.suspended")}</option>
          </select>
          <button className="p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors">
            <Filter className="w-5 h-5 text-slate-600" />
          </button>
        </div>
      </div>

      {isError && (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-red-200">
          <AlertCircle className="w-10 h-10 mx-auto text-red-500 mb-3" />
          <p className="text-slate-600 font-medium">{translate("memberDirectory.loadError")}</p>
          <button
            onClick={() => refetch()}
            className="mt-4 px-5 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            {translate("memberDirectory.retry")}
          </button>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary mb-3" />
          <p className="text-slate-500">{translate("memberDirectory.loading")}</p>
        </div>
      )}

      {!isLoading && !isError && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {members.map((member) => {
                const category =
                  member.membership_category?.name || formatRole(member.role, translate);
                const city =
                  member.city || member.country || translate("memberDirectory.locationNotSet");
                const phone =
                  member.phone || member.mobile || translate("memberDirectory.noPhoneProvided");

                return (
                  <motion.div
                    layout
                    key={member.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-xl font-bold text-slate-900 border-2 border-white shadow-sm ring-1 ring-slate-100 overflow-hidden">
                        {member.avatar_url ? (
                          <img
                            src={member.avatar_url}
                            alt={getDisplayName(member, translate)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getInitials(member)
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold group-hover:text-primary-dark transition-colors truncate">
                          {getDisplayName(member, translate)}
                        </h3>
                        <p className="text-slate-500 text-sm flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{city}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700">
                            {category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getStatusClassName(member.status)}`}
                          >
                            {formatStatus(member.status, translate)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              member.is_payment_validated
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {member.is_payment_validated
                              ? translate("memberDirectory.paymentOk")
                              : translate("memberDirectory.paymentPending")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 space-y-3">
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-600">
                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{phone}</span>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="mt-6 pt-6 border-t border-slate-100 flex gap-2">
                        <button
                          onClick={() => handleOpenModal(member)}
                          className="flex-1 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Edit2 className="w-3 h-3" />
                          {translate("memberDirectory.edit")}
                        </button>
                        <button
                          onClick={() => confirmDelete(member.id)}
                          className="flex-1 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Trash2 className="w-3 h-3" />
                          {translate("memberDirectory.delete")}
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {members.length === 0 && (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
              <p className="text-slate-500">{translate("memberDirectory.empty")}</p>
            </div>
          )}
        </>
      )}

      <footer className="flex items-center justify-between border-t border-slate-100 pt-6">
        <p className="text-sm text-slate-500">
          {translate("memberDirectory.showingMembers", {
            count: members.length,
            total: totalMembers,
          })}
          {isFetching && !isLoading ? translate("memberDirectory.refreshing") : ""}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() =>
              setPage((currentPage) => Math.max(1, currentPage - 1))
            }
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
            disabled={page <= 1 || isFetching}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setPage((currentPage) => currentPage + 1)}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
            disabled={page >= totalPages || isFetching}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </footer>

      {isAdmin && (
        <>
          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={
              editingMember
                ? translate("memberDirectory.editMember")
                : translate("memberDirectory.createMember")
            }
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.firstName")}
                  </label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.first_name}
                    onChange={(e) =>
                      setFormData({ ...formData, first_name: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.lastName")}
                  </label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.last_name}
                    onChange={(e) =>
                      setFormData({ ...formData, last_name: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("memberDirectory.email")}
                </label>
                <input
                  required
                  type="email"
                  disabled={Boolean(editingMember)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
              {!editingMember && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.password")}
                  </label>
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.phone")}
                  </label>
                  <input
                    type="tel"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.mobile")}
                  </label>
                  <input
                    type="tel"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.mobile}
                    onChange={(e) =>
                      setFormData({ ...formData, mobile: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("memberDirectory.city")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.society")}
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.society}
                    onChange={(e) =>
                      setFormData({ ...formData, society: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.department")}
                  </label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("memberDirectory.address")}
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("memberDirectory.profilePhoto")}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-slate-900 hover:file:bg-primary-dark transition-all"
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      avatar: e.target.files ? e.target.files[0] : null,
                    })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.role")}
                  </label>
                  <select
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                  >
                    {VALID_MEMBER_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {formatRole(role, translate)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {translate("memberDirectory.status")}
                  </label>
                  <select
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                  >
                    <option value="active">{translate("memberDirectory.active")}</option>
                    <option value="pending">{translate("memberDirectory.pending")}</option>
                    <option value="suspended">{translate("memberDirectory.suspended")}</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={formData.is_payment_validated}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      is_payment_validated: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-slate-900"
                />
                {translate("memberDirectory.paymentValidated")}
              </label>
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-6 shadow-xl uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingMember
                  ? translate("memberDirectory.saveChanges")
                  : translate("memberDirectory.createMemberSubmit")}
              </button>
            </form>
          </Modal>

          <ConfirmModal
            isOpen={isConfirmOpen}
            onClose={() => setIsConfirmOpen(false)}
            onConfirm={handleDelete}
            title={translate("memberDirectory.deleteMemberTitle")}
            message={translate("memberDirectory.deleteMemberMessage")}
            isLoading={isDeletingMember}
          />
        </>
      )}
    </div>
  );
}
