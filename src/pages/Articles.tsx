import React, { useState, useEffect } from "react";
import {
  FileText,
  Clock,
  User,
  Trash2,
  Edit2,
  Newspaper,
  CheckCircle2,
  Grid,
  Youtube,
  Upload,
  X,
  File as FileIcon,
  Globe,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";
import TiptapEditor from "../components/ui/TiptapEditor";
import { useI18n } from "../i18n";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { UserRole } from "../types";
import type { Article as ApiArticle } from "../redux/features/articles/articleTypes";
import {
  useGetArticlesQuery,
  useGetArticleCategoriesQuery,
  useCreateArticleMutation,
  useUpdateArticleMutation,
  useCreateArticleCategoryMutation,
  useGetArticleByIdQuery,
  useDeleteArticleMutation,
  usePublishArticleMutation,
  useUploadFileMutation,
} from "../redux/features/articles/articlesApi";

const ARTICLES_PAGE_SIZE = 20;

const ArticleCard = ({ 
  article, 
  canCreateArticle, 
  handlePublish, 
  handleOpenModal, 
  confirmDelete, 
  navigate,
  currentUser
}: { 
  article: any, 
  canCreateArticle: boolean, 
  handlePublish: (id: string) => void, 
  handleOpenModal: (article: any) => void, 
  confirmDelete: (id: string) => void,
  navigate: (path: string) => void,
  currentUser: any
}) => {
  const { translate } = useI18n();
  const [imgError, setImgError] = useState(false);
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isModerator = currentUser?.role === UserRole.MODERATOR;
  const defaultAuthor = translate("articlesPage.defaultAuthor");
  const isAuthor =
    (currentUser?.id || currentUser?.user_id) === article.author_id ||
    (article.author !== defaultAuthor &&
      article.author === `${currentUser?.firstName} ${currentUser?.lastName}`);
  const canManage = canCreateArticle || isAuthor;
  const imageUrl = article.structured_fields?.file_urls?.find((url: string) => 
    url.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i)
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      onClick={() => navigate(`/articles/${article.id}`)}
      className="flex flex-col h-full group bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="h-40 bg-slate-100 overflow-hidden relative">
        {!imgError && imageUrl ? (
          <img 
            src={imageUrl} 
            alt={article.title}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-primary flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
            <span className="text-2xl font-black text-slate-900 tracking-tighter select-none">
              ARCHICOPRO
            </span>
          </div>
        )}
        <div className="absolute top-2 right-2 flex gap-1">
          {canManage && (
            <>
              {(isAdmin || isModerator || isAuthor) && article.status !== 'published' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePublish(article.id);
                  }}
                  title={translate("articlesPage.publishArticle")}
                  className="p-2 bg-white/90 backdrop-blur rounded-lg text-slate-600 hover:text-emerald-600 shadow-sm transition-colors"
                >
                  <Globe className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(article);
                }}
                title={translate("articlesPage.editArticle")}
                className="p-2 bg-white/90 backdrop-blur rounded-lg text-slate-600 hover:text-primary-dark shadow-sm transition-colors"
              >
                <Edit2 className="w-3 h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  confirmDelete(article.id);
                }}
                title={translate("articlesPage.deleteArticle")}
                className="p-2 bg-white/90 backdrop-blur rounded-lg text-slate-600 hover:text-red-600 shadow-sm transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="p-5 flex-1 flex flex-col text-left">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold text-primary-dark uppercase tracking-widest">
            {article.category}
          </span>
          <span className="text-[10px] text-slate-400 font-medium">
            {article.date}
          </span>
        </div>
        <h3 className="text-sm font-bold leading-snug group-hover:text-primary-dark transition-colors line-clamp-2">
          {article.title}
        </h3>
      </div>
    </motion.div>
  );
};

