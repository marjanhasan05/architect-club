import React, { useState } from "react";
import {
  Users,
  Shield,
  Activity,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Edit2,
  FileText,
  Database,
  Calendar as CalendarIcon,
  BookOpen,
  Plus,
  MapPin,
  Eye,
  Upload,
  File as FileIcon,
  PlayCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  X,
  Filter,
  ShieldAlert,
  History,
  MessageSquare as MessageSquareIcon,
  XCircle,
  Paperclip,
  Globe,
  Download,
  Loader2,
} from "lucide-react";
import TiptapEditor from "../components/ui/TiptapEditor";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  eachDayOfInterval,
  parse,
} from "date-fns";
import { motion, AnimatePresence } from "motion/react";
import { useSelector } from "react-redux";
import { ForumPermissionRole, UserRole } from "../types";
import { Navigate } from "react-router-dom";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";
import { RootState } from "../redux/store";
import {
  useGetUsersQuery,
  useDeleteUserMutation,
  useCreateUserMutation,
  useUpdateUserMutation,
  useGetUserByIdQuery,
  useValidateUserMutation,
  useExportUsersCsvMutation,
} from "../redux/features/members/membersApi";
import {
  useGetModerationQueueQuery,
  useGetModerationLogsQuery,
  useModeratePostMutation,
} from "../redux/features/moderation/moderationApi";
import {
  useGetForumsQuery,
  useCreateForumMutation,
  useDeleteForumMutation,
  useUpdateForumMutation,
  useGetForumQuery,
  useSetForumPermissionMutation,
  useGetForumPermissionsQuery,
} from "../redux/features/forum/forumApi";
import {
  useGetArticlesQuery,
  useDeleteArticleMutation,
  useCreateArticleMutation,
  useGetArticleCategoriesQuery,
  useGetArticleByIdQuery,
  useUpdateArticleMutation,
  usePublishArticleMutation,
  useUploadFileMutation,
  useDeleteFileMutation,
} from "../redux/features/articles/articlesApi";
import {
  useGetEventsQuery,
  useDeleteEventMutation,
  useCreateEventMutation,
  useGetEventByIdQuery,
  useUpdateEventMutation,
} from "../redux/features/events/eventsApi";
import {
  useGetAllTrainingsQuery,
  useDeleteTrainingMutation,
  useCreateTrainingMutation,
  useUpdateTrainingMutation,
  useGetTrainingByIdQuery,
  buildTrainingFormData,
} from "../redux/features/trainings/trainingsApi";
import { TrainingRequest } from "../redux/features/trainings/trainingTypes";
import { useGetActivityLogsQuery } from "../redux/features/admin/adminApi";
import { useI18n } from "../i18n";

// --- DATA TYPES ---

interface Member {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: "active" | "pending" | "suspended";
  is_payment_validated: boolean;
  joinedDate: string;
}

interface ForumEntity {
  id: string;
  name: string;
  author_name: string | null;
  type: "general" | "professionnel" | "commission";
  topics: number;
  posts: number;
  status: "active" | "archived";
}

interface ArticleEntity {
  id: string;
  title: string;
  author: string;
  category: string;
  date: string;
  status: "published" | "draft";
}

interface EventEntity {
  id: string;
  title: string;
  date: string;
  end_date?: string;
  location: string;
  type: string;
  status: "upcoming" | "completed" | "cancelled";
}

interface TrainingEntity {
  id: string;
  title: string;
  instructor: string;
  category: string;
  status: "open" | "full" | "completed";
  attendees: number;
  max_attendees: number;
}

type AdminTab =
  | "members"
  | "forums"
  | "articles"
  | "events"
  | "trainings"
  | "moderation";

const VALID_MEMBER_ROLES = [
  UserRole.ADMIN,
  UserRole.MODERATOR,
  UserRole.MEMBRE,
] as const;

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

