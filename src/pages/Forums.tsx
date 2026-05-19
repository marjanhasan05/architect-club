import React, { useEffect, useMemo, useState } from "react";
import {
  Paperclip,
  MessageSquare,
  Pin,
  MessageCircle,
  Eye,
  Clock,
  ArrowRight,
  Star,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  Send,
  User as UserIcon,
  ChevronLeft,
  ChevronRight,
  Shield,
  Edit2,
} from "lucide-react";
import TiptapEditor from "../components/ui/TiptapEditor";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useI18n } from "../i18n";
import { Forum, ForumPermissionRole, Topic, Post, UserRole } from "../types";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { useGetUsersMeQuery } from "../redux/features/members/membersApi";
import {
  useCreateForumMutation,
  useCreateForumTopicMutation,
  useCreateTopicPostMutation,
  useDeleteForumMutation,
  useDeletePostMutation,
  useDeleteTopicMutation,
  useGetForumsQuery,
  useGetForumTopicsQuery,
  useGetTopicPostsQuery,
  usePinTopicMutation,
  useSetForumPermissionMutation,
  useGetForumPermissionsQuery,
  useUpdateForumMutation,
  useUpdatePostMutation,
  useUpdateTopicMutation,
  useGetPinnedTopicsQuery,
} from "../redux/features/forum/forumApi";
import { useUploadFileMutation } from "../redux/features/articles/articlesApi";

// Enhanced Mock Data Types
type ForumWithMeta = Forum & {
  author_name: string | null;
  posts: number;
  topics: number;
  color: string;
  featured?: boolean;
};

const FORUM_COLORS = [
  "border-primary",
  "border-blue-400",
  "border-emerald-400",
  "border-purple-400",
  "border-amber-400",
  "border-rose-400",
  "border-gray-300",
  "border-slate-300",
];

const TOPICS_PAGE_SIZE = 20;
const POSTS_PAGE_SIZE = 20;