export default function Articles() {
  const { localeCode, translate } = useI18n();
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;
  const isModerator = user?.role === UserRole.MODERATOR;
  const canCreateArticle = isAdmin || isModerator;
  const canManageCategories = isAdmin;

  const navigate = useNavigate();
  const [publishedPage, setPublishedPage] = useState(1);
  const [draftPage, setDraftPage] = useState(1);

  const {
    data: featuredPublishedData,
    isLoading: isLoadingFeaturedPublished,
    isError: isFeaturedPublishedError,
  } = useGetArticlesQuery({
    page: 1,
    pageSize: 1,
    status: "published",
  });
  const {
    data: publishedArticlesData,
    isLoading: isLoadingPublished,
    isFetching: isFetchingPublished,
    isError: isPublishedError,
  } = useGetArticlesQuery({
    page: publishedPage,
    pageSize: ARTICLES_PAGE_SIZE,
    status: "published",
  });
  const {
    data: draftArticlesData,
    isLoading: isLoadingDrafts,
    isFetching: isFetchingDrafts,
    isError: isDraftsError,
  } = useGetArticlesQuery(
    {
      page: draftPage,
      pageSize: ARTICLES_PAGE_SIZE,
      status: "draft",
    },
    {
      skip: !canCreateArticle,
    } as any,
  );
  const { data: categoriesData } = useGetArticleCategoriesQuery();

  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null,
  );
  const { data: articleDetail, isFetching: isFetchingDetail } =
    useGetArticleByIdQuery(selectedArticleId!, {
      skip: !selectedArticleId,
    });

  // Mutations
  const [createArticle, { isLoading: isCreating }] = useCreateArticleMutation();
  const [updateArticle, { isLoading: isUpdating }] = useUpdateArticleMutation();
  const [createCategory, { isLoading: isCreatingCategory }] =
    useCreateArticleCategoryMutation();
  const [deleteArticle, { isLoading: isDeleting }] = useDeleteArticleMutation();
  const [publishArticle] = usePublishArticleMutation();
  const [uploadFile] = useUploadFileMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingArticle, setEditingArticle] = useState<any | null>(null);
  const [formData, setFormData] = useState<any>({
    title: "",
    category_id: "",
    excerpt: "",
    body: "",
    youtube_url: "",
    structured_fields: {
      author: user?.firstName
        ? `${user.firstName} ${user.lastName}`
        : translate("articlesPage.defaultAuthor"),
      tags: [],
      difficulty: "beginner",
      estimated_read_time_minutes: 5,
    },
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categorySubmitError, setCategorySubmitError] = useState<string | null>(
    null,
  );
  const [articleSubmitError, setArticleSubmitError] = useState<string | null>(
    null,
  );
  const [showSuccess, setShowSuccess] = useState(false);
  const [featuredImgError, setFeaturedImgError] = useState(false);

  // Sync article detail to form when fetched
  useEffect(() => {
    if (articleDetail && selectedArticleId) {
      setFormData({
        title: articleDetail.title,
        category_id: articleDetail.category_id,
        excerpt: articleDetail.excerpt || "",
        body: articleDetail.body || "",
        youtube_url: articleDetail.youtube_url || "",
        structured_fields:
          articleDetail.structured_fields || formData.structured_fields,
      });
      setEditingArticle(articleDetail);
    }
  }, [articleDetail, selectedArticleId]);

  const handleOpenModal = (article?: any) => {
    if (article) {
      setSelectedArticleId(article.id);
      // Initial partial set from list data while detail fetches
      setEditingArticle(article);
      setFormData({
        title: article.title,
        category_id: article.category_id,
        excerpt: article.excerpt || "",
        body: article.body || "",
        youtube_url: article.youtube_url || "",
        structured_fields:
          article.structured_fields || formData.structured_fields,
      });
      setSelectedFiles([]);
    } else {
      setSelectedArticleId(null);
      setEditingArticle(null);
      setFormData({
        title: "",
        category_id: categoriesData?.[0]?.id || "",
        excerpt: "",
        body: "",
        youtube_url: "",
        structured_fields: {
          author: user?.firstName
            ? `${user.firstName} ${user.lastName}`
            : translate("articlesPage.defaultAuthor"),
          tags: [],
          difficulty: "beginner",
          estimated_read_time_minutes: 5,
        },
      });
      setSelectedFiles([]);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const data = new FormData();
    data.append("title", formData.title);
    data.append("category_id", formData.category_id);
    data.append("excerpt", formData.excerpt);
    data.append("body", formData.body);
    if (formData.youtube_url) data.append("youtube_url", formData.youtube_url);

    // Ensure structured_fields is a valid JSON string
    if (formData.structured_fields) {
      data.append(
        "structured_fields",
        JSON.stringify(formData.structured_fields),
      );
    }

    selectedFiles.forEach((file) => {
      data.append("files", file);
    });

    setArticleSubmitError(null);
    try {
      if (editingArticle) {
        await updateArticle({ id: editingArticle.id, formData: data }).unwrap();
      } else {
        await createArticle(data).unwrap();
      }

      // Success Feedback & Cleanup
      setShowSuccess(true);
      setTimeout(() => {
        setIsModalOpen(false);
        setSelectedArticleId(null);
        setSelectedFiles([]);
        setFormData({
          title: "",
          category_id: categoriesData?.[0]?.id || "",
          excerpt: "",
          body: "",
          youtube_url: "",
          structured_fields: {
            author: user?.firstName
              ? `${user.firstName} ${user.lastName}`
              : translate("articlesPage.defaultAuthor"),
            tags: [],
            difficulty: "beginner",
            estimated_read_time_minutes: 5,
          },
        });
        setShowSuccess(false);
      }, 1500); // Wait 1.5s so user sees success message
    } catch (err: any) {
      console.error("Failed to save article:", err);
      setArticleSubmitError(
        err?.data?.message ||
          translate("articlesPage.saveArticleError"),
      );
    }
  };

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newCategoryName.trim()) return;

    setCategorySubmitError(null);
    try {
      await createCategory({
        name: newCategoryName.trim(),
        color_code: "#3B82F6", // Default primary color
      }).unwrap();

      setNewCategoryName("");
      setIsCategoryModalOpen(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      console.error("Failed to create category:", err);
      setCategorySubmitError(
        err?.data?.message || translate("articlesPage.createCategoryError"),
      );
    }
  };

  const confirmDelete = (id: string) => {
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (deletingId) {
      try {
        await deleteArticle(deletingId).unwrap();
        setIsConfirmOpen(false);
        setDeletingId(null);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } catch (err: any) {
        console.error("Failed to delete article:", err);
      }
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await publishArticle(id).unwrap();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      console.error("Failed to publish article:", err);
    }
  };

  const mapArticlesForUi = (articles: ApiArticle[] = []) =>
    articles.map((article) => ({
      ...article,
      category:
        categoriesData?.find((c) => c.id === article.category_id)?.name ||
        translate("articlesPage.general"),
      date: new Date(article.created_at).toLocaleDateString(localeCode, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      author:
        article.structured_fields?.author ||
        translate("articlesPage.defaultAuthor"),
      slug: article.id,
    }));

  const featuredArticle = mapArticlesForUi(
    featuredPublishedData?.results || [],
  )[0];
  const publishedArticles = mapArticlesForUi(publishedArticlesData?.results || []);
  const draftArticles = mapArticlesForUi(draftArticlesData?.results || []);
  const publishedGridArticles =
    publishedPage === 1 && featuredArticle
      ? publishedArticles.filter((article) => article.id !== featuredArticle.id)
      : publishedArticles;
  const publishedTotalPages = publishedArticlesData
    ? Math.max(
        1,
        publishedArticlesData.total_pages ||
          Math.ceil(
            publishedArticlesData.total /
              (publishedArticlesData.page_size || ARTICLES_PAGE_SIZE),
          ),
      )
    : 1;
  const draftTotalPages = draftArticlesData
    ? Math.max(
        1,
        draftArticlesData.total_pages ||
          Math.ceil(
            draftArticlesData.total /
              (draftArticlesData.page_size || ARTICLES_PAGE_SIZE),
          ),
      )
    : 1;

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
            {translate("articlesPage.success")}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
            {translate("articlesPage.title")}
          </h2>
          <p className="text-slate-500 mt-6 text-sm">
            {translate("articlesPage.description")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageCategories && (
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="px-6 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
            >
              <Grid className="w-5 h-5 text-primary" />
              {translate("articlesPage.newCategory")}
            </button>
          )}

          {canCreateArticle && (
            <button
              onClick={() => handleOpenModal()}
              className="px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg flex items-center gap-2"
            >
              <Newspaper className="w-5 h-5 text-primary" />
              {translate("articlesPage.writeArticle")}
            </button>
          )}
        </div>
      </header>

      {/* Featured Article (Latest Published) */}
      {featuredArticle && (
        <div
          onClick={() => navigate(`/articles/${featuredArticle.id}`)}
          className="relative h-[400px] w-full rounded-3xl overflow-hidden group cursor-pointer shadow-xl"
        >
          {!featuredImgError && featuredArticle.structured_fields?.file_urls?.find((url: string) => 
            url.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i)
          ) ? (
            <img 
              src={featuredArticle.structured_fields.file_urls.find((url: string) => url.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i))} 
              alt={featuredArticle.title}
              onError={() => setFeaturedImgError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full bg-primary flex items-center justify-center group-hover:scale-105 transition-transform duration-700">
              <span className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter select-none">
                ARCHICOPRO
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent p-12 flex flex-col justify-end text-left">
            <span className="px-3 py-1 bg-primary text-slate-900 text-xs font-bold rounded-lg w-fit uppercase mb-4">
              {translate("articlesPage.latest")}
            </span>
            <h1 className="text-4xl font-extrabold text-white max-w-3xl leading-tight group-hover:text-primary transition-colors line-clamp-2">
              {featuredArticle.title}
            </h1>
            <div className="flex items-center gap-6 mt-6 text-slate-300 text-sm font-medium">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" /> {featuredArticle.author}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />{" "}
                {translate("articlesPage.minRead", {
                  count:
                    featuredArticle.structured_fields
                      ?.estimated_read_time_minutes || 5,
                })}
              </div>
              <div className="flex items-center gap-2 text-primary font-bold">
                <FileText className="w-4 h-4" /> {featuredArticle.category}
              </div>
            </div>
          </div>

          {/* Admin/Author Actions for Featured Article */}
          {(() => {
            const isFeaturedAuthor =
              (user?.id || (user as any)?.user_id) ===
                featuredArticle.author_id ||
              (featuredArticle.author !==
                translate("articlesPage.defaultAuthor") &&
                featuredArticle.author ===
                  `${user?.firstName} ${user?.lastName}`);
            
            if (!(canCreateArticle || isFeaturedAuthor)) return null;

            return (
              <div className="absolute top-6 right-6 flex gap-2">
                {(isAdmin || isModerator || isFeaturedAuthor) && featuredArticle.status !== 'published' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePublish(featuredArticle.id);
                    }}
                    title={translate("articlesPage.publishArticle")}
                    className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white hover:bg-emerald-500 hover:border-emerald-500 transition-all shadow-xl group/btn"
                  >
                    <Globe className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenModal(featuredArticle);
                  }}
                  title={translate("articlesPage.editArticle")}
                  className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white hover:bg-primary hover:border-primary transition-all shadow-xl group/btn"
                >
                  <Edit2 className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    confirmDelete(featuredArticle.id);
                  }}
                  title={translate("articlesPage.deleteArticle")}
                  className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white hover:bg-red-500 hover:border-red-500 transition-all shadow-xl group/btn"
                >
                  <Trash2 className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* Admin/Moderator Drafts Section */}
      {canCreateArticle && (
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-1 bg-amber-500 rounded-full" />
            <h3 className="text-xl font-bold text-slate-900">
              {translate("articlesPage.drafts")}
            </h3>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full">
              {draftArticlesData?.total || 0}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <AnimatePresence mode="popLayout">
              {isLoadingDrafts ? (
                <div className="col-span-full flex flex-col items-center justify-center py-20 space-y-4">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-slate-500 font-bold animate-pulse">
                    {translate("articlesPage.draftsLoading")}
                  </p>
                </div>
              ) : isDraftsError ? (
                <div className="col-span-full bg-red-50 border border-red-100 rounded-3xl p-12 text-center">
                  <p className="text-red-600 font-bold">
                    {translate("articlesPage.draftsLoadError")}
                  </p>
                </div>
              ) : draftArticles.length === 0 ? (
                <div className="col-span-full bg-slate-50 border border-slate-100 rounded-3xl p-12 text-center">
                  <p className="text-slate-500 font-bold">
                    {translate("articlesPage.noDrafts")}
                  </p>
                </div>
              ) : (
                draftArticles.map((article) => (
                <ArticleCard 
                  key={article.id} 
                  article={article} 
                  canCreateArticle={canCreateArticle} 
                  handlePublish={handlePublish}
                  handleOpenModal={handleOpenModal}
                  confirmDelete={confirmDelete}
                  navigate={navigate}
                  currentUser={user}
                />
                ))
              )}
            </AnimatePresence>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              {translate("articlesPage.showingDrafts", {
                count: draftArticles.length,
                total: draftArticlesData?.total || 0,
              })}
              {isFetchingDrafts && !isLoadingDrafts
                ? translate("articlesPage.refreshing")
                : ""}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                {translate("articlesPage.pageOf", {
                  current: draftPage,
                  total: draftTotalPages,
                })}
              </span>
              <button
                onClick={() => setDraftPage((currentPage) => Math.max(1, currentPage - 1))}
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                disabled={draftPage <= 1 || isFetchingDrafts}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  setDraftPage((currentPage) => Math.min(draftTotalPages, currentPage + 1))
                }
                className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
                disabled={draftPage >= draftTotalPages || isFetchingDrafts}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Published Articles Grid */}
      <section className="space-y-6">
        {canCreateArticle && (
          <div className="flex items-center gap-3">
            <div className="h-8 w-1 bg-emerald-500 rounded-full" />
            <h3 className="text-xl font-bold text-slate-900">
              {translate("articlesPage.published")}
            </h3>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <AnimatePresence mode="popLayout">
            {isLoadingPublished || isLoadingFeaturedPublished ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-500 font-bold animate-pulse">
                  {translate("articlesPage.articlesLoading")}
                </p>
              </div>
            ) : isPublishedError || isFeaturedPublishedError ? (
              <div className="col-span-full bg-red-50 border border-red-100 rounded-3xl p-12 text-center">
                <p className="text-red-600 font-bold">
                  {translate("articlesPage.articlesLoadError")}
                </p>
              </div>
            ) : publishedGridArticles.length === 0 && !featuredArticle ? (
              <div className="col-span-full bg-slate-50 border border-slate-100 rounded-3xl p-12 text-center">
                <p className="text-slate-500 font-bold">
                  {translate("articlesPage.noPublished")}
                </p>
              </div>
            ) : (
              publishedGridArticles.map((article) => (
                  <ArticleCard 
                    key={article.id} 
                    article={article} 
                    canCreateArticle={canCreateArticle} 
                    handlePublish={handlePublish}
                    handleOpenModal={handleOpenModal}
                    confirmDelete={confirmDelete}
                    navigate={navigate}
                    currentUser={user}
                  />
                ))
            )}
          </AnimatePresence>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {translate("articlesPage.showingPublished", {
              count: publishedGridArticles.length,
              total: publishedArticlesData?.total || 0,
            })}
            {isFetchingPublished && !isLoadingPublished
              ? translate("articlesPage.refreshing")
              : ""}
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {translate("articlesPage.pageOf", {
                current: publishedPage,
                total: publishedTotalPages,
              })}
            </span>
            <button
              onClick={() =>
                setPublishedPage((currentPage) => Math.max(1, currentPage - 1))
              }
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
              disabled={publishedPage <= 1 || isFetchingPublished}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                setPublishedPage((currentPage) =>
                  Math.min(publishedTotalPages, currentPage + 1),
                )
              }
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"
              disabled={publishedPage >= publishedTotalPages || isFetchingPublished}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* <div className="bg-slate-100/50 p-12 rounded-3xl flex flex-col items-center text-center marker-class">
        <Tag className="w-12 h-12 text-primary-dark mb-4" />
        <h3 className="text-2xl font-bold">Explore by Categories</h3>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          {categories.map(cat => (
            <button key={cat} className="px-6 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold shadow-sm hover:border-primary hover:text-primary-dark transition-all">
              {cat}
            </button>
          ))}
        </div>
      </div> */}

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedArticleId(null);
          setArticleSubmitError(null);
        }}
        title={
          editingArticle
            ? translate("articlesPage.editArticle")
            : translate("articlesPage.writeNewArticle")
        }
        maxWidth="max-w-4xl"
      >
        {isFetchingDetail ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 font-bold text-sm">
              {translate("articlesPage.fetchingDetails")}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar"
          >
            {articleSubmitError && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-left">
                <p className="text-xs text-red-600 font-medium mb-3">
                  {articleSubmitError}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 transition-colors"
                  >
                    {translate("articlesPage.tryAgain")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setArticleSubmitError(null);
                    }}
                    className="px-3 py-1.5 bg-white border border-red-200 text-red-600 text-[10px] font-bold rounded-lg hover:bg-red-50 transition-colors"
                  >
                    {translate("articlesPage.close")}
                  </button>
                </div>
              </div>
            )}
            <div className="space-y-2 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("articlesPage.articleTitle")}
                </label>
              <input
                required
                type="text"
                placeholder={translate("articlesPage.articleTitlePlaceholder")}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                value={formData.title || ""}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("articlesPage.category")}
                </label>
                <select
                  required
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                  value={formData.category_id || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, category_id: e.target.value })
                  }
                >
                  <option value="" disabled>
                    {translate("articlesPage.selectCategory")}
                  </option>
                  {categoriesData?.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 text-left">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {translate("articlesPage.youtubeUrlOptional")}
                </label>
                <div className="relative">
                  <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500" />
                  <input
                    type="url"
                    placeholder={translate("articlesPage.youtubeUrlPlaceholder")}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
                    value={formData.youtube_url || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, youtube_url: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("articlesPage.excerptOptional")}
              </label>
              <textarea
                rows={2}
                placeholder={translate("articlesPage.excerptPlaceholder")}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none resize-none"
                value={formData.excerpt || ""}
                onChange={(e) =>
                  setFormData({ ...formData, excerpt: e.target.value })
                }
              />
            </div>

            <div className="space-y-2 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("articlesPage.contentEditor")}
              </label>
              <TiptapEditor
                content={formData.body || ""}
                onChange={(content) =>
                  setFormData({ ...formData, body: content })
                }
                placeholder={translate("articlesPage.contentPlaceholder")}
                onImageUpload={handleImageUpload}
              />
            </div>

            <div className="space-y-2 text-left">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {translate("articlesPage.attachmentsOptional")}
              </label>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files) {
                    setSelectedFiles((prev) => [
                      ...prev,
                      ...Array.from(e.dataTransfer.files),
                    ]);
                  }
                }}
                className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-primary hover:bg-slate-50 transition-all cursor-pointer relative"
                onClick={() => document.getElementById("file-upload")?.click()}
              >
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-600">
                  {translate("articlesPage.uploadPrompt")}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {translate("articlesPage.uploadHelp")}
                </p>
              </div>

              {/* Existing Attachments */}
              {formData.structured_fields?.file_urls &&
                formData.structured_fields.file_urls.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {translate("articlesPage.existingAttachments")}
                    </p>
                    {formData.structured_fields.file_urls.map(
                      (url: string, idx: number) => {
                        const fileName =
                          url.split("/").pop() ||
                          translate("articlesPage.attachmentFallback", {
                            count: idx + 1,
                          });
                        return (
                          <div
                            key={`existing-${idx}`}
                            className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl group"
                          >
                            <div className="flex items-center gap-3">
                              <FileIcon className="w-4 h-4 text-primary" />
                              <div className="text-left">
                                <p className="text-xs font-bold text-slate-700 truncate max-w-[200px]">
                                  {fileName}
                                </p>
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-primary hover:underline"
                                >
                                  {translate("articlesPage.viewDocument")}
                                </a>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const updatedUrls =
                                  formData.structured_fields.file_urls.filter(
                                    (u: string) => u !== url,
                                  );
                                setFormData({
                                  ...formData,
                                  structured_fields: {
                                    ...formData.structured_fields,
                                    file_urls: updatedUrls,
                                  },
                                });
                              }}
                              className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}

              {selectedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  {selectedFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl group"
                    >
                      <div className="flex items-center gap-3">
                        <FileIcon className="w-4 h-4 text-primary" />
                        <div className="text-left">
                          <p className="text-xs font-bold text-slate-700 truncate max-w-[200px]">
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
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

            <button
              type="submit"
              disabled={isCreating || isUpdating}
              className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-6 shadow-xl uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
            >
                    {isCreating || isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {editingArticle
                      ? translate("articlesPage.updatingArticle")
                      : translate("articlesPage.creatingArticle")}
                  </span>
                </>
              ) : (
                <span>
                  {editingArticle
                    ? translate("articlesPage.updateArticle")
                    : translate("articlesPage.createArticle")}
                </span>
              )}
            </button>
          </form>
        )}
      </Modal>

      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => {
          setIsCategoryModalOpen(false);
          setCategorySubmitError(null);
        }}
        title={translate("articlesPage.addNewCategory")}
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <div className="space-y-2 text-left">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("articlesPage.categoryName")}
            </label>
            <input
              required
              autoFocus
              disabled={isCreatingCategory}
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none disabled:opacity-50"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={translate("articlesPage.categoryNamePlaceholder")}
            />
          </div>

          {categorySubmitError && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-left">
              <p className="text-xs text-red-600 font-medium mb-3">
                {categorySubmitError}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleAddCategory()}
                  className="px-3 py-1.5 bg-red-600 text-white text-[10px] font-bold rounded-lg hover:bg-red-700 transition-colors"
                >
                  {translate("articlesPage.retry")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setCategorySubmitError(null);
                  }}
                  className="px-3 py-1.5 bg-white border border-red-200 text-red-600 text-[10px] font-bold rounded-lg hover:bg-red-50 transition-colors"
                >
                  {translate("articlesPage.close")}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isCreatingCategory}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-6 shadow-xl uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isCreatingCategory ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{translate("articlesPage.creating")}</span>
              </>
            ) : (
              <span>{translate("articlesPage.createCategory")}</span>
            )}
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title={translate("articlesPage.deleteArticle")}
        message={translate("articlesPage.deleteArticleMessage")}
        confirmText={translate("articlesPage.deleteArticleConfirm")}
        cancelText={translate("common.cancel")}
        isLoading={isDeleting}
      />
    </div>
  );
}