export default function AdminPanel() {
  const MEMBERS_PAGE_SIZE = 10;
  const ARTICLES_PAGE_SIZE = 20;
  const MODERATION_QUEUE_PAGE_SIZE = 20;
  const MODERATION_LOGS_PAGE_SIZE = 20;
  const { user } = useSelector((state: RootState) => state.auth);
  const { translate, localeCode, dateLocale } = useI18n();

  if (user?.role !== UserRole.ADMIN) {
    return <Navigate to="/dashboard" replace />;
  }

  // --- COMPONENT STATE ---
  const [activeTab, setActiveTab] = useState<AdminTab>("members");
  const [searchTerm, setSearchTerm] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState("all");
  const [memberRoleFilter, setMemberRoleFilter] = useState("all");
  const [memberPage, setMemberPage] = useState(1);
  const [articlePage, setArticlePage] = useState(1);
  const [moderationQueuePage, setModerationQueuePage] = useState(1);
  const [moderationLogsPage, setModerationLogsPage] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);

  const getTabLabel = (tab: AdminTab) => translate(`adminPanelPage.tabs.${tab}`);

  const getRoleLabel = (role?: string | null) => {
    if (!role) return translate("adminPanelPage.fallbacks.member");

    switch (role) {
      case UserRole.ADMIN:
      case "admin":
        return translate("adminPanelPage.roles.admin");
      case UserRole.MODERATOR:
      case "moderator":
        return translate("adminPanelPage.roles.moderator");
      case UserRole.MEMBRE:
      case "membre":
        return translate("adminPanelPage.roles.member");
      default:
        return role.replace(/_/g, " ");
    }
  };

  const getMemberStatusLabel = (status?: string | null) => {
    switch (status) {
      case "active":
        return translate("adminPanelPage.memberStatuses.active");
      case "pending":
        return translate("adminPanelPage.memberStatuses.pending");
      case "suspended":
        return translate("adminPanelPage.memberStatuses.suspended");
      default:
        return status || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getForumTypeLabel = (forumType?: string | null) => {
    switch (forumType) {
      case "general":
        return translate("adminPanelPage.forumTypes.general");
      case "professional":
      case "professionnel":
        return translate("adminPanelPage.forumTypes.professional");
      case "commission":
        return translate("adminPanelPage.forumTypes.commission");
      default:
        return forumType || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getArticleStatusLabel = (status?: string | null) => {
    switch (status) {
      case "published":
        return translate("adminPanelPage.articleStatuses.published");
      case "draft":
        return translate("adminPanelPage.articleStatuses.draft");
      default:
        return status || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getEventTypeLabel = (eventType?: string | null) => {
    switch (eventType) {
      case "general":
        return translate("adminPanelPage.eventTypes.general");
      case "training":
        return translate("adminPanelPage.eventTypes.training");
      case "commission":
        return translate("adminPanelPage.eventTypes.commission");
      case "board":
        return translate("adminPanelPage.eventTypes.board");
      default:
        return eventType || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getEventStatusLabel = (status?: string | null) => {
    switch (status) {
      case "upcoming":
        return translate("adminPanelPage.eventStatuses.upcoming");
      case "completed":
        return translate("adminPanelPage.eventStatuses.completed");
      case "cancelled":
        return translate("adminPanelPage.eventStatuses.cancelled");
      default:
        return status || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getTrainingFormatLabel = (trainingFormat?: string | null) => {
    switch (trainingFormat) {
      case "online":
        return translate("adminPanelPage.trainingFormats.online");
      case "in_person":
        return translate("adminPanelPage.trainingFormats.inPerson");
      case "hybrid":
        return translate("adminPanelPage.trainingFormats.hybrid");
      default:
        return trainingFormat || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getTrainingStatusLabel = (status?: string | null) => {
    switch (status) {
      case "open":
        return translate("adminPanelPage.trainingStatuses.open");
      case "full":
        return translate("adminPanelPage.trainingStatuses.full");
      case "completed":
        return translate("adminPanelPage.trainingStatuses.completed");
      case "cancelled":
        return translate("adminPanelPage.trainingStatuses.cancelled");
      default:
        return status || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getModerationStatusLabel = (status?: string | null) => {
    switch (status) {
      case "flagged":
        return translate("adminPanelPage.moderationStatuses.flagged");
      case "pending":
        return translate("adminPanelPage.moderationStatuses.pending");
      default:
        return status || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const getModerationActionLabel = (action?: string | null) => {
    switch (action) {
      case "approve":
        return translate("adminPanelPage.moderationActions.approve");
      case "reject":
        return translate("adminPanelPage.moderationActions.reject");
      default:
        return action || translate("adminPanelPage.fallbacks.notAvailable");
    }
  };

  const formatLocalizedDate = (value?: string | Date | null, token = "PPP") => {
    if (!value) return translate("adminPanelPage.fallbacks.notAvailable");

    try {
      const date = value instanceof Date ? value : new Date(value);

      if (Number.isNaN(date.getTime())) {
        return String(value);
      }

      return format(date, token, { locale: dateLocale });
    } catch {
      return String(value);
    }
  };

  const formatLocalizedDateTime = (value?: string | null) => {
    if (!value) return translate("adminPanelPage.fallbacks.notAvailable");

    try {
      return new Date(value).toLocaleDateString(localeCode);
    } catch {
      return value;
    }
  };

  // Entities state
  const {
    data: usersData,
    isLoading: isLoadingUsers,
    isFetching: isFetchingUsers,
  } = useGetUsersQuery({
    archived: false,
    page: memberPage,
    pageSize: MEMBERS_PAGE_SIZE,
    search: searchTerm.trim() || undefined,
    role: memberRoleFilter !== "all" ? memberRoleFilter : undefined,
    status: memberStatusFilter !== "all" ? memberStatusFilter : undefined,
  });
  const { data: forumsData } = useGetForumsQuery();
  const {
    data: articlesData,
    isLoading: isLoadingArticles,
    isFetching: isFetchingArticles,
  } = useGetArticlesQuery({
    page: articlePage,
    pageSize: ARTICLES_PAGE_SIZE,
  });
  const { data: eventsData } = useGetEventsQuery();
  const { data: trainingsData } = useGetAllTrainingsQuery();
  const {
    data: moderationQueueData,
    isLoading: isLoadingModeration,
    isFetching: isFetchingModerationQueue,
  } = useGetModerationQueueQuery({
    page: moderationQueuePage,
    pageSize: MODERATION_QUEUE_PAGE_SIZE,
  });
  const {
    data: moderationLogsData,
    isLoading: isLoadingModerationLogs,
    isFetching: isFetchingModerationLogs,
  } = useGetModerationLogsQuery({
    page: moderationLogsPage,
    pageSize: MODERATION_LOGS_PAGE_SIZE,
  });

  // Moderation state
  const [modSubTab, setModSubTab] = useState<"queue" | "logs">("queue");
  const [pendingModAction, setPendingModAction] = useState<{
    id: string;
    type: "approve" | "reject";
  } | null>(null);
  const [isModConfirmOpen, setIsModConfirmOpen] = useState(false);

  // Mutations
  const [deleteUser, { isLoading: isDeletingUser }] = useDeleteUserMutation();
  const [validateUser, { isLoading: isValidatingUser }] =
    useValidateUserMutation();
  const [exportUsersCsv, { isLoading: isExportingUsers }] =
    useExportUsersCsvMutation();

  const [moderatePost, { isLoading: isModerating }] = useModeratePostMutation();

  const handleModerateAction = async (
    id: string,
    action: "approve" | "reject",
  ) => {
    try {
      await moderatePost({ postId: id, body: { action } }).unwrap();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setIsModConfirmOpen(false);
      setPendingModAction(null);
    } catch (err) {
      console.error("Failed to moderate post:", err);
    }
  };

  const confirmModAction = (id: string, type: "approve" | "reject") => {
    if (type === "reject") {
      setPendingModAction({ id, type });
      setIsModConfirmOpen(true);
    } else {
      handleModerateAction(id, "approve");
    }
  };

  const handleValidateUser = async (id: string) => {
    try {
      await validateUser(id).unwrap();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to validate user:", err);
    }
  };
  const [createUser, { isLoading: isCreatingMember }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdatingMember }] = useUpdateUserMutation();

  const [deleteArticle, { isLoading: isDeletingArticle }] =
    useDeleteArticleMutation();
  const [createArticle, { isLoading: isCreatingArticle }] =
    useCreateArticleMutation();
  const [updateArticle, { isLoading: isUpdatingArticle }] =
    useUpdateArticleMutation();
  const [publishArticle, { isLoading: isPublishingArticle }] =
    usePublishArticleMutation();
  const [uploadFile] = useUploadFileMutation();
  const [deleteFile] = useDeleteFileMutation();

  const [deleteEvent, { isLoading: isDeletingEvent }] =
    useDeleteEventMutation();
  const [createEvent, { isLoading: isCreatingEvent }] =
    useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdatingEvent }] =
    useUpdateEventMutation();

  const [deleteTraining, { isLoading: isDeletingTraining }] =
    useDeleteTrainingMutation();
  const [createTraining, { isLoading: isCreatingTraining }] =
    useCreateTrainingMutation();
  const [updateTraining, { isLoading: isUpdatingTraining }] =
    useUpdateTrainingMutation();

  const [createForum, { isLoading: isCreatingForum }] =
    useCreateForumMutation();
  const [updateForum, { isLoading: isUpdatingForum }] =
    useUpdateForumMutation();
  const [deleteForum, { isLoading: isDeletingForum }] =
    useDeleteForumMutation();
  const [setForumPermission, { isLoading: isSettingPermission }] =
    useSetForumPermissionMutation();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [permissionTab, setPermissionTab] = useState<"view" | "edit">("view");

  // Generic Form State
  const [formData, setFormData] = useState<any>({});
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [removedFileUrls, setRemovedFileUrls] = useState<string[]>([]);

  const handleImageUpload = async (file: File): Promise<string> => {
    try {
      const data = new FormData();
      data.append("file", file);
      const result = await uploadFile(data).unwrap();
      return result.url;
    } catch (error) {
      console.error("Failed to upload image:", error);
      throw error;
    }
  };

  const handleImageRemove = async (url: string) => {
    try {
      if (url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      } else {
        await deleteFile(url).unwrap();
      }
    } catch (error) {
      console.error("Failed to delete image:", error);
    }
  };
  const [permissionData, setPermissionData] = useState<{
    forumIds: string[];
    roles: ForumPermissionRole[];
    canRead: boolean;
    canPost: boolean;
  }>({
    forumIds: [],
    roles: ["membre"],
    canRead: true,
    canPost: true,
  });

  const singleSelectedForumId =
    permissionData.forumIds.length === 1 ? permissionData.forumIds[0] : null;
  const { data: currentPermissions, isLoading: isLoadingCurrentPermissions } =
    useGetForumPermissionsQuery(singleSelectedForumId!, {
      skip: !singleSelectedForumId || !isPermissionModalOpen,
    });

  const { data: articleCategories } = useGetArticleCategoriesQuery();

  // Fetch specific entity data when in edit mode
  const {
    data: forumDetail,
    isLoading: isLoadingForum,
    isError: isErrorForum,
    refetch: refetchForum,
  } = useGetForumQuery(editingItem?.id || viewingId, {
    skip:
      (!isModalOpen && !isDetailsOpen) ||
      activeTab !== "forums" ||
      (!editingItem && !viewingId),
  });
  const {
    data: memberDetail,
    isLoading: isLoadingMember,
    isError: isErrorMember,
    refetch: refetchMember,
  } = useGetUserByIdQuery(editingItem?.id || viewingId, {
    skip:
      (!isModalOpen && !isDetailsOpen) ||
      activeTab !== "members" ||
      (!editingItem && !viewingId),
  });
  const {
    data: articleDetail,
    isLoading: isLoadingArticle,
    isError: isErrorArticle,
    refetch: refetchArticle,
  } = useGetArticleByIdQuery(editingItem?.id || viewingId, {
    skip:
      (!isModalOpen && !isDetailsOpen) ||
      activeTab !== "articles" ||
      (!editingItem && !viewingId),
  });
  const {
    data: eventDetail,
    isLoading: isLoadingEvent,
    isError: isErrorEvent,
    refetch: refetchEvent,
  } = useGetEventByIdQuery(editingItem?.id || viewingId, {
    skip:
      (!isModalOpen && !isDetailsOpen) ||
      activeTab !== "events" ||
      (!editingItem && !viewingId),
  });
  const {
    data: trainingDetail,
    isLoading: isLoadingTraining,
    isError: isErrorTraining,
    refetch: refetchTraining,
  } = useGetTrainingByIdQuery(editingItem?.id || viewingId, {
    skip:
      (!isModalOpen && !isDetailsOpen) ||
      activeTab !== "trainings" ||
      (!editingItem && !viewingId),
  });

  const viewingItem =
    activeTab === "forums"
      ? forumDetail
      : activeTab === "members"
        ? memberDetail
        : activeTab === "articles"
          ? articleDetail
          : activeTab === "events"
            ? eventDetail
            : activeTab === "trainings"
              ? trainingDetail
              : null;
  const detailsItem = viewingItem as any;

  const isDetailsLoading =
    isDetailsOpen &&
    (isLoadingForum ||
      isLoadingMember ||
      isLoadingArticle ||
      isLoadingEvent ||
      isLoadingTraining);
  const isDetailsError =
    isDetailsOpen &&
    (isErrorForum ||
      isErrorMember ||
      isErrorArticle ||
      isErrorEvent ||
      isErrorTraining);

  const handleRetryDetails = () => {
    if (activeTab === "forums") refetchForum();
    else if (activeTab === "members") refetchMember();
    else if (activeTab === "articles") refetchArticle();
    else if (activeTab === "events") refetchEvent();
    else if (activeTab === "trainings") refetchTraining();
  };

  const { data: activityLogs, isLoading: isLoadingLogs } =
    useGetActivityLogsQuery({ page: 1, page_size: 10 });

  const totalMemberPages = usersData?.total_pages
    ? Math.max(1, usersData.total_pages)
    : Math.max(
        1,
        Math.ceil((usersData?.total || 0) / (usersData?.page_size || MEMBERS_PAGE_SIZE)),
      );
  const totalArticlePages = articlesData?.total_pages
    ? Math.max(1, articlesData.total_pages)
    : Math.max(
        1,
        Math.ceil(
          (articlesData?.total || 0) /
            (articlesData?.page_size || ARTICLES_PAGE_SIZE),
        ),
      );
  const totalModerationQueuePages = moderationQueueData?.total_pages
    ? Math.max(1, moderationQueueData.total_pages)
    : Math.max(
        1,
        Math.ceil(
          (moderationQueueData?.total || 0) /
            (moderationQueueData?.page_size || MODERATION_QUEUE_PAGE_SIZE),
        ),
      );
  const totalModerationLogsPages = moderationLogsData?.total_pages
    ? Math.max(1, moderationLogsData.total_pages)
    : Math.max(
        1,
        Math.ceil(
          (moderationLogsData?.total || 0) /
            (moderationLogsData?.page_size || MODERATION_LOGS_PAGE_SIZE),
        ),
      );

  React.useEffect(() => {
    setMemberPage(1);
  }, [searchTerm, memberStatusFilter, memberRoleFilter]);

  React.useEffect(() => {
    setArticlePage(1);
  }, [searchTerm]);

  React.useEffect(() => {
    setModerationQueuePage(1);
    setModerationLogsPage(1);
  }, [modSubTab]);

  // Sync detail data to formData when it arrives
  React.useEffect(() => {
    if (isModalOpen && editingItem) {
      if (activeTab === "forums" && forumDetail) setFormData(forumDetail);
      if (activeTab === "members" && memberDetail) setFormData(memberDetail);
      if (activeTab === "articles" && articleDetail) {
        const normalized = { ...articleDetail };
        if (articleDetail.category?.id) {
          normalized.category_id = articleDetail.category.id;
        }
        setFormData(normalized);
      }
      if (activeTab === "events" && eventDetail) setFormData(eventDetail);
      if (activeTab === "trainings" && trainingDetail)
        setFormData(trainingDetail);
    }
  }, [
    forumDetail,
    memberDetail,
    articleDetail,
    eventDetail,
    trainingDetail,
    isModalOpen,
    editingItem,
    activeTab,
  ]);

  // Generic Form State
  // (Moved up)

  const notifySuccess = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  React.useEffect(() => {
    if (!forumsData?.length) return;

    if (permissionData.forumIds.length === 0) {
      setPermissionData((prev) => ({
        ...prev,
        forumIds: [forumsData[0].id],
      }));
    }
  }, [forumsData, permissionData.forumIds.length]);

  const handleOpenModal = (item?: any) => {
    setSelectedFiles([]);
    setRemovedFileUrls([]);
    setViewingId(null);
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      // Default initial states based on tab
      const defaults: Record<AdminTab, any> = {
        members: {
          first_name: "",
          last_name: "",
          email: "",
          password: "",
          phone: "",
          mobile: "",
          society: "",
          city: "",
          department: "",
          address: "",
          role: UserRole.MEMBRE,
          status: "pending",
          is_payment_validated: false,
          avatar: null,
        },
        forums: {
          name: "",
          author_name: "",
          description: "",
          forum_type: "general",
        },
        articles: {
          title: "",
          author: `${user?.firstName} ${user?.lastName}`,
          category: "Reform",
          status: "draft",
          date: new Date().toLocaleDateString(),
        },
        events: {
          title: "",
          event_type: "general",
          event_date: new Date().toISOString().split("T")[0],
          end_date: new Date().toISOString().split("T")[0],
          event_time: "14:00",
          location: "Zoom",
          description: "",
          max_attendees: 50,
          is_public: false,
          status: "upcoming",
        },
        trainings: {
          title: "",
          description: "",
          format: "online",
          training_date: new Date().toISOString().split("T")[0],
          duration_hours: 7,
          max_attendees: 20,
          status: "open",
        },
        moderation: {},
      };
      setFormData(defaults[activeTab]);
    }
    setIsModalOpen(true);
  };

  const handleOpenDetails = (item: any) => {
    setViewingId(item.id);
    setEditingItem(null);
    setIsDetailsOpen(true);
  };

  const handleOpenPermissionModal = () => {
    if (!forumsData?.length) return;

    setPermissionData((prev) => ({
      ...prev,
      forumIds: prev.forumIds.length > 0 ? prev.forumIds : [forumsData[0].id],
    }));
    setIsPermissionModalOpen(true);
  };

  const confirmDelete = (id: string) => {
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      if (activeTab === "forums") {
        await deleteForum(deletingId).unwrap();
      } else if (activeTab === "members") {
        await deleteUser(deletingId).unwrap();
      } else if (activeTab === "articles") {
        await deleteArticle(deletingId).unwrap();
      } else if (activeTab === "events") {
        await deleteEvent(deletingId).unwrap();
      } else if (activeTab === "trainings") {
        await deleteTraining(deletingId).unwrap();
      }

      setDeletingId(null);
      setIsConfirmOpen(false);
      notifySuccess();
    } catch (err) {
      console.error("Failed to delete entry:", err);
    }
  };

  const handlePublishArticle = async (id: string) => {
    try {
      await publishArticle(id).unwrap();
      notifySuccess();
    } catch (err) {
      console.error("Failed to publish article:", err);
    }
  };

  const handleExportUsers = async () => {
    try {
      const response = await exportUsersCsv().unwrap();
      downloadFile(response.file, response.filename);
      notifySuccess();
    } catch (err) {
      console.error("Failed to export members:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingItem ? editingItem.id : null;

    try {
      if (activeTab === "members") {
        if (editingItem && id) {
          // Diffing logic for members
          const changedData: any = {};
          Object.keys(formData).forEach((key) => {
            if (["id", "created_at", "updated_at", "password"].includes(key))
              return;
            if (formData[key] !== editingItem[key]) {
              changedData[key] = formData[key];
            }
          });

          if (Object.keys(changedData).length > 0) {
            await updateUser({ id, body: changedData }).unwrap();
          }
        } else {
          await createUser(formData).unwrap();
        }
      } else if (activeTab === "forums") {
        if (editingItem) {
          const changedData: any = {};
          const forumFields = [
            "name",
            "author_name",
            "description",
            "forum_type",
          ];
          forumFields.forEach((key) => {
            if (formData[key] !== editingItem[key]) {
              changedData[key] = formData[key];
            }
          });

          if (Object.keys(changedData).length > 0) {
            await updateForum({
              forum_id: id,
              ...changedData,
            }).unwrap();
          }
        } else {
          await createForum({
            name: formData.name,
            author_name: formData.author_name,
            description: formData.description,
            forum_type: formData.forum_type,
          }).unwrap();
        }
      } else if (activeTab === "articles") {
        const articleFormData = new FormData();
        const articleFields = [
          "title",
          "category_id",
          "body",
          "excerpt",
          "youtube_url",
        ];

        articleFields.forEach((key) => {
          if (formData[key] !== undefined && formData[key] !== null) {
            // Only append if it's a new entry OR the field has changed
            if (!editingItem || formData[key] !== editingItem[key]) {
              articleFormData.append(key, formData[key]);
            }
          }
        });

        if (removedFileUrls.length > 0) {
          articleFormData.append("remove_file_urls", removedFileUrls.join(","));
        }

        selectedFiles.forEach((file) => {
          articleFormData.append("files", file);
        });

        if (editingItem && id) {
          // For articles, we need to update the file_urls inside structured_fields
          const currentFileUrls = formData.structured_fields?.file_urls || [];
          const updatedFileUrls = currentFileUrls.filter(
            (url: string) => !removedFileUrls.includes(url),
          );

          const newStructuredFields = {
            ...(formData.structured_fields || {}),
            file_urls: updatedFileUrls,
          };

          articleFormData.append(
            "structured_fields",
            JSON.stringify(newStructuredFields),
          );

          // Also keep the explicit removal field for backend compatibility
          if (removedFileUrls.length > 0) {
            articleFormData.append(
              "remove_file_urls",
              removedFileUrls.join(","),
            );
          }

          await updateArticle({ id, formData: articleFormData }).unwrap();
        } else {
          // For new articles, just stringify structured_fields if it exists
          if (formData.structured_fields) {
            articleFormData.append(
              "structured_fields",
              JSON.stringify(formData.structured_fields),
            );
          }
          await createArticle(articleFormData).unwrap();
        }
      } else if (activeTab === "events") {
        if (editingItem && id) {
          const changedData: any = {};
          Object.keys(formData).forEach((key) => {
            if (
              [
                "id",
                "created_at",
                "updated_at",
                "attendee_count",
                "attendees",
              ].includes(key)
            )
              return;
            if (formData[key] !== editingItem[key]) {
              changedData[key] = formData[key];
            }
          });

          if (Object.keys(changedData).length > 0) {
            await updateEvent({ id, data: changedData }).unwrap();
          }
        } else {
          await createEvent(formData).unwrap();
        }
      } else if (activeTab === "trainings") {
        const requestBody: Partial<TrainingRequest> = {
          title: formData.title,
          description: formData.description,
          format: formData.format,
          training_date: formData.training_date,
          duration_hours: formData.duration_hours,
          max_attendees: formData.max_attendees,
          status: formData.status,
          remove_attachment_urls: removedFileUrls.join(","),
          // Use 'attachments' for creation, 'new_attachments' for updates
          attachments: editingItem ? undefined : selectedFiles,
          new_attachments: editingItem ? selectedFiles : undefined,
        };

        const trainingFormData = buildTrainingFormData(requestBody);

        if (editingItem && id) {
          await updateTraining({ id, formData: trainingFormData }).unwrap();
        } else {
          await createTraining(trainingFormData).unwrap();
        }
      }

      setIsModalOpen(false);
      setFormData({});
      setSelectedFiles([]);
      notifySuccess();
    } catch (err) {
      console.error("Failed to submit entry:", err);
    }
  };

  const handleSetForumPermission = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await setForumPermission({
        forum_id: permissionData.forumIds,
        role: permissionData.roles,
        can_read: permissionData.canRead,
        can_post: permissionData.canPost,
      }).unwrap();

      setIsPermissionModalOpen(false);
      notifySuccess();
    } catch (err) {
      console.error("Failed to save forum permission:", err);
    }
  };

  const tabs: { id: AdminTab; icon: any; label: string; count: number }[] = [
    {
      id: "members",
      icon: Users,
      label: getTabLabel("members"),
      count: usersData?.counts.all || 0,
    },
    {
      id: "forums",
      icon: Database,
      label: getTabLabel("forums"),
      count: forumsData?.length || 0,
    },
    {
      id: "articles",
      icon: FileText,
      label: getTabLabel("articles"),
      count: articlesData?.total || 0,
    },
    {
      id: "events",
      icon: CalendarIcon,
      label: getTabLabel("events"),
      count: eventsData?.length || 0,
    },
    {
      id: "trainings",
      icon: BookOpen,
      label: getTabLabel("trainings"),
      count: trainingsData?.length || 0,
    },
    {
      id: "moderation",
      icon: ShieldAlert,
      label: getTabLabel("moderation"),
      count: moderationQueueData?.total || 0,
    },
  ];

  return (
    <div className="p-8 space-y-8">
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 font-bold"
          >
            <CheckCircle2 className="w-5 h-5" />
            {translate("adminPanelPage.operationSuccessful")}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8 uppercase">
            {translate("adminPanelPage.title")}
          </h2>
          <p className="text-slate-500 mt-6 text-sm italic font-medium uppercase tracking-widest">
            {translate("adminPanelPage.subtitle")}
          </p>
        </div>
        <div className="flex gap-3 ">
          {activeTab === "members" && (
            <button
              onClick={handleExportUsers}
              disabled={isExportingUsers}
              className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isExportingUsers ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <Download className="w-4 h-4 text-primary" />
              )}
              {translate("adminPanelPage.exportCsv")}
            </button>
          )}
          {activeTab === "forums" && (
            <button
              onClick={handleOpenPermissionModal}
              className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            >
              <Shield className="w-4 h-4 text-primary" />
              {translate("adminPanelPage.permission")}
            </button>
          )}
          {/* Create Entry button */}
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg active:scale-95"
          >
            <Plus className="w-4 h-4 text-primary" />
            {translate("adminPanelPage.createEntry")}
          </button>
        </div>
      </header>

      {/* Stats Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`p-6 rounded-2xl border transition-all flex flex-col items-center gap-3 text-center ${
              activeTab === tab.id
                ? "bg-slate-900 text-white border-slate-900 shadow-xl scale-105"
                : "bg-white text-slate-400 border-slate-200 hover:border-primary/50 grayscale hover:grayscale-0"
            }`}
          >
            <tab.icon
              className={`w-6 h-6 ${activeTab === tab.id ? "text-primary" : ""}`}
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest mb-1">
                {tab.label}
              </p>
              <p
                className={`text-xl font-black ${activeTab === tab.id ? "text-white" : "text-slate-900"}`}
              >
                {tab.count}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Main Admin Section */}
      <div className="bg-white rounded-[40px] border border-slate-200 shadow-sm overflow-hidden text-slate-900 min-h-[500px]">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 text-primary-dark rounded-2xl">
              {tabs.find((t) => t.id === activeTab)?.icon &&
                React.createElement(
                  tabs.find((t) => t.id === activeTab)!.icon,
                  { className: "w-6 h-6" },
                )}
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tight">
                {translate("adminPanelPage.managementTitle", {
                  entity: tabs.find((t) => t.id === activeTab)?.label || "",
                })}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                {translate("adminPanelPage.activeDatabaseEntries")}
              </p>
            </div>
          </div>

          {activeTab === "moderation" && (
            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setModSubTab("queue")}
                className={`flex items-center gap-2 px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-all ${
                  modSubTab === "queue"
                    ? "bg-slate-900 text-white shadow-lg"
                    : "text-slate-400 hover:text-slate-900"
                }`}
              >
                <MessageSquareIcon className="w-3 h-3" />
                {translate("adminPanelPage.queueTab", {
                  count: moderationQueueData?.total || 0,
                })}
              </button>
              <button
                onClick={() => setModSubTab("logs")}
                className={`flex items-center gap-2 px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-all ${
                  modSubTab === "logs"
                    ? "bg-slate-900 text-white shadow-lg"
                    : "text-slate-400 hover:text-slate-900"
                }`}
              >
                <History className="w-3 h-3" />
                {translate("adminPanelPage.logs")}
              </button>
            </div>
          )}

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={translate("adminPanelPage.searchPlaceholder", {
                entity: getTabLabel(activeTab).toLowerCase(),
              })}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-primary/10 uppercase tracking-widest"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-slate-400 ">
              <tr>
                {/* DYNAMIC HEADERS */}
                {activeTab === "members" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.nameEmail")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 group">
                          <Filter
                            className={`w-3 h-3 transition-colors ${memberRoleFilter !== "all" ? "text-primary" : "text-slate-300"}`}
                          />
                          <span>{translate("adminPanelPage.table.role")}</span>
                        </div>
                        <select
                          value={memberRoleFilter}
                          onChange={(e) => setMemberRoleFilter(e.target.value)}
                          className="bg-transparent border-none text-[8px] font-black uppercase text-slate-400 focus:ring-0 cursor-pointer p-0 hover:text-primary transition-colors appearance-none"
                        >
                          <option value="all">
                            {translate("adminPanelPage.filters.allRoles")}
                          </option>
                          {VALID_MEMBER_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {getRoleLabel(role)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 group">
                          <Filter
                            className={`w-3 h-3 transition-colors ${memberStatusFilter !== "all" ? "text-primary" : "text-slate-300"}`}
                          />
                          <span>{translate("adminPanelPage.table.status")}</span>
                        </div>
                        <select
                          value={memberStatusFilter}
                          onChange={(e) =>
                            setMemberStatusFilter(e.target.value)
                          }
                          className="bg-transparent border-none text-[8px] font-black uppercase text-slate-400 focus:ring-0 cursor-pointer p-0 hover:text-primary transition-colors appearance-none"
                        >
                          <option value="all">
                            {translate("adminPanelPage.filters.allCount", {
                              count: usersData?.counts.all || 0,
                            })}
                          </option>
                          <option value="active">
                            {translate("adminPanelPage.filters.activeCount", {
                              count: usersData?.counts.active || 0,
                            })}
                          </option>
                          <option value="pending">
                            {translate("adminPanelPage.filters.pendingCount", {
                              count: usersData?.counts.pending || 0,
                            })}
                          </option>
                          <option value="suspended">
                            {translate("adminPanelPage.filters.suspendedCount", {
                              count: usersData?.counts.suspended || 0,
                            })}
                          </option>
                        </select>
                      </div>
                    </th>
                  </>
                )}
                {activeTab === "forums" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.forumName")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.type")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.responsible")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.stats")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.status")}
                    </th>
                  </>
                )}
                {activeTab === "articles" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.articleTitle")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.author")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.category")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.status")}
                    </th>
                  </>
                )}
                {activeTab === "events" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.event")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.date")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.location")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.status")}
                    </th>
                  </>
                )}
                {activeTab === "trainings" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.training")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.instructor")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.capacity")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.status")}
                    </th>
                  </>
                )}
                {activeTab === "moderation" && modSubTab === "queue" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.contentPost")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.author")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.reason")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.submitted")}
                    </th>
                  </>
                )}
                {activeTab === "moderation" && modSubTab === "logs" && (
                  <>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.action")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.targetContent")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.moderator")}
                    </th>
                    <th className="px-8 py-5 text-[10px] font-extrabold uppercase tracking-widest">
                      {translate("adminPanelPage.table.date")}
                    </th>
                  </>
                )}
                <th className="px-8 py-5 text-right text-[10px] font-extrabold uppercase tracking-widest">
                  {translate("adminPanelPage.table.actions")}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-50 italic font-medium">
              <AnimatePresence mode="popLayout">
                {/* RENDER MEMBERS */}
                {activeTab === "members" &&
                  (usersData?.results || []).map((member) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={member.id}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-xs font-black text-primary uppercase overflow-hidden">
                              {member.avatar_url ? (
                                <img
                                  src={member.avatar_url}
                                  alt={translate("adminPanelPage.avatarAlt")}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                member.initials ||
                                (
                                  member.first_name?.[0] ||
                                  "" + member.last_name?.[0] ||
                                  ""
                                ).toUpperCase() ||
                                translate("adminPanelPage.fallbacks.userInitial")
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 not-italic">
                                {member.first_name} {member.last_name}
                              </p>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <span className="text-xs font-black uppercase text-slate-500">
                            {getRoleLabel(member.role)}
                          </span>
                        </td>
                        <td className="px-8 py-5 text-[10px] font-black uppercase">
                          <div className="flex items-center gap-3">
                            <span
                              className={
                                member.status === "active"
                                  ? "text-emerald-600"
                                  : member.status === "pending"
                                    ? "text-amber-500"
                                    : "text-red-500"
                              }
                            >
                              {getMemberStatusLabel(member.status)}
                            </span>
                            {member.status === "pending" && (
                              <button
                                onClick={() => handleValidateUser(member.id)}
                                disabled={isValidatingUser}
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all duration-300 disabled:opacity-50 group/approve"
                                title={translate("adminPanelPage.approveMember")}
                              >
                                {isValidatingUser ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <Actions
                            onView={() => handleOpenDetails(member)}
                            onEdit={() => handleOpenModal(member)}
                            onDelete={() => confirmDelete(member.id)}
                          />
                        </td>
                      </motion.tr>
                    ))}

                {/* RENDER FORUMS */}
                {activeTab === "forums" &&
                  (forumsData || [])
                    .filter((f) =>
                      f.name.toLowerCase().includes(searchTerm.toLowerCase()),
                    )
                    .map((forum) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={forum.id}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5 font-bold not-italic">
                          {forum.name}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black">
                          {getForumTypeLabel(forum.forum_type)}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-500 font-bold">
                          {forum.author_name ||
                            translate("adminPanelPage.fallbacks.notAvailable")}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase text-slate-400">
                          {translate("adminPanelPage.forumStats", {
                            topics: forum.topic_count,
                            posts: forum.post_count,
                          })}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black text-blue-600">
                          {translate("adminPanelPage.memberStatuses.active")}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <Actions
                            onView={() => handleOpenDetails(forum)}
                            onEdit={() => handleOpenModal(forum)}
                            onDelete={() => confirmDelete(forum.id)}
                          />
                        </td>
                      </motion.tr>
                    ))}

                {/* RENDER ARTICLES */}
                {activeTab === "articles" &&
                  (articlesData?.results || [])
                    .filter((a) =>
                      a.title.toLowerCase().includes(searchTerm.toLowerCase()),
                    )
                    .map((article) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={article.id}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5 font-bold not-italic max-w-xs truncate">
                          {article.title}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-500">
                          {article.structured_fields?.author ||
                            translate("adminPanelPage.fallbacks.defaultAuthor")}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black text-primary-dark">
                          {article.category?.name ||
                            translate("adminPanelPage.fallbacks.articleCategory")}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black">
                          {article.status === "published" ? (
                            <span className="text-emerald-600">
                              {getArticleStatusLabel(article.status)}
                            </span>
                          ) : (
                            <span className="text-amber-600">
                              {getArticleStatusLabel(article.status)}
                            </span>
                          )}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <Actions
                            onView={() => handleOpenDetails(article)}
                            onEdit={() => handleOpenModal(article)}
                            onDelete={() => confirmDelete(article.id)}
                            onPublish={
                              article.status !== "published"
                                ? () => handlePublishArticle(article.id)
                                : undefined
                            }
                          />
                        </td>
                      </motion.tr>
                    ))}

                {/* RENDER EVENTS */}
                {activeTab === "events" &&
                  (eventsData || [])
                    .filter((e) =>
                      e.title.toLowerCase().includes(searchTerm.toLowerCase()),
                    )
                    .map((event) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={event.id}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5 font-bold not-italic">
                          {event.title}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-500">
                          {event.end_date && event.end_date !== event.event_date
                            ? `${formatLocalizedDate(event.event_date)} - ${formatLocalizedDate(event.end_date)}`
                            : formatLocalizedDate(event.event_date)}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-400">
                          <MapPin className="w-3 h-3 inline mr-1" />{" "}
                          {event.location}
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black text-amber-600">
                          {"status" in event
                            ? getEventStatusLabel(event.status as string)
                            : translate("adminPanelPage.eventStatuses.upcoming")}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <Actions
                            onView={() => handleOpenDetails(event)}
                            onEdit={() => handleOpenModal(event)}
                            onDelete={() => confirmDelete(event.id)}
                          />
                        </td>
                      </motion.tr>
                    ))}

                {/* RENDER TRAININGS */}
                {activeTab === "trainings" &&
                  (trainingsData || [])
                    .filter((t) =>
                      t.title.toLowerCase().includes(searchTerm.toLowerCase()),
                    )
                    .map((training) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={training.id}
                        className="hover:bg-slate-50/50 transition-colors group"
                      >
                        <td className="px-8 py-5 font-bold not-italic">
                          {training.title}
                        </td>
                        <td className="px-8 py-5 text-xs text-slate-500">
                          {`${training.created_by.first_name} ${training.created_by.last_name}`.trim() ||
                            translate("adminPanelPage.fallbacks.defaultAuthor")}
                        </td>
                        <td className="px-8 py-5">
                          <div className="w-full max-w-[100px] bg-slate-100 rounded-full h-1 relative overflow-hidden">
                            <div
                              className="absolute left-0 top-0 h-full bg-primary"
                              style={{
                                width: `${(training.attendee_count / training.max_attendees) * 100}%`,
                              }}
                            />
                          </div>
                          <p className="text-[9px] font-black uppercase text-slate-400 mt-1">
                            {training.attendee_count} / {training.max_attendees}
                          </p>
                        </td>
                        <td className="px-8 py-5 text-[10px] uppercase font-black text-emerald-600">
                          {getTrainingStatusLabel(training.status)}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <Actions
                            onView={() => handleOpenDetails(training)}
                            onEdit={() => handleOpenModal(training)}
                            onDelete={() => confirmDelete(training.id)}
                          />
                        </td>
                      </motion.tr>
                    ))}

                {/* RENDER MODERATION QUEUE */}
                {activeTab === "moderation" &&
                  modSubTab === "queue" &&
                  (moderationQueueData?.results || []).map((item) => (
                    <motion.tr
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={item.id}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="px-8 py-5">
                        <div className="flex flex-col gap-1 max-w-md">
                          <p className="text-sm font-bold text-slate-900 not-italic">
                            {item.topic?.title ||
                              translate("adminPanelPage.fallbacks.forumPost")}
                          </p>
                          <p className="text-[10px] text-slate-500 line-clamp-2 italic leading-relaxed">
                            "{item.content}"
                          </p>
                          {(item.attachment?.length > 0 ||
                            item.attachments?.length > 0) && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {(item.attachment || item.attachments).map(
                                (url: string, idx: number) => (
                                  <div
                                    key={idx}
                                    className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded text-[8px] font-bold text-slate-500"
                                  >
                                    <Paperclip className="w-2.5 h-2.5 text-primary" />
                                    {translate("adminPanelPage.attachment", {
                                      count: idx + 1,
                                    })}
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-900 not-italic">
                          {item.author?.first_name} {item.author?.last_name}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <span
                          className={`text-[10px] font-black uppercase ${item.moderation_status === "flagged" ? "text-red-500" : "text-amber-500"}`}
                        >
                          {getModerationStatusLabel(item.moderation_status)}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-400">
                          {formatLocalizedDateTime(item.created_at)}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => confirmModAction(item.id, "approve")}
                            className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                            title={translate("adminPanelPage.moderationActions.approve")}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => confirmModAction(item.id, "reject")}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all shadow-sm"
                            title={translate("adminPanelPage.moderationActions.reject")}
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}

                {/* RENDER MODERATION LOGS */}
                {activeTab === "moderation" &&
                  modSubTab === "logs" &&
                  (moderationLogsData?.results || []).map((log) => (
                    <motion.tr
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={log.id}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="px-8 py-5">
                        <span
                          className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest ${log.action === "approve" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
                        >
                          {getModerationActionLabel(log.action)}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-xs text-slate-600 italic line-clamp-1 max-w-xs">
                          "{log.post?.content}"
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-900 not-italic">
                          {log.moderator?.first_name} {log.moderator?.last_name}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-slate-400">
                          {formatLocalizedDateTime(log.acted_at)}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right">
                        {/* No actions for logs */}
                      </td>
                    </motion.tr>
                  ))}
              </AnimatePresence>
            </tbody>
          </table>

          {activeTab === "members" && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {translate("adminPanelPage.pagination.showingMembers", {
                  count: usersData?.results.length || 0,
                  total: usersData?.total || 0,
                })}
                {isFetchingUsers && !isLoadingUsers
                  ? translate("adminPanelPage.pagination.refreshing")
                  : ""}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {translate("adminPanelPage.pagination.pageOf", {
                    current: memberPage,
                    total: totalMemberPages,
                  })}
                </span>
                <button
                  onClick={() =>
                    setMemberPage((currentPage) => Math.max(1, currentPage - 1))
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={memberPage <= 1 || isFetchingUsers}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setMemberPage((currentPage) =>
                      Math.min(totalMemberPages, currentPage + 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={memberPage >= totalMemberPages || isFetchingUsers}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === "articles" && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {translate("adminPanelPage.pagination.showingArticles", {
                  count: articlesData?.results.length || 0,
                  total: articlesData?.total || 0,
                })}
                {isFetchingArticles && !isLoadingArticles
                  ? translate("adminPanelPage.pagination.refreshing")
                  : ""}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {translate("adminPanelPage.pagination.pageOf", {
                    current: articlePage,
                    total: totalArticlePages,
                  })}
                </span>
                <button
                  onClick={() =>
                    setArticlePage((currentPage) =>
                      Math.max(1, currentPage - 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={articlePage <= 1 || isFetchingArticles}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setArticlePage((currentPage) =>
                      Math.min(totalArticlePages, currentPage + 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={
                    articlePage >= totalArticlePages || isFetchingArticles
                  }
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === "moderation" && modSubTab === "queue" && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {translate("adminPanelPage.pagination.showingQueue", {
                  count: moderationQueueData?.results.length || 0,
                  total: moderationQueueData?.total || 0,
                })}
                {isFetchingModerationQueue && !isLoadingModeration
                  ? translate("adminPanelPage.pagination.refreshing")
                  : ""}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {translate("adminPanelPage.pagination.pageOf", {
                    current: moderationQueuePage,
                    total: totalModerationQueuePages,
                  })}
                </span>
                <button
                  onClick={() =>
                    setModerationQueuePage((currentPage) =>
                      Math.max(1, currentPage - 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={moderationQueuePage <= 1 || isFetchingModerationQueue}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setModerationQueuePage((currentPage) =>
                      Math.min(totalModerationQueuePages, currentPage + 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={
                    moderationQueuePage >= totalModerationQueuePages ||
                    isFetchingModerationQueue
                  }
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeTab === "moderation" && modSubTab === "logs" && (
            <div className="flex flex-col gap-4 border-t border-slate-100 px-8 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {translate("adminPanelPage.pagination.showingLogs", {
                  count: moderationLogsData?.results.length || 0,
                  total: moderationLogsData?.total || 0,
                })}
                {isFetchingModerationLogs && !isLoadingModerationLogs
                  ? translate("adminPanelPage.pagination.refreshing")
                  : ""}
              </p>
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {translate("adminPanelPage.pagination.pageOf", {
                    current: moderationLogsPage,
                    total: totalModerationLogsPages,
                  })}
                </span>
                <button
                  onClick={() =>
                    setModerationLogsPage((currentPage) =>
                      Math.max(1, currentPage - 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={moderationLogsPage <= 1 || isFetchingModerationLogs}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setModerationLogsPage((currentPage) =>
                      Math.min(totalModerationLogsPages, currentPage + 1),
                    )
                  }
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                  disabled={
                    moderationLogsPage >= totalModerationLogsPages ||
                    isFetchingModerationLogs
                  }
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {((activeTab === "moderation" &&
            modSubTab === "queue" &&
            (!moderationQueueData?.results ||
              moderationQueueData.results.length === 0)) ||
            (activeTab === "moderation" &&
              modSubTab === "logs" &&
              (!moderationLogsData?.results ||
                moderationLogsData.results.length === 0))) && (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8 text-slate-200" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 uppercase tracking-tight">
                {translate("adminPanelPage.allCaughtUp")}
              </h4>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest max-w-xs mt-2">
                {modSubTab === "queue"
                  ? translate("adminPanelPage.emptyQueue")
                  : translate("adminPanelPage.emptyLogs")}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Security & Activity Logs (REMAINING) md:grid-cols-2 */}
      <div className="grid grid-cols-1  gap-8">
        {/* <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm text-slate-900">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2 uppercase">
            <Shield className="w-6 h-6 text-primary-dark" />
            Security Matrix
          </h3>
          <div className="space-y-4">
            {[
              { label: "System Lockdown", value: "None", enabled: false },
              { label: "Global Write Access", value: "Auth", enabled: true },
              {
                label: "Audit Trail Recording",
                value: "Active",
                enabled: true,
              },
              { label: "Identity Protection", value: "Max", enabled: true },
            ].map((row) => (
              <div
                key={row.label}
                className="flex justify-between items-center py-4 border-b border-slate-50"
              >
                <div>
                  <p className="text-sm font-black uppercase tracking-tight">
                    {row.label}
                  </p>
                  <p className="text-[10px] text-slate-400 underline decoration-primary font-bold mt-1 tracking-widest uppercase">
                    Encryption: {row.value}
                  </p>
                </div>
                <button
                  className={`w-12 h-6 rounded-full transition-all relative ${row.enabled ? "bg-primary" : "bg-slate-200"}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg transition-all ${row.enabled ? "left-7" : "left-1"}`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div> */}
        <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl -mr-20 -mt-20" />
          <h3 className="text-xl font-black mb-6 flex items-center gap-2 uppercase relative">
            <Activity className="w-6 h-6 text-primary" />
            {translate("adminPanelPage.nexusLogs")}
          </h3>
          <div className="space-y-3 font-mono text-[9px] relative min-h-[150px]">
            {isLoadingLogs ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-10 bg-white/5 animate-pulse rounded-xl"
                  />
                ))}
              </div>
            ) : activityLogs?.results.length ? (
              activityLogs.results.map((log) => (
                <div
                  key={log.id}
                  className="flex gap-4 p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors cursor-crosshair group"
                >
                    <span className="text-primary font-black uppercase whitespace-nowrap">
                    {format(new Date(log.created_at), "HH:mm:ss", {
                      locale: dateLocale,
                    })}
                  </span>
                  <div className="flex-1">
                    <span className="text-slate-300 font-bold tracking-widest uppercase block mb-1">
                      {log.action_type}: {log.target_type} (
                      {log.target_id.slice(0, 8)}...)
                    </span>
                    <p className="text-slate-500 font-medium normal-case group-hover:text-slate-300 transition-colors">
                      {log.description ||
                        translate("adminPanelPage.activityFallback", {
                          actor: `${log.actor.first_name} ${log.actor.last_name}`.trim(),
                          action: log.action_type.toLowerCase(),
                          target: log.target_type.toLowerCase(),
                        })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-slate-500 uppercase tracking-widest">
                <Shield className="w-8 h-8 opacity-20 mb-3" />
                {translate("adminPanelPage.noActivitiesRecorded")}
              </div>
            )}
          </div>
          <button className="w-full mt-8 py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-white hover:bg-primary/20 hover:border-primary/50 transition-all">
            {translate("adminPanelPage.terminalDetailedAccess")}
          </button>
        </div>
      </div>

      {/* COMPREHENSIVE MODAL FOR ALL ENTITIES */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingItem
            ? translate("adminPanelPage.modal.editTitle", {
                entity: tabs.find((t) => t.id === activeTab)?.label || "",
              })
            : translate("adminPanelPage.modal.createTitle", {
                entity: tabs.find((t) => t.id === activeTab)?.label || "",
              })
        }
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5 text-left">
          {/* MEMBER FORM */}
          {activeTab === "members" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label={translate("adminPanelPage.form.firstName")}
                  value={formData.first_name || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, first_name: val })
                  }
                />
                <FormField
                  label={translate("adminPanelPage.form.lastName")}
                  value={formData.last_name || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, last_name: val })
                  }
                />
              </div>
              <FormField
                label={translate("adminPanelPage.form.email")}
                type="email"
                autoComplete="off"
                value={formData.email || ""}
                onChange={(val) => setFormData({ ...formData, email: val })}
              />
              {!editingItem && (
                <FormField
                  label={translate("adminPanelPage.form.password")}
                  type="password"
                  autoComplete="new-password"
                  value={formData.password || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, password: val })
                  }
                  minLength={8}
                />
              )}
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label={translate("adminPanelPage.form.phoneOptional")}
                  value={formData.phone || ""}
                  onChange={(val) => setFormData({ ...formData, phone: val })}
                  required={false}
                />
                <FormField
                  label={translate("adminPanelPage.form.mobileOptional")}
                  value={formData.mobile || ""}
                  onChange={(val) => setFormData({ ...formData, mobile: val })}
                  required={false}
                />
              </div>
              <FormField
                label={translate("adminPanelPage.form.city")}
                value={formData.city || ""}
                onChange={(val) => setFormData({ ...formData, city: val })}
                required={false}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label={translate("adminPanelPage.form.society")}
                  value={formData.society || ""}
                  onChange={(val) => setFormData({ ...formData, society: val })}
                  required={false}
                />
                <FormField
                  label={translate("adminPanelPage.form.department")}
                  value={formData.department || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, department: val })
                  }
                  required={false}
                />
              </div>
              <FormField
                label={translate("adminPanelPage.form.address")}
                value={formData.address || ""}
                onChange={(val) => setFormData({ ...formData, address: val })}
                required={false}
              />
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.profilePhoto")}
                </label>
                <div className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl hover:bg-white transition-all">
                  <input
                    type="file"
                    accept="image/*"
                    className="flex-1 text-xs font-bold text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-slate-900 hover:file:bg-primary-dark transition-all"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        avatar: e.target.files ? e.target.files[0] : null,
                      })
                    }
                  />
                  {(formData.avatar_url || formData.avatar) && (
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-white">
                      <img
                        src={
                          formData.avatar
                            ? URL.createObjectURL(formData.avatar)
                            : formData.avatar_url
                        }
                        alt={translate("adminPanelPage.previewAlt")}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label={translate("adminPanelPage.form.role")}
                  options={VALID_MEMBER_ROLES.map((role) => ({
                    label: getRoleLabel(role),
                    value: role,
                  }))}
                  value={formData.role}
                  onChange={(val) => setFormData({ ...formData, role: val })}
                />
                <SelectField
                  label={translate("adminPanelPage.form.status")}
                  options={[
                    {
                      label: translate("adminPanelPage.memberStatuses.active"),
                      value: "active",
                    },
                    {
                      label: translate("adminPanelPage.memberStatuses.pending"),
                      value: "pending",
                    },
                    {
                      label: translate("adminPanelPage.memberStatuses.suspended"),
                      value: "suspended",
                    },
                  ]}
                  value={formData.status}
                  onChange={(val) => setFormData({ ...formData, status: val })}
                />
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="is_payment_validated"
                  className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                  checked={formData.is_payment_validated || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      is_payment_validated: e.target.checked,
                    })
                  }
                />
                <label
                  htmlFor="is_payment_validated"
                  className="text-xs font-bold text-slate-700 uppercase tracking-widest cursor-pointer"
                >
                  {translate("adminPanelPage.form.paymentValidated")}
                </label>
              </div>
            </>
          )}

          {/* FORUM FORM */}
          {activeTab === "forums" && (
            <>
              <FormField
                label={translate("adminPanelPage.form.forumName")}
                value={formData.name || ""}
                onChange={(val) => setFormData({ ...formData, name: val })}
              />
              <FormField
                label={translate("adminPanelPage.form.responsibleAuthor")}
                value={formData.author_name || ""}
                onChange={(val) =>
                  setFormData({ ...formData, author_name: val })
                }
                required={false}
              />
              <SelectField
                label={translate("adminPanelPage.form.forumType")}
                options={[
                  {
                    label: translate("adminPanelPage.forumTypes.general"),
                    value: "general",
                  },
                  {
                    label: translate("adminPanelPage.forumTypes.professional"),
                    value: "professional",
                  },
                  {
                    label: translate("adminPanelPage.forumTypes.commission"),
                    value: "commission",
                  },
                ]}
                value={formData.forum_type}
                onChange={(val) =>
                  setFormData({ ...formData, forum_type: val })
                }
              />
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.descriptionOptional")}
                </label>
                <TiptapEditor
                  content={formData.description || ""}
                  onChange={(content) =>
                    setFormData({ ...formData, description: content })
                  }
                  placeholder={translate("adminPanelPage.placeholders.forumDescription")}
                  onImageUpload={handleImageUpload}
                />
              </div>
            </>
          )}

          {/* ARTICLE FORM */}
          {activeTab === "articles" && (
            <>
              <FormField
                label={translate("adminPanelPage.form.articleTitle")}
                value={formData.title || ""}
                onChange={(val) => setFormData({ ...formData, title: val })}
              />
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label={translate("adminPanelPage.form.category")}
                  options={
                    articleCategories?.map((c) => ({
                      label: c.name,
                      value: c.id,
                    })) || []
                  }
                  value={formData.category_id}
                  onChange={(val) =>
                    setFormData({ ...formData, category_id: val })
                  }
                />
                <FormField
                  label={translate("adminPanelPage.form.youtubeUrlOptional")}
                  value={formData.youtube_url || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, youtube_url: val })
                  }
                  required={false}
                />
              </div>
              <FormField
                label={translate("adminPanelPage.form.excerpt")}
                value={formData.excerpt || ""}
                onChange={(val) => setFormData({ ...formData, excerpt: val })}
              />
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.contentRichText")}
                </label>
                <TiptapEditor
                  content={formData.body || ""}
                  onChange={(content) =>
                    setFormData({ ...formData, body: content })
                  }
                  placeholder={translate("adminPanelPage.placeholders.articleContent")}
                  onImageUpload={handleImageUpload}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.attachmentsArticle")}
                </label>
                {editingItem &&
                  formData.structured_fields?.file_urls?.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {formData.structured_fields.file_urls.map(
                        (url: string, idx: number) => {
                          const isRemoved = removedFileUrls.includes(url);
                          const name = url.split("/").pop();
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between p-2 rounded-xl border transition-all ${isRemoved ? "bg-red-50 border-red-100 opacity-50" : "bg-slate-50 border-slate-200"}`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <FileIcon
                                  className={`w-3 h-3 flex-shrink-0 ${isRemoved ? "text-red-400" : "text-primary"}`}
                                />
                                <span className="text-[10px] font-bold truncate text-slate-600">
                                  {name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-primary transition-all"
                                  title={translate("adminPanelPage.actions.viewFile")}
                                >
                                  <Eye className="w-3 h-3" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isRemoved)
                                      setRemovedFileUrls(
                                        removedFileUrls.filter(
                                          (u) => u !== url,
                                        ),
                                      );
                                    else
                                      setRemovedFileUrls([
                                        ...removedFileUrls,
                                        url,
                                      ]);
                                  }}
                                  className={`p-1 rounded-lg transition-all ${isRemoved ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600 hover:bg-red-200"}`}
                                  title={
                                    isRemoved
                                      ? translate("adminPanelPage.actions.restoreFile")
                                      : translate("adminPanelPage.actions.removeFile")
                                  }
                                >
                                  {isRemoved ? (
                                    <Plus className="w-3 h-3" />
                                  ) : (
                                    <X className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  )}
                <FileDropzone
                  files={selectedFiles}
                  onFilesChange={setSelectedFiles}
                />
              </div>
            </>
          )}

          {/* EVENT FORM (AGENDA) */}
          {activeTab === "events" && (
            <>
              <FormField
                label={translate("adminPanelPage.form.eventTitle")}
                value={formData.title || ""}
                onChange={(val) => setFormData({ ...formData, title: val })}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <BeautifulDateTimePicker
                  label={translate("adminPanelPage.form.startDate")}
                  type="date"
                  value={formData.event_date || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, event_date: val })
                  }
                  icon={<CalendarIcon className="w-4 h-4 text-primary" />}
                />
                <BeautifulDateTimePicker
                  label={translate("adminPanelPage.form.endDate")}
                  type="date"
                  value={formData.end_date || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, end_date: val })
                  }
                  icon={<CalendarIcon className="w-4 h-4 text-primary" />}
                />
                <BeautifulDateTimePicker
                  label={translate("adminPanelPage.form.eventTime")}
                  type="time"
                  value={formData.event_time || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, event_time: val })
                  }
                  icon={<Clock className="w-4 h-4 text-primary" />}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <SelectField
                  label={translate("adminPanelPage.form.eventType")}
                  options={[
                    {
                      label: translate("adminPanelPage.eventTypes.general"),
                      value: "general",
                    },
                    {
                      label: translate("adminPanelPage.eventTypes.training"),
                      value: "training",
                    },
                    {
                      label: translate("adminPanelPage.eventTypes.commission"),
                      value: "commission",
                    },
                    {
                      label: translate("adminPanelPage.eventTypes.board"),
                      value: "board",
                    },
                  ]}
                  value={formData.event_type}
                  onChange={(val) =>
                    setFormData({ ...formData, event_type: val })
                  }
                />
                <SelectField
                  label={translate("adminPanelPage.form.status")}
                  options={[
                    {
                      label: translate("adminPanelPage.eventStatuses.upcoming"),
                      value: "upcoming",
                    },
                    {
                      label: translate("adminPanelPage.eventStatuses.completed"),
                      value: "completed",
                    },
                    {
                      label: translate("adminPanelPage.eventStatuses.cancelled"),
                      value: "cancelled",
                    },
                  ]}
                  value={formData.status || "upcoming"}
                  onChange={(val) => setFormData({ ...formData, status: val })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label={translate("adminPanelPage.form.location")}
                  value={formData.location || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, location: val })
                  }
                />
                <FormField
                  label={translate("adminPanelPage.form.maxAttendees")}
                  type="number"
                  value={formData.max_attendees || 0}
                  onChange={(val) =>
                    setFormData({ ...formData, max_attendees: parseInt(val) })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.description")}
                </label>
                <TiptapEditor
                  content={formData.description || ""}
                  onChange={(content) =>
                    setFormData({ ...formData, description: content })
                  }
                  onImageUpload={handleImageUpload}
                />
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <input
                  type="checkbox"
                  id="is_public"
                  className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                  checked={formData.is_public || false}
                  onChange={(e) =>
                    setFormData({ ...formData, is_public: e.target.checked })
                  }
                />
                <label
                  htmlFor="is_public"
                  className="text-xs font-bold text-slate-700 uppercase tracking-widest cursor-pointer"
                >
                  {translate("adminPanelPage.form.publicEvent")}
                </label>
              </div>
            </>
          )}

          {/* TRAINING FORM */}
          {activeTab === "trainings" && (
            <>
              <FormField
                label={translate("adminPanelPage.form.trainingTitle")}
                value={formData.title || ""}
                onChange={(val) => setFormData({ ...formData, title: val })}
              />
              <div className="grid grid-cols-2 gap-4">
                <BeautifulDateTimePicker
                  label={translate("adminPanelPage.form.trainingDate")}
                  type="date"
                  value={formData.training_date || ""}
                  onChange={(val) =>
                    setFormData({ ...formData, training_date: val })
                  }
                  icon={<CalendarIcon className="w-4 h-4 text-primary" />}
                />
                <SelectField
                  label={translate("adminPanelPage.form.format")}
                  options={[
                    {
                      label: translate("adminPanelPage.trainingFormats.online"),
                      value: "online",
                    },
                    {
                      label: translate("adminPanelPage.trainingFormats.inPerson"),
                      value: "in_person",
                    },
                    {
                      label: translate("adminPanelPage.trainingFormats.hybrid"),
                      value: "hybrid",
                    },
                  ]}
                  value={formData.format}
                  onChange={(val) => setFormData({ ...formData, format: val })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  label={translate("adminPanelPage.form.durationHours")}
                  type="number"
                  value={formData.duration_hours || 0}
                  onChange={(val) =>
                    setFormData({ ...formData, duration_hours: parseInt(val) })
                  }
                />
                <FormField
                  label={translate("adminPanelPage.form.maxAttendees")}
                  type="number"
                  value={formData.max_attendees || 20}
                  onChange={(val) =>
                    setFormData({ ...formData, max_attendees: parseInt(val) })
                  }
                />
                <SelectField
                  label={translate("adminPanelPage.form.statusOptional")}
                  options={[
                    {
                      label: translate("adminPanelPage.trainingStatuses.open"),
                      value: "open",
                    },
                    {
                      label: translate("adminPanelPage.trainingStatuses.full"),
                      value: "full",
                    },
                    {
                      label: translate("adminPanelPage.trainingStatuses.completed"),
                      value: "completed",
                    },
                    {
                      label: translate("adminPanelPage.trainingStatuses.cancelled"),
                      value: "cancelled",
                    },
                  ]}
                  value={formData.status}
                  onChange={(val) => setFormData({ ...formData, status: val })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.attachmentsTraining")}
                </label>
                {editingItem && formData.attachments?.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {formData.attachments.map((file: any, idx: number) => {
                      const isRemoved = removedFileUrls.includes(file.url);
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between p-2 rounded-xl border transition-all ${isRemoved ? "bg-red-50 border-red-100 opacity-50" : "bg-slate-50 border-slate-200"}`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileIcon
                              className={`w-3 h-3 flex-shrink-0 ${isRemoved ? "text-red-400" : "text-primary"}`}
                            />
                            <span className="text-[10px] font-bold truncate text-slate-600">
                              {file.file_name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-primary transition-all"
                              title={translate("adminPanelPage.actions.viewFile")}
                            >
                              <Eye className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                if (isRemoved)
                                  setRemovedFileUrls(
                                    removedFileUrls.filter(
                                      (u) => u !== file.url,
                                    ),
                                  );
                                else
                                  setRemovedFileUrls([
                                    ...removedFileUrls,
                                    file.url,
                                  ]);
                              }}
                              className={`p-1 rounded-lg transition-all ${isRemoved ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600 hover:bg-red-200"}`}
                              title={
                                isRemoved
                                  ? translate("adminPanelPage.actions.restoreFile")
                                  : translate("adminPanelPage.actions.removeFile")
                              }
                            >
                              {isRemoved ? (
                                <Plus className="w-3 h-3" />
                              ) : (
                                <X className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <FileDropzone
                  files={selectedFiles}
                  onFilesChange={setSelectedFiles}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                  {translate("adminPanelPage.form.description")}
                </label>
                <TiptapEditor
                  content={formData.description || ""}
                  onChange={(content) =>
                    setFormData({ ...formData, description: content })
                  }
                  onImageUpload={handleImageUpload}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={
              isCreatingMember ||
              isUpdatingMember ||
              isCreatingForum ||
              isUpdatingForum ||
              isCreatingArticle ||
              isUpdatingArticle ||
              isCreatingEvent ||
              isUpdatingEvent ||
              isCreatingTraining ||
              isUpdatingTraining
            }
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all mt-6 shadow-xl uppercase tracking-[0.2em] flex items-center justify-center gap-3 group"
          >
            {isCreatingMember ||
            isUpdatingMember ||
            isCreatingForum ||
            isUpdatingForum ||
            isCreatingArticle ||
            isUpdatingArticle ||
            isCreatingEvent ||
            isUpdatingEvent ||
            isCreatingTraining ||
            isUpdatingTraining ? (
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : editingItem ? (
              <Edit2 className="w-4 h-4 text-primary" />
            ) : (
              <Plus className="w-4 h-4 text-primary" />
            )}
            {isCreatingMember ||
            isUpdatingMember ||
            isCreatingForum ||
            isUpdatingForum ||
            isCreatingArticle ||
            isUpdatingArticle ||
            isCreatingEvent ||
            isUpdatingEvent ||
            isCreatingTraining ||
            isUpdatingTraining
              ? translate("adminPanelPage.submitting")
              : editingItem
                ? translate("adminPanelPage.submitEdit")
                : translate("adminPanelPage.submitCreate")}
          </button>
        </form>
      </Modal>
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title={translate("adminPanelPage.confirmDeleteTitle", {
          entity: getTabLabel(activeTab).toLowerCase(),
        })}
        message={translate("adminPanelPage.confirmDeleteMessage", {
          entity: getTabLabel(activeTab).toLowerCase(),
        })}
        isLoading={
          isDeletingForum ||
          isDeletingUser ||
          isDeletingArticle ||
          isDeletingEvent ||
          isDeletingTraining
        }
      />

      <ConfirmModal
        isOpen={isModConfirmOpen}
        onClose={() => setIsModConfirmOpen(false)}
        onConfirm={() =>
          pendingModAction &&
          handleModerateAction(pendingModAction.id, "reject")
        }
        title={translate("adminPanelPage.confirmRejectionTitle")}
        message={translate("adminPanelPage.confirmRejectionMessage")}
        isLoading={isModerating}
      />

      <Modal
        isOpen={isPermissionModalOpen}
        onClose={() => setIsPermissionModalOpen(false)}
        title={translate("adminPanelPage.setForumPermission")}
      >
        <div className="flex gap-6 border-b border-slate-100 mb-6">
          <button
            onClick={() => setPermissionTab("view")}
            className={`pb-2 text-xs font-black uppercase tracking-widest transition-all relative ${
              permissionTab === "view"
                ? "text-primary"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {translate("adminPanelPage.currentPermissions")}
            {permissionTab === "view" && (
              <motion.div
                layoutId="adminPermissionTab"
                className="absolute -bottom-[1px] left-0 right-0 h-0.5 bg-primary"
              />
            )}
          </button>
          <button
            onClick={() => setPermissionTab("edit")}
            className={`pb-2 text-xs font-black uppercase tracking-widest transition-all relative ${
              permissionTab === "edit"
                ? "text-primary"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {translate("adminPanelPage.managePermissions")}
            {permissionTab === "edit" && (
              <motion.div
                layoutId="adminPermissionTab"
                className="absolute -bottom-[1px] left-0 right-0 h-0.5 bg-primary"
              />
            )}
          </button>
        </div>

        {permissionTab === "view" ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("adminPanelPage.selectForumToView")}
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl text-left">
                {forumsData?.map((forum) => (
                  <label
                    key={forum.id}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors"
                  >
                    <input
                      type="radio"
                      name="view-forum-permission-admin"
                      checked={permissionData.forumIds.includes(forum.id)}
                      onChange={() => {
                        setPermissionData({
                          ...permissionData,
                          forumIds: [forum.id],
                        });
                      }}
                      className="h-4 w-4 border-slate-300 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-bold text-slate-700">
                      {forum.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {singleSelectedForumId ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                    {translate("adminPanelPage.permissionsFor", {
                      forum:
                        forumsData?.find((f) => f.id === singleSelectedForumId)
                          ?.name || "",
                    })}
                  </label>
                  <button
                    onClick={() => setPermissionTab("edit")}
                    className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
                  >
                    {translate("adminPanelPage.editThese")}
                  </button>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                  {isLoadingCurrentPermissions ? (
                    <div className="p-8 flex justify-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="bg-slate-100/50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                          <th className="px-4 py-3">
                            {translate("adminPanelPage.table.role")}
                          </th>
                          <th className="px-4 py-3 text-center">
                            {translate("adminPanelPage.read")}
                          </th>
                          <th className="px-4 py-3 text-center">
                            {translate("adminPanelPage.post")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(currentPermissions || []).map((p) => (
                          <tr
                            key={p.id}
                            className="hover:bg-white transition-colors"
                          >
                            <td className="px-4 py-3 font-bold text-slate-700 capitalize">
                              {getRoleLabel(p.role)}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {p.can_read ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />
                              ) : (
                                <div className="w-2 h-2 rounded-full bg-slate-300 mx-auto" />
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {p.can_post ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />
                              ) : (
                                <div className="w-2 h-2 rounded-full bg-slate-300 mx-auto" />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-12 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] text-center">
                <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed max-w-[200px] mx-auto">
                  {translate("adminPanelPage.selectForumPrompt")}
                </p>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSetForumPermission} className="space-y-6">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("adminPanelPage.selectForumsToUpdate")}
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
                {forumsData?.map((forum) => (
                  <label
                    key={forum.id}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={permissionData.forumIds.includes(forum.id)}
                      onChange={(e) => {
                        const nextIds = e.target.checked
                          ? [...permissionData.forumIds, forum.id]
                          : permissionData.forumIds.filter(
                              (id) => id !== forum.id,
                            );
                        setPermissionData({
                          ...permissionData,
                          forumIds: nextIds,
                        });
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-bold text-slate-700">
                      {forum.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("adminPanelPage.rolesLabel")}
              </label>
              <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                {[
                  {
                    value: "admin",
                    label: translate("adminPanelPage.roles.admin"),
                  },
                  {
                    value: "moderator",
                    label: translate("adminPanelPage.roles.moderator"),
                  },
                  {
                    value: "membre",
                    label: translate("adminPanelPage.roles.member"),
                  },
                ].map((role) => (
                  <label
                    key={role.value}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={permissionData.roles.includes(
                        role.value as ForumPermissionRole,
                      )}
                      onChange={(e) => {
                        const nextRoles = e.target.checked
                          ? [
                              ...permissionData.roles,
                              role.value as ForumPermissionRole,
                            ]
                          : permissionData.roles.filter(
                              (r) => r !== role.value,
                            );
                        setPermissionData({
                          ...permissionData,
                          roles: nextRoles,
                        });
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-bold text-slate-700">
                      {role.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 text-left">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("adminPanelPage.accessSettings")}
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center justify-between gap-4 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-white transition-colors">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    {translate("adminPanelPage.canRead")}
                  </span>
                  <input
                    type="checkbox"
                    checked={permissionData.canRead}
                    onChange={(e) =>
                      setPermissionData({
                        ...permissionData,
                        canRead: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-white transition-colors">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    {translate("adminPanelPage.canPost")}
                  </span>
                  <input
                    type="checkbox"
                    checked={permissionData.canPost}
                    onChange={(e) =>
                      setPermissionData({
                        ...permissionData,
                        canPost: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSettingPermission}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs hover:bg-slate-800 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all mt-4 shadow-xl uppercase tracking-[0.2em] flex items-center justify-center gap-3"
            >
              {isSettingPermission
                ? translate("adminPanelPage.savingPermission")
                : translate("adminPanelPage.applyBulkPermissions")}
            </button>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        title={translate("adminPanelPage.detailsTitle", {
          entity: getTabLabel(activeTab),
        })}
      >
        <AnimatePresence mode="wait">
          {isDetailsLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-3xl border border-slate-200">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse space-y-2">
                    <div className="h-2 w-12 bg-slate-200 rounded" />
                    <div className="h-4 w-full bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
              <div className="h-24 w-full bg-slate-50 rounded-3xl animate-pulse" />
              <div className="h-14 w-full bg-slate-900/10 rounded-2xl animate-pulse" />
            </motion.div>
          ) : isDetailsError ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-12 text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                  {translate("adminPanelPage.detailsErrorTitle")}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {translate("adminPanelPage.detailsErrorMessage")}
                </p>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setIsDetailsOpen(false)}
                  className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase hover:bg-slate-200 transition-all"
                >
                  {translate("adminPanelPage.close")}
                </button>
                <button
                  onClick={handleRetryDetails}
                  className="flex-1 py-4 bg-primary text-white rounded-2xl font-black text-xs uppercase hover:bg-primary-dark shadow-xl shadow-primary/20 transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  {translate("adminPanelPage.retryFetch")}
                </button>
              </div>
            </motion.div>
          ) : viewingItem ? (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 text-left"
            >
              {/* BASIC INFO GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-3xl border border-slate-200">
                {Object.entries(viewingItem)
                  .filter(([key, value]) => {
                    const internalFields = [
                      "id",
                      "attachments",
                      "created_at",
                      "is_deleted",
                      "body",
                      "description",
                      "updated_at",
                      "password",
                    ];
                    if (internalFields.includes(key)) return false;
                    if (value === null || value === undefined || value === "")
                      return false;
                    if (
                      typeof value === "object" &&
                      !Array.isArray(value) &&
                      Object.keys(value).length === 0
                    )
                      return false;
                    return true;
                  })
                  .flatMap(([key, value]) => {
                    if (key === "structured_fields" && value) {
                      const fields =
                        typeof value === "string" ? JSON.parse(value) : value;
                      return Object.entries(fields)
                        .filter(
                          ([_, subVal]) =>
                            subVal !== null &&
                            subVal !== undefined &&
                            subVal !== "" &&
                            (Array.isArray(subVal) ? subVal.length > 0 : true),
                        )
                        .map(([subKey, subVal]) => {
                          let cleanSubKey = subKey;
                          if (subKey === "file_urls")
                            cleanSubKey = translate("adminPanelPage.mediaAssets");
                          return [cleanSubKey, subVal];
                        });
                    }
                    let cleanKey = key;
                    if (
                      key === "pdf_url" ||
                      key === "youtube_url" ||
                      key === "file_url"
                    )
                      cleanKey = translate("adminPanelPage.resourceLink");
                    return [[cleanKey, value]];
                  })
                  .map(([key, value]) => {
                    let displayKey = key.replace(/_/g, " ");
                    let displayValue: React.ReactNode = String(value);

                    if (
                      (key === "created_by" || key === "author") &&
                      typeof value === "object" &&
                      value !== null
                    ) {
                      displayKey =
                        key === "created_by"
                          ? translate("adminPanelPage.originator")
                          : translate("adminPanelPage.table.author");
                      displayValue =
                        `${(value as any).first_name || ""} ${(value as any).last_name || ""}`.trim() ||
                        (value as any).name ||
                        (value as any).email ||
                        translate("adminPanelPage.fallbacks.nexusAdmin");
                    } else if (
                      key === "category" &&
                      typeof value === "object" &&
                      value !== null
                    ) {
                      displayValue =
                        (value as any).name ||
                        translate("adminPanelPage.fallbacks.uncategorized");
                    } else if (key === "tags" && Array.isArray(value)) {
                      displayValue = (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {value.map((tag: string) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 bg-primary/10 text-primary-dark rounded text-[8px] font-black uppercase tracking-tighter"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      );
                    } else if (typeof value === "boolean") {
                      displayValue = value
                        ? translate("adminPanelPage.yes")
                        : translate("adminPanelPage.no");
                    } else if (
                      typeof value === "string" &&
                      /^\d{4}-\d{2}-\d{2}/.test(value)
                    ) {
                      try {
                        displayValue = format(new Date(value), "PPP", {
                          locale: dateLocale,
                        });
                      } catch {
                        displayValue = value;
                      }
                    } else if (
                      Array.isArray(value) ||
                      (typeof value === "string" && value.includes("http"))
                    ) {
                      const urls = Array.isArray(value) ? value : [value];
                      displayValue = (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {urls.map((url, idx) => {
                            if (
                              typeof url !== "string" ||
                              !url.includes("http")
                            )
                              return null;
                            const isImage =
                              url.match(/\.(jpeg|jpg|gif|png)$/) != null;
                            const isVideo =
                              url.includes("youtube.com") ||
                              url.includes("vimeo.com") ||
                              url.match(/\.(mp4|webm)$/) != null;

                            return isImage ? (
                              <div
                                key={idx}
                                className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 group relative"
                              >
                                <img
                                  src={url}
                                  alt={translate("adminPanelPage.fallbacks.asset")}
                                  className="w-full h-full object-cover"
                                />
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                                >
                                  <Eye className="w-4 h-4 text-white" />
                                </a>
                              </div>
                            ) : (
                              <a
                                key={idx}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-xl hover:border-primary transition-all"
                              >
                                {isVideo ? (
                                  <PlayCircle className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <FileIcon className="w-4 h-4 text-blue-500" />
                                )}
                                <span className="text-[8px] font-black uppercase text-slate-400">
                                  {translate("adminPanelPage.openMediaType", {
                                    type: isVideo
                                      ? translate("adminPanelPage.video")
                                      : translate("adminPanelPage.document"),
                                  })}
                                </span>
                              </a>
                            );
                          })}
                        </div>
                      );
                    }

                    return (
                      <div key={key}>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          {displayKey}
                        </p>
                        <div className="text-sm font-bold text-slate-900 mt-1">
                          {displayValue}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* FULL WIDTH TEXT BLOCKS */}
              {(detailsItem?.description || detailsItem?.body) && (
                <div className="space-y-4">
                  {detailsItem?.description && (
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        {translate("adminPanelPage.descriptionSummary")}
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed font-medium">
                        {detailsItem.description}
                      </p>
                    </div>
                  )}
                  {detailsItem?.body && (
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        {translate("adminPanelPage.fullNarrativeContent")}
                      </p>
                      <div
                        className="text-sm text-slate-700 leading-relaxed font-medium prose prose-slate max-w-none"
                        dangerouslySetInnerHTML={{ __html: detailsItem.body }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* ATTACHMENTS */}
              {(activeTab === "forums" ||
                activeTab === "articles" ||
                activeTab === "trainings") && (
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <Database className="w-4 h-4 text-primary" />
                    {translate("adminPanelPage.secureAttachmentsRepository")}
                  </h4>

                  {detailsItem?.attachments?.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                      {detailsItem.attachments.map((file: any) => {
                        const isImage = file.file_type?.includes("image");
                        const isVideo =
                          file.file_type?.includes("video") ||
                          file.url?.match(/\.(mp4|webm)$/) != null;

                        return isImage ? (
                          <div
                            key={file.id || file.url}
                            className="w-24 h-24 rounded-2xl overflow-hidden border border-slate-200 group relative shadow-sm"
                          >
                            <img
                              src={file.url}
                              alt={file.file_name}
                              className="w-full h-full object-cover"
                            />
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-white text-[8px] font-black uppercase"
                            >
                              <Eye className="w-5 h-5 mb-1" />
                              {translate("adminPanelPage.view")}
                            </a>
                          </div>
                        ) : (
                          <a
                            key={file.id || file.url}
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col items-center justify-center w-24 h-24 bg-white border border-slate-200 rounded-2xl hover:border-primary hover:bg-slate-50 transition-all group shadow-sm text-center p-2"
                          >
                            {isVideo ? (
                              <PlayCircle className="w-6 h-6 text-emerald-500 mb-2" />
                            ) : (
                              <FileIcon className="w-6 h-6 text-blue-500 mb-2" />
                            )}
                            <p className="text-[8px] font-bold text-slate-900 truncate w-full px-1">
                              {file.file_name ||
                                translate("adminPanelPage.fallbacks.asset")}
                            </p>
                            <span className="text-[6px] font-black uppercase text-slate-400 mt-1">
                              {isVideo
                                ? translate("adminPanelPage.playMedia")
                                : translate("adminPanelPage.download")}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                      <p className="text-[10px] text-slate-300 uppercase tracking-widest">
                        {translate("adminPanelPage.noActiveAttachments")}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* CLOSE BUTTON */}
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase hover:bg-slate-800 transition-colors shadow-lg"
              >
                {translate("adminPanelPage.close")}
              </button>
            </motion.div>
          ) : (
            <div className="py-20 text-center">
              <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest animate-pulse">
                {translate("adminPanelPage.initializingDataStream")}
              </p>
            </div>
          )}
        </AnimatePresence>
      </Modal>
    </div>
  );
}

// --- HELPER COMPONENTS ---

const Actions = ({
  onEdit,
  onDelete,
  onView,
  onPublish,
}: {
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  onPublish?: () => void;
}) => {
  const { translate } = useI18n();

  return (
    <div className="flex justify-end gap-2 opacity-20 group-hover:opacity-100 transition-opacity">
      <button
        onClick={onView}
        title={translate("adminPanelPage.view")}
        className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
      >
        <Eye className="w-4 h-4" />
      </button>

      <button
        onClick={onEdit}
        title={translate("adminPanelPage.edit")}
        className="p-2 hover:bg-primary/20 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
      >
        <Edit2 className="w-4 h-4" />
      </button>

      <button
        onClick={onDelete}
        title={translate("adminPanelPage.delete")}
        className="p-2 hover:bg-red-50 rounded-lg text-slate-400 hover:text-red-600 transition-colors"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      {onPublish && (
        <button
          onClick={onPublish}
          title={translate("adminPanelPage.publish")}
          className="p-2 hover:bg-emerald-50 rounded-lg text-slate-400 hover:text-emerald-600 transition-colors"
        >
          <Globe className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

const BeautifulDateTimePicker = ({
  label,
  value,
  onChange,
  type,
  icon,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type: "date" | "time";
  icon: React.ReactNode;
}) => {
  const { dateLocale, translate } = useI18n();
  const [isOpen, setIsOpen] = React.useState(false);
  const [viewDate, setViewDate] = React.useState(new Date());
  const pickerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const renderCalendar = () => {
    const start = startOfWeek(startOfMonth(viewDate));
    const end = endOfWeek(endOfMonth(viewDate));
    const days = eachDayOfInterval({ start, end });

    return (
      <div className="p-4 w-72 bg-white rounded-3xl shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between mb-4 px-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewDate(subMonths(viewDate, 1));
            }}
            className="p-2 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-black text-[10px] uppercase tracking-[0.2em] text-slate-900">
            {format(viewDate, "MMMM yyyy", { locale: dateLocale })}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewDate(addMonths(viewDate, 1));
            }}
            className="p-2 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {[
            translate("adminPanelPage.weekdays.su"),
            translate("adminPanelPage.weekdays.mo"),
            translate("adminPanelPage.weekdays.tu"),
            translate("adminPanelPage.weekdays.we"),
            translate("adminPanelPage.weekdays.th"),
            translate("adminPanelPage.weekdays.fr"),
            translate("adminPanelPage.weekdays.sa"),
          ].map((day) => (
            <div
              key={day}
              className="text-[8px] font-black text-slate-300 uppercase tracking-widest text-center py-2"
            >
              {day}
            </div>
          ))}
          {days.map((day, idx) => {
            const isSelected =
              value && isSameDay(day, parse(value, "yyyy-MM-dd", new Date()));
            const isCurrentMonth = isSameMonth(day, viewDate);
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(format(day, "yyyy-MM-dd"));
                  setIsOpen(false);
                }}
                className={`
                  h-8 w-8 rounded-xl text-[10px] font-bold transition-all
                  ${isSelected ? "bg-primary text-slate-900 shadow-lg scale-110" : "hover:bg-slate-50 text-slate-600"}
                  ${!isCurrentMonth && !isSelected ? "opacity-20" : ""}
                `}
              >
                {format(day, "d")}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTimePicker = () => {
    const hours = Array.from({ length: 24 }, (_, i) =>
      i.toString().padStart(2, "0"),
    );
    const minutes = ["00", "15", "30", "45"];

    return (
      <div className="p-4 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 flex gap-4 max-h-72 overflow-hidden">
        <div className="flex-1 overflow-y-auto pr-2 space-y-1 custom-scrollbar">
          <div className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-2 px-2">
            {translate("adminPanelPage.hour")}
          </div>
          {hours.map((h) => (
            <button
              key={h}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const [_, m = "00"] = value.split(":");
                onChange(`${h}:${m}`);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-[10px] font-bold transition-all ${
                value.startsWith(h + ":")
                  ? "bg-primary text-slate-900"
                  : "hover:bg-slate-50 text-slate-600"
              }`}
            >
              {h}:00
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
          <div className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-2 px-2">
            {translate("adminPanelPage.minute")}
          </div>
          {minutes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const [h = "00"] = value.split(":");
                onChange(`${h}:${m}`);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-[10px] font-bold transition-all ${
                value.endsWith(":" + m)
                  ? "bg-primary text-slate-900"
                  : "hover:bg-slate-50 text-slate-600"
              }`}
            >
              :{m}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2 relative" ref={pickerRef}>
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
        {label}
      </label>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="relative group cursor-pointer"
      >
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <div className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm transition-all hover:bg-white flex items-center min-h-[46px]">
          {value ? (
            type === "date" ? (
              format(parse(value, "yyyy-MM-dd", new Date()), "PPP", {
                locale: dateLocale,
              })
            ) : (
              value
            )
          ) : (
            <span className="text-slate-300">
              {translate("adminPanelPage.selectLabel", { label })}
            </span>
          )}
        </div>
        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
          <Plus className="w-3 h-3 rotate-45" />
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute z-[100] mt-2 left-0 origin-top-left"
          >
            {type === "date" ? renderCalendar() : renderTimePicker()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const FormField = ({
  label,
  value,
  onChange,
  type = "text",
  required = true,
  autoComplete,
  minLength,
}: {
  label: string;
  value: any;
  onChange: (val: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  minLength?: number;
}) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
      {label}
    </label>
    <input
      required={required}
      type={type}
      autoComplete={autoComplete}
      minLength={minLength}
      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-primary/10 outline-none font-bold text-sm transition-all"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const SelectField = ({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: (string | { label: string; value: string })[];
  value: any;
  onChange: (val: string) => void;
}) => {
  const { translate } = useI18n();

  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
        {label}
      </label>
      <select
        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-primary/10 outline-none font-bold text-sm uppercase tracking-widest cursor-pointer"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{translate("adminPanelPage.selectLabel", { label })}</option>
        {options.map((opt) => {
          const labelText = typeof opt === "string" ? opt : opt.label;
          const valueVal = typeof opt === "string" ? opt : opt.value;
          return (
            <option key={valueVal} value={valueVal}>
              {labelText}
            </option>
          );
        })}
      </select>
    </div>
  );
};

const FileDropzone = ({
  files,
  onFilesChange,
}: {
  files: File[];
  onFilesChange: (files: File[]) => void;
}) => {
  const { translate } = useI18n();
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    onFilesChange([...files, ...droppedFiles]);
  };

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-primary/50 hover:bg-slate-50 transition-all cursor-pointer group"
        onClick={() => document.getElementById("file-upload")?.click()}
      >
        <input
          id="file-upload"
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              onFilesChange([...files, ...Array.from(e.target.files)]);
            }
          }}
        />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Upload className="w-6 h-6 text-slate-400 group-hover:text-primary" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {translate("adminPanelPage.dropzone.clickOrDrag")}
            </p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              {translate("adminPanelPage.dropzone.attachmentsHint")}
            </p>
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-1 gap-2">
          {files.map((file, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <FileIcon className="w-4 h-4 text-slate-400" />
                <span className="text-[10px] font-bold text-slate-600 truncate">
                  {file.name}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(idx);
                }}
                className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