const formatTopicActivity = (value: string, localeCode: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(localeCode, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

type ListView = "forums" | "topics" | "posts";

type DeleteTarget =
  | { kind: "forum"; id: string }
  | { kind: "topic"; id: string; forumId?: string }
  | { kind: "post"; id: string; topicId: string; forumId?: string };

export default function Forums() {
  const navigate = useNavigate();
  const { localeCode, translate } = useI18n();
  const { forumId, topicId } = useParams<{
    forumId?: string;
    topicId?: string;
  }>();
  const { data: forumData, isLoading: isForumsLoading } = useGetForumsQuery();
  const { data: pinnedTopics = [] } = useGetPinnedTopicsQuery();
  const [createForum, { isLoading: isCreatingForum }] =
    useCreateForumMutation();
  const [deleteForum, { isLoading: isDeletingForum }] =
    useDeleteForumMutation();
  const [updateForum, { isLoading: isUpdatingForum }] =
    useUpdateForumMutation();
  const [createForumTopic, { isLoading: isCreatingTopic }] =
    useCreateForumTopicMutation();
  const [deleteTopic, { isLoading: isDeletingTopic }] =
    useDeleteTopicMutation();
  const [updateTopic, { isLoading: isUpdatingTopic }] =
    useUpdateTopicMutation();
  const [createTopicPost, { isLoading: isCreatingPost }] =
    useCreateTopicPostMutation();
  const [deletePost, { isLoading: isDeletingPost }] = useDeletePostMutation();
  const [updatePost, { isLoading: isUpdatingPost }] = useUpdatePostMutation();
  const [pinTopic, { isLoading: isPinningTopic }] = usePinTopicMutation();
  const [setForumPermission, { isLoading: isSettingPermission }] =
    useSetForumPermissionMutation();
  const [uploadFile] = useUploadFileMutation();

  const handleImageUpload = async (file: File): Promise<string> => {
    try {
      const response = await uploadFile(file).unwrap();
      return response.url;
    } catch (error) {
      console.error("Image upload failed:", error);
      throw error;
    }
  };

  const { user } = useSelector((state: RootState) => state.auth);
  const { data: currentUserProfile } = useGetUsersMeQuery();
  const view: ListView = topicId ? "posts" : forumId ? "topics" : "forums";
  const selectedForumId = forumId || null;
  const selectedTopicId = topicId || null;
  const [topicPage, setTopicPage] = useState(1);
  const [postPage, setPostPage] = useState(1);

  const [localTopics, setLocalTopics] = useState<Topic[]>([]);
  const [hiddenTopicIds, setHiddenTopicIds] = useState<string[]>([]);
  const [localPosts, setLocalPosts] = useState<Post[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewForumModalOpen, setIsNewForumModalOpen] = useState(false);
  const [isEditForumModalOpen, setIsEditForumModalOpen] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [isEditTopicModalOpen, setIsEditTopicModalOpen] = useState(false);
  const [isEditPostModalOpen, setIsEditPostModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    forumId: "",
  });
  const [topicFiles, setTopicFiles] = useState<File[]>([]);
  const [newForumData, setNewForumData] = useState({
    name: "",
    author_name: "",
    description: "",
    type: "general",
  });
  const [editForumData, setEditForumData] = useState({
    id: "",
    name: "",
    author_name: "",
    description: "",
    type: "general",
  });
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
  const [editTopicData, setEditTopicData] = useState({
    id: "",
    forumId: "",
    title: "",
    content: "",
    attachments: [] as string[],
  });
  const [editTopicFiles, setEditTopicFiles] = useState<File[]>([]);

  const [replyText, setReplyText] = useState("");
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [editPostData, setEditPostData] = useState({
    id: "",
    topicId: "",
    forumId: "",
    content: "",
    attachments: [] as string[],
  });
  const [editPostFiles, setEditPostFiles] = useState<File[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [pinningTopicId, setPinningTopicId] = useState<string | null>(null);
  const [permissionTab, setPermissionTab] = useState<"view" | "edit">("view");

  const translatePermissionRole = (role: string) => {
    if (role === "admin") {
      return translate("forumsPage.roleAdmin");
    }

    if (role === "moderator") {
      return translate("forumsPage.roleModerator");
    }

    if (role === "auditeur") {
      return translate("forumsPage.roleAuditeur");
    }

    if (role === "comite_coproprietaire") {
      return translate("forumsPage.roleComite");
    }

    if (role === "partenaires_technicopro") {
      return translate("forumsPage.rolePartenaires");
    }

    return translate("forumsPage.roleMember");
  };

  const forums = useMemo<ForumWithMeta[]>(() => {
    const apiForums = (forumData || []).map((forum, index) => ({
      id: forum.id,
      name: forum.name,
      author_name: forum.author_name,
      description:
        forum.description || translate("forumsPage.defaultForumDescription"),
      posts: forum.post_count,
      topics: forum.topic_count,
      color: FORUM_COLORS[index % FORUM_COLORS.length],
      featured: index === 0,
      type: forum.forum_type,
      readRoles: [UserRole.MEMBRE],
      writeRoles: forum.can_post ? [UserRole.MEMBRE] : [],
    }));

    return apiForums;
  }, [forumData, translate]);

  const activeForumId = selectedForumId || forums[0]?.id || "";
  const {
    currentData: forumTopicsData,
    isLoading: isTopicsLoading,
    isFetching: isTopicsFetching,
  } = useGetForumTopicsQuery(
    {
      forumId: activeForumId,
      page: topicPage,
      pageSize: TOPICS_PAGE_SIZE,
    },
    {
    skip: !activeForumId,
    },
  );
  const {
    currentData: topicPostsData,
    isLoading: isPostsLoading,
    isFetching: isPostsFetching,
  } = useGetTopicPostsQuery(
    {
      topicId: selectedTopicId || "",
      page: postPage,
      pageSize: POSTS_PAGE_SIZE,
    },
    {
      skip: !selectedTopicId,
    },
  );

  const singleSelectedForumId =
    permissionData.forumIds.length === 1 ? permissionData.forumIds[0] : null;
  const { data: currentPermissions, isLoading: isLoadingCurrentPermissions } =
    useGetForumPermissionsQuery(singleSelectedForumId!, {
      skip: !singleSelectedForumId || !isPermissionModalOpen,
    });

  useEffect(() => {
    if (!forums.length) {
      return;
    }

    if (!forums.some((forum) => forum.id === formData.forumId)) {
      setFormData((prev) => ({
        ...prev,
        forumId: selectedForumId || forums[0].id,
      }));
    }

    if (permissionData.forumIds.length === 0 && forums.length) {
      setPermissionData((prev) => ({
        ...prev,
        forumIds: selectedForumId ? [selectedForumId] : [forums[0].id],
      }));
    }
  }, [forums, formData.forumId, permissionData.forumIds, selectedForumId]);

  useEffect(() => {
    setTopicPage(1);
  }, [selectedForumId]);

  useEffect(() => {
    setPostPage(1);
  }, [selectedTopicId]);

  const topics = useMemo<Topic[]>(() => {
    const scopedLocalTopics = localTopics.filter(
      (topic) => topic.forumId === activeForumId,
    );
    const localTopicIds = new Set(scopedLocalTopics.map((topic) => topic.id));
    const apiTopics = (forumTopicsData?.results || [])
      .map((topic) => {
        const authorName =
          `${topic.author.first_name} ${topic.author.last_name}`.trim();

        return {
          id: topic.id,
          forumId: activeForumId,
          title: topic.title,
          content: topic.content,
          authorId: authorName || topic.author.id,
          createdAt: topic.created_at,
          replyCount: topic.reply_count,
          viewCount: topic.view_count,
          lastActivity: formatTopicActivity(topic.last_activity_at, localeCode),
          isPinned: topic.is_pinned,
          status: "approved" as const,
          attachments: topic.attachment,
        };
      })
      .filter((topic) => !localTopicIds.has(topic.id));

    return [...scopedLocalTopics, ...apiTopics].filter(
      (topic) => !hiddenTopicIds.includes(topic.id),
    );
  }, [activeForumId, forumTopicsData, hiddenTopicIds, localTopics, localeCode]);

  // Derived data
  const filteredTopics = useMemo(() => {
    if (view === "forums") return topics.slice(0, 5);
    return topics;
  }, [topics, view]);

  const totalTopicPages = forumTopicsData
    ? Math.max(
        1,
        forumTopicsData.total_pages ||
          Math.ceil(
            forumTopicsData.total /
              (forumTopicsData.page_size || TOPICS_PAGE_SIZE),
          ),
      )
    : 1;

  const totalPostPages = topicPostsData
    ? Math.max(
        1,
        topicPostsData.total_pages ||
          Math.ceil(
            topicPostsData.total /
              (topicPostsData.page_size || POSTS_PAGE_SIZE),
          ),
      )
    : 1;

  const selectedForum = useMemo(
    () => forums.find((f) => f.id === selectedForumId),
    [forums, selectedForumId],
  );

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId),
    [topics, selectedTopicId],
  );

  const topicPosts = useMemo<Post[]>(() => {
    const scopedLocalPosts = localPosts.filter(
      (post) => post.topicId === selectedTopicId,
    );
    const localPostIds = new Set(scopedLocalPosts.map((post) => post.id));
    const apiPosts = (topicPostsData?.results || [])
      .map((post) => {
        const authorName =
          `${post.author.first_name} ${post.author.last_name}`.trim();

        return {
          id: post.id,
          topicId: selectedTopicId || "",
          authorId: authorName || post.author.id,
          authorUserId: post.author.id,
          content: post.content,
          createdAt: post.created_at,
          status: post.moderation_status,
          attachments: post.attachment,
        };
      })
      .filter((post) => !localPostIds.has(post.id));

    return [...apiPosts, ...scopedLocalPosts];
  }, [localPosts, selectedTopicId, topicPostsData]);

  // Handlers
  const handleNavigateToForum = (id: string) => {
    navigate(`/forums/${id}`);
    window.scrollTo(0, 0);
  };

  const handleNavigateToTopic = (id: string) => {
    const topic = topics.find((t) => t.id === id);
    if (topic) {
      navigate(`/forums/${topic.forumId}/topics/${id}`);
      window.scrollTo(0, 0);
    }
  };

  const handleBack = () => {
    if (view === "posts") {
      navigate(selectedForumId ? `/forums/${selectedForumId}` : "/forums");
    } else if (view === "topics") {
      navigate("/forums");
    }
    window.scrollTo(0, 0);
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createForumTopic({
        forum_id: formData.forumId,
        title: formData.title,
        content: formData.content,
        files: topicFiles,
      }).unwrap();

      setFormData({
        title: "",
        content: "",
        forumId: selectedForumId || forums[0]?.id || "",
      });
      setTopicFiles([]);
      setIsModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to create topic", error);
    }
  };

  const handleAddForum = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await createForum({
        name: newForumData.name,
        author_name: newForumData.author_name,
        description: newForumData.description,
        forum_type: newForumData.type,
      }).unwrap();

      setNewForumData({
        name: "",
        author_name: "",
        description: "",
        type: "general",
      });
      setIsNewForumModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to create forum", error);
    }
  };

  const handleOpenEditForum = (
    event: React.MouseEvent<HTMLButtonElement>,
    forum: ForumWithMeta,
  ) => {
    event.stopPropagation();
    setEditForumData({
      id: forum.id,
      name: forum.name,
      author_name: forum.author_name || "",
      description: forum.description || "",
      type: forum.type || "general",
    });
    setIsEditForumModalOpen(true);
  };

  const handleUpdateForum = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await updateForum({
        forum_id: editForumData.id,
        name: editForumData.name,
        author_name: editForumData.author_name,
        description: editForumData.description,
        forum_type: editForumData.type,
      }).unwrap();

      setIsEditForumModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to update forum", error);
    }
  };

  const handleSetPermission = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await setForumPermission({
        forum_id: permissionData.forumIds,
        role: permissionData.roles,
        can_read: permissionData.canRead,
        can_post: permissionData.canPost,
      }).unwrap();

      setIsPermissionModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to set forum permission", error);
    }
  };

  const handleOpenEditTopic = (
    event: React.MouseEvent<HTMLButtonElement>,
    topic: Topic,
  ) => {
    event.stopPropagation();
    setEditTopicData({
      id: topic.id,
      forumId: topic.forumId,
      title: topic.title,
      content: topic.content || "",
      attachments: topic.attachments || [],
    });
    setEditTopicFiles([]);

    setIsEditTopicModalOpen(true);
  };

  const handleUpdateTopic = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await updateTopic({
        topic_id: editTopicData.id,
        forum_id: editTopicData.forumId,
        title: editTopicData.title,
        content: editTopicData.content,
        files: [...editTopicData.attachments, ...editTopicFiles],
      }).unwrap();

      setLocalTopics((prev) =>
        prev.map((topic) =>
          topic.id === editTopicData.id
            ? {
                ...topic,
                title: editTopicData.title,
                content: editTopicData.content,
              }
            : topic,
        ),
      );
      setEditTopicFiles([]);
      setIsEditTopicModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to update topic", error);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTopicId) return;

    try {
      await createTopicPost({
        topic_id: selectedTopicId,
        forum_id: selectedForumId || undefined,
        content: replyText,
        files: replyFiles,
      }).unwrap();

      setReplyText("");
      setReplyFiles([]);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to create post", error);
    }
  };

  const handleOpenEditPost = (
    event: React.MouseEvent<HTMLButtonElement>,
    post: Post,
  ) => {
    event.stopPropagation();
    setEditPostData({
      id: post.id,
      topicId: post.topicId,
      forumId: selectedForumId || "",
      content: post.content,
      attachments: post.attachments || [],
    });
    setEditPostFiles([]);
    setIsEditPostModalOpen(true);
  };

  const handleEditPostFilesChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextFiles = Array.from(event.target.files || []);

    if (!nextFiles.length) {
      return;
    }

    setEditPostFiles((prev) => {
      const existingKeys = new Set(
        prev.map((file) => `${file.name}-${file.size}-${file.lastModified}`),
      );

      const uniqueNextFiles = nextFiles.filter((file) => {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        return !existingKeys.has(key);
      });

      return [...prev, ...uniqueNextFiles];
    });

    event.target.value = "";
  };

  const handleRemoveEditPostFile = (indexToRemove: number) => {
    setEditPostFiles((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await updatePost({
        post_id: editPostData.id,
        topic_id: editPostData.topicId,
        forum_id: editPostData.forumId || undefined,
        content: editPostData.content,
        files: editPostFiles,
      }).unwrap();

      setLocalPosts((prev) =>
        prev.map((post) =>
          post.id === editPostData.id
            ? {
                ...post,
                content: editPostData.content,
              }
            : post,
        ),
      );
      setEditPostFiles([]);
      setIsEditPostModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to update post", error);
    }
  };

  const handleReplyFilesChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextFiles = Array.from(event.target.files || []);

    if (!nextFiles.length) {
      return;
    }

    setReplyFiles((prev) => {
      const existingKeys = new Set(
        prev.map((file) => `${file.name}-${file.size}-${file.lastModified}`),
      );
      const uniqueNextFiles = nextFiles.filter((file) => {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        return !existingKeys.has(key);
      });

      return [...prev, ...uniqueNextFiles];
    });

    event.target.value = "";
  };

  const handleRemoveReplyFile = (indexToRemove: number) => {
    setReplyFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleTopicFilesChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextFiles = Array.from(event.target.files || []);

    if (!nextFiles.length) {
      return;
    }

    setTopicFiles((prev) => {
      const existingKeys = new Set(
        prev.map((file) => `${file.name}-${file.size}-${file.lastModified}`),
      );
      const uniqueNextFiles = nextFiles.filter((file) => {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        return !existingKeys.has(key);
      });

      return [...prev, ...uniqueNextFiles];
    });

    event.target.value = "";
  };

  const handleRemoveTopicFile = (indexToRemove: number) => {
    setTopicFiles((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleEditTopicFilesChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const nextFiles = Array.from(event.target.files || []);

    if (!nextFiles.length) {
      return;
    }

    setEditTopicFiles((prev) => {
      const existingKeys = new Set(
        prev.map((file) => `${file.name}-${file.size}-${file.lastModified}`),
      );
      const uniqueNextFiles = nextFiles.filter((file) => {
        const key = `${file.name}-${file.size}-${file.lastModified}`;
        return !existingKeys.has(key);
      });

      return [...prev, ...uniqueNextFiles];
    });

    event.target.value = "";
  };

  const handleRemoveEditTopicFile = (index: number) => {
    setEditTopicFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingAttachment = (urlToRemove: string) => {
    setEditTopicData((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((url) => url !== urlToRemove),
    }));
  };

  const handleTogglePin = async (
    event: React.MouseEvent<HTMLButtonElement>,
    topic: Topic,
  ) => {
    event.stopPropagation();
    setPinningTopicId(topic.id);

    try {
      await pinTopic({
        topic_id: topic.id,
        forum_id: topic.forumId,
        pinned: !topic.isPinned,
      }).unwrap();

      setLocalTopics((prev) => {
        const hasLocalTopic = prev.some((item) => item.id === topic.id);

        if (hasLocalTopic) {
          return prev.map((item) =>
            item.id === topic.id
              ? { ...item, isPinned: !topic.isPinned }
              : item,
          );
        }

        return [{ ...topic, isPinned: !topic.isPinned }, ...prev];
      });
    } catch (error) {
      console.error("Failed to pin topic", error);
    } finally {
      setPinningTopicId(null);
    }
  };

  const isDeletingItem = isDeletingForum || isDeletingTopic || isDeletingPost;

  const confirmDeleteForum = (
    event: React.MouseEvent<HTMLButtonElement>,
    forumId: string,
  ) => {
    event.stopPropagation();
    setDeleteTarget({ kind: "forum", id: forumId });
    setIsConfirmOpen(true);
  };

  const confirmDeleteTopic = (
    event: React.MouseEvent<HTMLButtonElement>,
    topicId: string,
    forumId?: string,
  ) => {
    event.stopPropagation();
    setDeleteTarget({ kind: "topic", id: topicId, forumId });
    setIsConfirmOpen(true);
  };

  const confirmDeletePost = (
    event: React.MouseEvent<HTMLButtonElement>,
    postId: string,
    topicId: string,
    forumId?: string,
  ) => {
    event.stopPropagation();
    setDeleteTarget({ kind: "post", id: postId, topicId, forumId });
    setIsConfirmOpen(true);
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;

    try {
      if (deleteTarget.kind === "forum") {
        await deleteForum(deleteTarget.id).unwrap();

        if (selectedForumId === deleteTarget.id) {
          navigate("/forums");
        }
      }

      if (deleteTarget.kind === "topic") {
        await deleteTopic({
          topic_id: deleteTarget.id,
          forum_id: deleteTarget.forumId,
        }).unwrap();

        setLocalTopics((prev) =>
          prev.filter((topic) => topic.id !== deleteTarget.id),
        );
        setHiddenTopicIds((prev) =>
          prev.includes(deleteTarget.id) ? prev : [...prev, deleteTarget.id],
        );
        setLocalPosts((prev) =>
          prev.filter((post) => post.topicId !== deleteTarget.id),
        );

        if (selectedTopicId === deleteTarget.id) {
          navigate(selectedForumId ? `/forums/${selectedForumId}` : "/forums");
        }
      }

      if (deleteTarget.kind === "post") {
        await deletePost({
          post_id: deleteTarget.id,
          topic_id: deleteTarget.topicId,
          forum_id: deleteTarget.forumId,
        }).unwrap();

        setLocalPosts((prev) =>
          prev.filter((post) => post.id !== deleteTarget.id),
        );
      }

      setDeleteTarget(null);
      setIsConfirmOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to delete forum item", error);
    }
  };

  const isAdmin = user?.role === UserRole.ADMIN;
  const isModerator = user?.role === UserRole.MODERATOR;
  const currentUserId = user?.id || currentUserProfile?.id;
  const currentUserDisplayName =
    `${user?.firstName || user?.first_name || ""} ${
      user?.lastName || user?.last_name || ""
    }`.trim();
  const canManageAllForumContent = isAdmin;
  const canManagePost = (post: Post) =>
    isAdmin ||
    isModerator ||
    currentUserId === post.authorUserId ||
    (!!currentUserDisplayName && currentUserDisplayName === post.authorId);
  const canCreateForum = isAdmin;
  const canCreateTopic = isAdmin || isModerator;
  const canPostMessage =
    isAdmin || isModerator || user?.role === UserRole.MEMBRE;

  return (
    <div className="p-8 space-y-8 text-slate-900">
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 font-bold"
          >
            <CheckCircle2 className="w-5 h-5" />
            {translate("forumsPage.success")}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {view !== "forums" && (
            <button
              onClick={handleBack}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-slate-600" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-3 mb-1">
              {view === "forums" && (
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
                  {translate("forumsPage.discussionForums")}
                </h2>
              )}
              {view === "topics" && (
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                  {selectedForum?.name} {translate("forumsPage.forum")}
                </h2>
              )}
              {view === "posts" && (
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 leading-tight">
                  {selectedTopic?.title}
                </h2>
              )}
            </div>
            <nav className="flex items-center gap-2 text-xs text-slate-400 font-bold uppercase tracking-wider">
              <span
                className={
                  view === "forums"
                    ? "text-primary"
                    : "hover:text-slate-600 cursor-pointer"
                }
                onClick={() => {
                  navigate("/forums");
                }}
              >
                {translate("forumsPage.forums")}
              </span>
              {selectedForum && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <span
                    className={
                      view === "topics"
                        ? "text-primary"
                        : "hover:text-slate-600 cursor-pointer"
                    }
                    onClick={() => {
                      navigate(
                        selectedForumId
                          ? `/forums/${selectedForumId}`
                          : "/forums",
                      );
                    }}
                  >
                    {selectedForum.name}
                  </span>
                </>
              )}
              {selectedTopic && (
                <>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-slate-900">
                    {translate("forumsPage.discussion")}
                  </span>
                </>
              )}
            </nav>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {view === "forums" && (isAdmin || isModerator) && (
            <>
              <button
                onClick={() => setIsNewForumModalOpen(true)}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm active:scale-95"
              >
                <MessageSquare className="w-5 h-5 text-primary" />
                {translate("forumsPage.newForum")}
              </button>
              <button
                onClick={() => setIsPermissionModalOpen(true)}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm active:scale-95"
              >
                <Shield className="w-5 h-5 text-primary" />
                {translate("forumsPage.permission")}
              </button>
            </>
          )}

          {view !== "posts" && (
            <button
              onClick={() => {
                setFormData((prev) => ({
                  ...prev,
                  forumId: selectedForumId || forums[0]?.id || "",
                }));
                setIsModalOpen(true);
              }}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95"
            >
              <Plus className="w-5 h-5" />
              {translate("forumsPage.newTopic")}
            </button>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {/* VIEW: FORUMS LIST */}
            {view === "forums" && (
              <motion.div
                key="forums-list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {isForumsLoading && !forums.length ? (
                  <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                    <p className="text-slate-400 font-medium">
                      {translate("forumsPage.loading")}
                    </p>
                  </div>
                ) : (
                  forums.map((forum) => (
                    <motion.div
                      key={forum.id}
                      whileHover={{ x: 5 }}
                      onClick={() => handleNavigateToForum(forum.id)}
                      className={`bg-white p-6 rounded-2xl border-l-[6px] ${forum.color} shadow-sm flex items-center justify-between gap-4 group cursor-pointer hover:shadow-md transition-all`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold group-hover:text-primary-dark transition-colors text-slate-900">
                            {forum.name}
                          </h3>
                          {forum.featured && (
                            <Star className="w-4 h-4 text-primary fill-primary" />
                          )}
                        </div>
                        <p className="text-slate-500 text-sm mt-1">
                          {forum.description}
                        </p>
                        {forum.author_name && (
                          <p className="text-primary text-[10px] font-black uppercase tracking-widest mt-2">
                            {translate("forumsPage.responsible", {
                              name: forum.author_name,
                            })}
                          </p>
                        )}
                        <div className="flex items-center gap-6 mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-left">
                          <span className="flex items-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5" />{" "}
                            {forum.topics} {translate("forumsPage.topics")}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5" />{" "}
                            {forum.posts} {translate("forumsPage.posts")}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {canManageAllForumContent && (
                          <>
                            <button
                              type="button"
                              onClick={(event) =>
                                handleOpenEditForum(event, forum)
                              }
                              className="p-2 rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(event) =>
                                confirmDeleteForum(event, forum.id)
                              }
                              className="p-2 rounded-full bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <div className="p-2 rounded-full bg-slate-50 text-slate-400 group-hover:bg-primary group-hover:text-slate-900 transition-colors">
                          <ArrowRight className="w-6 h-6" />
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </motion.div>
            )}

            {/* VIEW: TOPICS LIST */}
            {view === "topics" && (
              <motion.div
                key="topics-list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-4"
              >
                {(isTopicsLoading || isTopicsFetching) &&
                !filteredTopics.length ? (
                  <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                    <p className="text-slate-400 font-medium">
                      {translate("forumsPage.loading")}
                    </p>
                  </div>
                ) : filteredTopics.length > 0 ? (
                  <>
                    {filteredTopics.map((topic) => (
                      <motion.div
                        key={topic.id}
                        onClick={() => handleNavigateToTopic(topic.id)}
                        className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between group cursor-pointer hover:shadow-md transition-all"
                      >
                        <div className="flex-1">
                          <h3 className="text-lg font-bold group-hover:text-primary-dark transition-colors text-slate-900 leading-tight">
                            {topic.title}
                          </h3>
                          <div className="flex items-center gap-4 mt-3 text-[10px] text-slate-400 font-bold uppercase tracking-tight text-left">
                            <span className="flex items-center gap-1">
                              <UserIcon className="w-3 h-3" /> {topic.authorId}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {topic.lastActivity}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageCircle className="w-3.5 h-3.5" />{" "}
                              {topic.replyCount}{" "}
                              {translate("forumsPage.replies")}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" /> {topic.viewCount}{" "}
                              {translate("forumsPage.views")}
                            </span>
                            <button
                              type="button"
                              onClick={(event) => handleTogglePin(event, topic)}
                              disabled={
                                isPinningTopic && pinningTopicId === topic.id
                              }
                              className={`inline-flex items-center gap-1 transition-colors ${
                                topic.isPinned
                                  ? "text-primary"
                                  : "text-slate-400 hover:text-primary"
                              }`}
                            >
                              <Pin
                                className={`w-3.5 h-3.5 ${
                                  topic.isPinned ? "fill-primary" : ""
                                }`}
                              />
                              {topic.isPinned
                                ? translate("forumsPage.pinned")
                                : translate("forumsPage.pin")}
                            </button>
                            {canManageAllForumContent && (
                              <>
                                <button
                                  type="button"
                                  onClick={(event) =>
                                    handleOpenEditTopic(event, topic)
                                  }
                                  className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 transition-colors"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                  {translate("common.edit")}
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) =>
                                    confirmDeleteTopic(
                                      event,
                                      topic.id,
                                      topic.forumId,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-slate-400 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  {translate("common.delete")}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="ml-4 p-2 rounded-full bg-slate-50 text-slate-400 group-hover:bg-primary group-hover:text-slate-900 transition-colors">
                          <ArrowRight className="w-5 h-5" />
                        </div>
                      </motion.div>
                    ))}
                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {translate("forumsPage.showingTopics", {
                          count: filteredTopics.length,
                          total: forumTopicsData?.total || 0,
                        })}
                        {isTopicsFetching && !isTopicsLoading
                          ? translate("forumsPage.refreshing")
                          : ""}
                      </p>
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          {translate("forumsPage.pageOf", {
                            current: topicPage,
                            total: totalTopicPages,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setTopicPage((currentPage) =>
                              Math.max(1, currentPage - 1),
                            )
                          }
                          className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                          disabled={topicPage <= 1 || isTopicsFetching}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTopicPage((currentPage) =>
                              Math.min(totalTopicPages, currentPage + 1),
                            )
                          }
                          className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                          disabled={
                            topicPage >= totalTopicPages || isTopicsFetching
                          }
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                    <p className="text-slate-400 font-medium">
                      {translate("forumsPage.noTopicsYet")}
                    </p>
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="mt-4 text-primary font-bold hover:underline"
                    >
                      {translate("forumsPage.beFirstToPost")}
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* VIEW: POSTS (THREAD) */}
            {view === "posts" && selectedTopic && (
              <motion.div
                key="posts-list"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Topic Original Content */}
                {selectedTopic && (
                  <div className="flex gap-4 pb-6 border-b-2 border-slate-100">
                    <div className="shrink-0">
                      <div className="w-12 h-12 bg-primary/20 rounded-2xl flex items-center justify-center font-bold text-primary-dark text-lg">
                        {selectedTopic.authorId.substring(0, 2).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1 space-y-4">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-slate-900">
                          {selectedTopic.authorId}
                          <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary-dark text-[8px] uppercase font-black rounded-md">
                            {translate("forumsPage.originalPoster")}
                          </span>
                        </h4>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">
                          {formatTopicActivity(
                            selectedTopic.createdAt,
                            localeCode,
                          )}
                        </span>
                      </div>
                      <div className="text-slate-800 leading-relaxed font-medium bg-white p-6 rounded-2xl border-2 border-primary/20 shadow-sm shadow-primary/5">
                        {selectedTopic.content}
                      </div>
                      {!!selectedTopic.attachments?.length && (
                        <div className="flex flex-wrap gap-2">
                          {selectedTopic.attachments.map(
                            (attachment, attachmentIndex) => (
                              <a
                                key={`topic-attachment-${attachmentIndex}`}
                                href={attachment}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                                {translate("forumsPage.attachment", {
                                  count: attachmentIndex + 1,
                                })}
                              </a>
                            ),
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {(isPostsLoading || isPostsFetching) && !topicPosts.length ? (
                  <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                    <p className="text-slate-400 font-medium">
                      {translate("forumsPage.loading")}
                    </p>
                  </div>
                ) : (
                  <>
                    {topicPosts.map((post, index) => (
                      <div
                        key={post.id}
                        className={`flex gap-4 ${index === 0 ? "" : "pt-6 border-t border-slate-100"}`}
                      >
                        <div className="shrink-0">
                          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-bold text-slate-600 text-lg">
                            {post.authorId.substring(0, 2).toUpperCase()}
                          </div>
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex justify-between items-center">
                            <h4 className="font-bold text-slate-900">
                              {post.authorId}
                            </h4>
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] text-slate-400 font-bold uppercase">
                                {formatTopicActivity(post.createdAt, localeCode)}
                              </span>
                              {canManagePost(post) && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(event) =>
                                      handleOpenEditPost(event, post)
                                    }
                                    className="text-slate-300 hover:text-slate-600 transition-colors"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) =>
                                      confirmDeletePost(
                                        event,
                                        post.id,
                                        post.topicId,
                                        selectedForumId || undefined,
                                      )
                                    }
                                    className="text-slate-300 hover:text-red-500 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-slate-600 leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            {post.content}
                          </div>
                          {!!post.attachments?.length && (
                            <div className="flex flex-wrap gap-2">
                              {post.attachments.map(
                                (attachment, attachmentIndex) => (
                                  <a
                                    key={`${post.id}-${attachmentIndex}`}
                                    href={attachment}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                  >
                                    <Paperclip className="w-3.5 h-3.5" />
                                    {translate("forumsPage.attachment", {
                                      count: attachmentIndex + 1,
                                    })}
                                  </a>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {translate("forumsPage.showingReplies", {
                          count: topicPosts.length,
                          total: topicPostsData?.total || 0,
                        })}
                        {isPostsFetching && !isPostsLoading
                          ? translate("forumsPage.refreshing")
                          : ""}
                      </p>
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          {translate("forumsPage.pageOf", {
                            current: postPage,
                            total: totalPostPages,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPostPage((currentPage) =>
                              Math.max(1, currentPage - 1),
                            )
                          }
                          className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                          disabled={postPage <= 1 || isPostsFetching}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPostPage((currentPage) =>
                              Math.min(totalPostPages, currentPage + 1),
                            )
                          }
                          className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                          disabled={postPage >= totalPostPages || isPostsFetching}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* Reply area */}
                <div className="mt-12 space-y-4">
                  <div className="flex gap-4">
                    <div className="shrink-0 mt-2">
                      <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center font-bold text-primary-dark">
                        {user?.avatarInitials}
                      </div>
                    </div>
                    <form onSubmit={handleReply} className="flex-1 space-y-3">
                      <TiptapEditor
                        content={replyText}
                        onChange={(content) => setReplyText(content)}
                        placeholder={translate("forumsPage.replyPlaceholder")}
                        onImageUpload={handleImageUpload}
                      />
                      <div className="flex items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer">
                          <Paperclip className="w-4 h-4 text-primary" />
                          {translate("forumsPage.addFiles")}
                          <input
                            type="file"
                            multiple
                            accept="image/*,video/*,.pdf,application/pdf"
                            onChange={handleReplyFilesChange}
                            className="hidden"
                          />
                        </label>
                        {!!replyFiles.length && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {translate("forumsPage.filesSelected", {
                              count: replyFiles.length,
                            })}
                          </span>
                        )}
                      </div>
                      {!!replyFiles.length && (
                        <div className="flex flex-wrap gap-2">
                          {replyFiles.map((file, index) => (
                            <button
                              key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                              type="button"
                              onClick={() => handleRemoveReplyFile(index)}
                              className="inline-flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                              <Paperclip className="w-3.5 h-3.5 text-primary" />
                              <span className="max-w-40 truncate">
                                {file.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={!replyText.trim() || isCreatingPost}
                          className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:scale-100"
                        >
                          <Send className="w-4 h-4" />
                          {isCreatingPost
                            ? translate("forumsPage.sending")
                            : translate("forumsPage.reply")}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16" />
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 relative">
              <Pin className="w-5 h-5 text-primary" />
              {translate("forumsPage.pinnedDiscussions")}
            </h3>
            <div className="space-y-4 relative">
              {pinnedTopics.length > 0 ? (
                pinnedTopics.map((topic) => (
                  <div
                    key={topic.id}
                    onClick={() => {
                      navigate(`/forums/${topic.forum.id}/topics/${topic.id}`);
                      window.scrollTo(0, 0);
                    }}
                    className="group cursor-pointer"
                  >
                    <h4 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                      {topic.title}
                    </h4>
                    <p className="text-[10px] text-slate-500 uppercase font-bold mt-1">
                      {topic.author.first_name} •{" "}
                      {formatTopicActivity(topic.last_activity_at, localeCode)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-slate-500">
                  {translate("forumsPage.noPinnedDiscussions")}
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-4 text-slate-900">
              {translate("forumsPage.latestActivity")}
            </h3>
            <div className="space-y-6">
              {(isTopicsLoading || isTopicsFetching) && !topics.length ? (
                <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center">
                  <p className="text-slate-400 font-medium">
                    {translate("forumsPage.loading")}
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {topics.slice(0, 5).map((topic) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      key={topic.id}
                      onClick={() => handleNavigateToTopic(topic.id)}
                      className="space-y-2 group relative group cursor-pointer"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-500 uppercase tracking-tighter">
                          {forums.find((f) => f.id === topic.forumId)?.name ||
                            translate("forumsPage.general")}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {topic.lastActivity}
                          </span>
                          {canManageAllForumContent && (
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                              <button
                                onClick={(e) => handleOpenEditTopic(e, topic)}
                                className="text-slate-300 hover:text-slate-600 transition-all"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) =>
                                  confirmDeleteTopic(e, topic.id, topic.forumId)
                                }
                                className="text-slate-300 hover:text-red-500 transition-all"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <h4 className="text-sm font-bold group-hover:text-primary-dark transition-colors leading-snug text-slate-900">
                        {topic.title}
                      </h4>
                      <div className="flex items-center gap-4 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" />{" "}
                          {topic.replyCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {topic.viewCount}
                        </span>
                        <span className="text-slate-900 ml-auto">
                          {topic.authorId}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
            <button
              onClick={() => navigate("/forums")}
              className="w-full mt-6 py-3 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-all"
            >
              {translate("forumsPage.viewAllForums")}
            </button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={translate("forumsPage.newDiscussionTopic")}
      >
        <form onSubmit={handleAddTopic} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.discussionTitle")}
            </label>
            <input
              required
              autoFocus
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.forum")}
            </label>
            <select
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={formData.forumId}
              onChange={(e) =>
                setFormData({ ...formData, forumId: e.target.value })
              }
            >
              {forums.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.content")}
            </label>
            <TiptapEditor
              content={formData.content}
              onChange={(content) =>
                setFormData({ ...formData, content: content })
              }
              placeholder={translate("forumsPage.topicContentPlaceholder")}
              onImageUpload={handleImageUpload}
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              {translate("forumsPage.attachments")}
            </label>
            <div className="flex flex-wrap gap-2">
              {topicFiles.map((file, index) => (
                <div
                  key={index}
                  className="group relative flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl"
                >
                  <Paperclip className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-bold text-slate-600 truncate max-w-[120px]">
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTopicFile(index)}
                    className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-full transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <label className="cursor-pointer flex items-center gap-2 bg-slate-50 border border-slate-200 border-dashed hover:border-primary hover:bg-primary/5 px-4 py-2 rounded-xl transition-all group">
                <Plus className="w-4 h-4 text-slate-400 group-hover:text-primary" />
                <span className="text-xs font-bold text-slate-500 group-hover:text-primary">
                  {translate("forumsPage.addFile")}
                </span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleTopicFilesChange}
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={isCreatingTopic}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4"
          >
            {isCreatingTopic
              ? translate("forumsPage.publishing")
              : translate("forumsPage.publishTopic")}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isNewForumModalOpen}
        onClose={() => setIsNewForumModalOpen(false)}
        title={translate("forumsPage.createNewForum")}
      >
        <form onSubmit={handleAddForum} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.forumName")}
            </label>
            <input
              required
              autoFocus
              type="text"
              placeholder={translate("forumsPage.forumNamePlaceholder")}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={newForumData.name}
              onChange={(e) =>
                setNewForumData({ ...newForumData, name: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.type")}
            </label>
            <select
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={newForumData.type}
              onChange={(e) =>
                setNewForumData({ ...newForumData, type: e.target.value })
              }
            >
              <option value="general">
                {translate("forumsPage.typeGeneral")}
              </option>
              <option value="professionnel">
                {translate("forumsPage.typeProfessional")}
              </option>
              <option value="commission">
                {translate("forumsPage.typeCommission")}
              </option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.responsibleAuthor")}
            </label>
            <input
              type="text"
              placeholder={translate("forumsPage.authorPlaceholder")}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={newForumData.author_name}
              onChange={(e) =>
                setNewForumData({
                  ...newForumData,
                  author_name: e.target.value,
                })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.description")}
            </label>
            <TiptapEditor
              content={newForumData.description}
              onChange={(content) =>
                setNewForumData({
                  ...newForumData,
                  description: content,
                })
              }
              placeholder={translate("forumsPage.forumDescriptionPlaceholder")}
              onImageUpload={handleImageUpload}
            />
          </div>
          <button
            type="submit"
            disabled={isCreatingForum}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 font-bold uppercase tracking-widest"
          >
            {isCreatingForum
              ? translate("forumsPage.creating")
              : translate("forumsPage.createForum")}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isEditForumModalOpen}
        onClose={() => setIsEditForumModalOpen(false)}
        title={translate("forumsPage.editForum")}
      >
        <form onSubmit={handleUpdateForum} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.forumName")}
            </label>
            <input
              required
              autoFocus
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={editForumData.name}
              onChange={(e) =>
                setEditForumData({ ...editForumData, name: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.type")}
            </label>
            <select
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={editForumData.type}
              onChange={(e) =>
                setEditForumData({ ...editForumData, type: e.target.value })
              }
            >
              <option value="general">
                {translate("forumsPage.typeGeneral")}
              </option>
              <option value="professionnel">
                {translate("forumsPage.typeProfessional")}
              </option>
              <option value="commission">
                {translate("forumsPage.typeCommission")}
              </option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.responsibleAuthor")}
            </label>
            <input
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={editForumData.author_name}
              onChange={(e) =>
                setEditForumData({
                  ...editForumData,
                  author_name: e.target.value,
                })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.description")}
            </label>
            <TiptapEditor
              content={editForumData.description}
              onChange={(content) =>
                setEditForumData({
                  ...editForumData,
                  description: content,
                })
              }
              onImageUpload={handleImageUpload}
            />
          </div>
          <button
            type="submit"
            disabled={isUpdatingForum}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 uppercase tracking-widest"
          >
            {isUpdatingForum
              ? translate("forumsPage.saving")
              : translate("forumsPage.saveForum")}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isPermissionModalOpen}
        onClose={() => setIsPermissionModalOpen(false)}
        title={translate("forumsPage.setForumPermission")}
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
            {translate("forumsPage.currentPermissions")}
            {permissionTab === "view" && (
              <motion.div
                layoutId="permissionTab"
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
            {translate("forumsPage.managePermissions")}
            {permissionTab === "edit" && (
              <motion.div
                layoutId="permissionTab"
                className="absolute -bottom-[1px] left-0 right-0 h-0.5 bg-primary"
              />
            )}
          </button>
        </div>

        {permissionTab === "view" ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("forumsPage.selectForumToView")}
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-lg text-left">
                {forums.map((forum) => (
                  <label
                    key={forum.id}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-md cursor-pointer transition-colors"
                  >
                    <input
                      type="radio"
                      name="view-forum-permission"
                      checked={permissionData.forumIds.includes(forum.id)}
                      onChange={() => {
                        setPermissionData({
                          ...permissionData,
                          forumIds: [forum.id],
                        });
                      }}
                      className="h-4 w-4 border-slate-300 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-medium text-slate-700">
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
                    {translate("forumsPage.permissionsFor", {
                      forum:
                        forums.find((f) => f.id === singleSelectedForumId)
                          ?.name || "",
                    })}
                  </label>
                  <button
                    onClick={() => setPermissionTab("edit")}
                    className="text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
                  >
                    {translate("forumsPage.editThese")}
                  </button>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                  {isLoadingCurrentPermissions ? (
                    <div className="p-8 flex justify-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-100/50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                          <th className="px-4 py-3 text-left">
                            {translate("forumsPage.role")}
                          </th>
                          <th className="px-4 py-3 text-center">
                            {translate("forumsPage.read")}
                          </th>
                          <th className="px-4 py-3 text-center">
                            {translate("forumsPage.post")}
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
                              {translatePermissionRole(p.role)}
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
              <div className="p-8 bg-slate-50 border border-slate-200 border-dashed rounded-2xl text-center">
                <Shield className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  {translate("forumsPage.selectForumPrompt")}
                </p>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSetPermission} className="space-y-4">
            <div className="space-y-2 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("forumsPage.selectForumsToUpdate")}
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-lg">
                {forums.map((forum) => (
                  <label
                    key={forum.id}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-md cursor-pointer transition-colors"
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
                    <span className="text-sm font-medium text-slate-700">
                      {forum.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("forumsPage.rolesToUpdate")}
              </label>
              <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                {[
                  {
                    value: "admin",
                    label: translate("forumsPage.roleAdmin"),
                  },
                  {
                    value: "moderator",
                    label: translate("forumsPage.roleModerator"),
                  },
                  {
                    value: "membre",
                    label: translate("forumsPage.roleMember"),
                  },
                  {
                    value: "auditeur",
                    label: translate("forumsPage.roleAuditeur"),
                  },
                  {
                    value: "comite_coproprietaire",
                    label: translate("forumsPage.roleComite"),
                  },
                  {
                    value: "partenaires_technicopro",
                    label: translate("forumsPage.rolePartenaires"),
                  },
                ].map((role) => (
                  <label
                    key={role.value}
                    className="flex items-center gap-2 p-2 hover:bg-white rounded-md cursor-pointer transition-colors"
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
                    <span className="text-sm font-medium text-slate-700">
                      {role.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("forumsPage.accessSettings")}
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center justify-between gap-4 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-white transition-colors">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {translate("forumsPage.canRead")}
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
                <label className="flex items-center justify-between gap-4 px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer hover:bg-white transition-colors">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    {translate("forumsPage.canPost")}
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
              className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition-all mt-4 uppercase tracking-[0.2em] shadow-xl"
            >
              {isSettingPermission
                ? translate("forumsPage.saving")
                : translate("forumsPage.applyBulkPermissions")}
            </button>
          </form>
        )}
      </Modal>

      {/* EDIT TOPIC MODAL */}
      <Modal
        isOpen={isEditTopicModalOpen}
        onClose={() => setIsEditTopicModalOpen(false)}
        title={translate("forumsPage.editTopic")}
      >
        <form onSubmit={handleUpdateTopic} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.discussionTitle")}
            </label>
            <input
              required
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={editTopicData.title}
              onChange={(e) =>
                setEditTopicData({ ...editTopicData, title: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.content")}
            </label>
            <TiptapEditor
              content={editTopicData.content}
              onChange={(content) =>
                setEditTopicData({ ...editTopicData, content: content })
              }
              onImageUpload={handleImageUpload}
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              {translate("forumsPage.attachments")}
            </label>
            <div className="flex flex-wrap gap-2">
              {/* Existing Attachments */}
              {editTopicData.attachments.map((url, index) => (
                <div
                  key={`existing-${index}`}
                  className="group relative flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-2 rounded-xl"
                >
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 hover:opacity-70 transition-opacity"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700 truncate max-w-[120px]">
                      {translate("forumsPage.existingFile", {
                        count: index + 1,
                      })}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveExistingAttachment(url)}
                    className="p-1 hover:bg-red-50 text-emerald-400 hover:text-red-500 rounded-full transition-colors"
                    title={translate("forumsPage.removeAttachment")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* New Files */}
              {editTopicFiles.map((file, index) => (
                <div
                  key={`new-${index}`}
                  className="group relative flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl"
                >
                  <Paperclip className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-bold text-slate-600 truncate max-w-[120px]">
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveEditTopicFile(index)}
                    className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-full transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <label className="cursor-pointer flex items-center gap-2 bg-slate-50 border border-slate-200 border-dashed hover:border-primary hover:bg-primary/5 px-4 py-2 rounded-xl transition-all group">
                <Plus className="w-4 h-4 text-slate-400 group-hover:text-primary" />
                <span className="text-xs font-bold text-slate-500 group-hover:text-primary">
                  {translate("forumsPage.addFile")}
                </span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleEditTopicFilesChange}
                />
              </label>
            </div>
          </div>
          <button
            type="submit"
            disabled={isUpdatingTopic}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 uppercase tracking-widest"
          >
            {isUpdatingTopic
              ? translate("forumsPage.saving")
              : translate("forumsPage.saveTopic")}
          </button>
        </form>
      </Modal>

      {/* EDIT REPLY MODAL */}
      <Modal
        isOpen={isEditPostModalOpen}
        onClose={() => setIsEditPostModalOpen(false)}
        title={translate("forumsPage.editReply")}
      >
        <form onSubmit={handleUpdatePost} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("forumsPage.content")}
            </label>
            <TiptapEditor
              content={editPostData.content}
              onChange={(content) =>
                setEditPostData({ ...editPostData, content: content })
              }
              onImageUpload={handleImageUpload}
            />
          </div>
          {!!editPostData.attachments.length && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("forumsPage.existingAttachments")}
              </label>
              <div className="flex flex-wrap gap-2">
                {editPostData.attachments.map((attachment, index) => (
                  <a
                    key={`${editPostData.id}-attachment-${index}`}
                    href={attachment}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    {translate("forumsPage.attachment", {
                      count: index + 1,
                    })}
                  </a>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-3">
            <label className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer">
              <Paperclip className="w-4 h-4 text-primary" />
              {translate("forumsPage.addFiles")}
              <input
                type="file"
                multiple
                accept="image/*,video/*,.pdf,application/pdf"
                onChange={handleEditPostFilesChange}
                className="hidden"
              />
            </label>
            {!!editPostFiles.length && (
              <div className="flex flex-wrap gap-2">
                {editPostFiles.map((file, index) => (
                  <button
                    key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                    type="button"
                    onClick={() => handleRemoveEditPostFile(index)}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-primary" />
                    <span className="max-w-40 truncate">{file.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!editPostData.content.trim() || isUpdatingPost}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 uppercase tracking-widest disabled:opacity-50"
          >
            {isUpdatingPost
              ? translate("forumsPage.saving")
              : translate("forumsPage.saveReply")}
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDeleteItem}
        title={
          deleteTarget?.kind === "forum"
            ? translate("forumsPage.deleteForum")
            : deleteTarget?.kind === "post"
              ? translate("forumsPage.deleteReply")
              : translate("forumsPage.deleteDiscussion")
        }
        message={
          deleteTarget?.kind === "forum"
            ? translate("forumsPage.deleteForumMessage")
            : deleteTarget?.kind === "post"
              ? translate("forumsPage.deleteReplyMessage")
              : translate("forumsPage.deleteDiscussionMessage")
        }
        isLoading={isDeletingItem}
      />
    </div>
  );
}
