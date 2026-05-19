import {
  Folder,
  File,
  Search,
  Upload,
  MoreVertical,
  ChevronRight,
  LayoutGrid,
  List as ListIcon,
  Download,
  Trash2,
  FolderPlus,
  Info,
  CheckCircle2,
  Globe,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import React, { useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useI18n } from "../i18n";
import { useNavigate, useParams } from "react-router-dom";
import {
  useGetDocumentFoldersQuery,
  useCreateFolderMutation,
  useUpdateFolderMutation,
  useDeleteFolderMutation,
  useGetDocumentsQuery,
  useUploadDocumentMutation,
  useRenameDocumentMutation,
  useDeleteDocumentMutation,
  useGetFolderPermissionsQuery,
  useUpdateFolderPermissionsBulkMutation,
  useLazyDownloadDocumentQuery,
} from "../redux/features/documents/documentsApi";
import {
  DocumentFolder,
} from "../redux/features/documents/documentsTypes";
import { UserRole } from "../types";

export default function DocumentLibrary() {
  const { translate } = useI18n();
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdminOrModerator = user?.role === UserRole.ADMIN || user?.role === UserRole.MODERATOR;
  const navigate = useNavigate();
  const { folderId, fileId } = useParams<{
    folderId?: string;
    fileId?: string;
  }>();

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: allFolders, isLoading: isLoadingFolders } =
    useGetDocumentFoldersQuery();

  const [createFolder] = useCreateFolderMutation();
  const [updateFolderMutation] = useUpdateFolderMutation();
  const [deleteFolderMutation] = useDeleteFolderMutation();
  const [uploadDocument, { isLoading: isUploading }] = useUploadDocumentMutation();
  const [renameDocumentMutation] = useRenameDocumentMutation();
  const [deleteDocumentMutation] = useDeleteDocumentMutation();
  const [downloadTrigger] = useLazyDownloadDocumentQuery();

  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [updatePermissions, { isLoading: isUpdatingPermissions }] = useUpdateFolderPermissionsBulkMutation();
  const [selectedFolderForPermissions, setSelectedFolderForPermissions] = useState<string | null>(null);
  const [pendingPermissions, setPendingPermissions] = useState<{
    [role: string]: { can_read: boolean; can_upload: boolean };
  }>({});

  const { data: currentPermissions, isFetching: isFetchingPermissions } = useGetFolderPermissionsQuery(selectedFolderForPermissions!, {
    skip: !selectedFolderForPermissions
  });

  React.useEffect(() => {
    if (currentPermissions) {
      setPendingPermissions(currentPermissions);
    }
  }, [currentPermissions]);

  const [deletingInfo, setDeletingInfo] = useState<{
    id: string;
    type: "folder" | "file";
  } | null>(null);

  const [renameInfo, setRenameInfo] = useState<{
    id: string;
    name: string;
    type: "folder" | "file";
  } | null>(null);

  const [newFolderName, setNewFolderName] = useState("");
  const [renamingName, setRenamingName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const openedFileRef = React.useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  const rootPath = [{ id: null, name: translate("documentLibraryPage.root") }];

  const findFolderInTree = (
    folders: DocumentFolder[],
    id: string,
  ): DocumentFolder | undefined => {
    for (const folder of folders) {
      if (folder.id === id) return folder;
      if (folder.children && folder.children.length > 0) {
        const found = findFolderInTree(folder.children, id);
        if (found) return found;
      }
    }
    return undefined;
  };

  const buildFolderPath = (
    folders: DocumentFolder[],
    id: string,
    trail: { id: string | null; name: string }[] = rootPath,
  ): { id: string | null; name: string }[] | null => {
    for (const folder of folders) {
      const nextTrail = [...trail, { id: folder.id, name: folder.name }];

      if (folder.id === id) {
        return nextTrail;
      }

      if (folder.children?.length) {
        const foundTrail = buildFolderPath(folder.children, id, nextTrail);

        if (foundTrail) {
          return foundTrail;
        }
      }
    }

    return null;
  };

  const path =
    folderId && allFolders
      ? buildFolderPath(allFolders, folderId) || rootPath
      : rootPath;

  const currentFolder = path[path.length - 1];
  const { data: folderContent, isLoading: isLoadingContent } =
    useGetDocumentsQuery(
      { folder_id: currentFolder.id || "" },
      { skip: !currentFolder.id },
    );

  const folders = !currentFolder.id
    ? allFolders || []
    : (allFolders
        ? findFolderInTree(allFolders, currentFolder.id)?.children
        : []) || [];

  const files = folderContent?.documents || [];
  const selectedPreviewFile = files.find((file) => file.id === fileId) || null;

  React.useEffect(() => {
    if (!folderId) {
      return;
    }

    if (isLoadingFolders || !allFolders) {
      return;
    }

    const matchedPath = buildFolderPath(allFolders, folderId);

    if (!matchedPath) {
      navigate("/documents", { replace: true });
    }
  }, [allFolders, buildFolderPath, folderId, isLoadingFolders, navigate]);

  React.useEffect(() => {
    if (!fileId) {
      openedFileRef.current = null;
      setPreviewUrl(null);
      setIsLoadingPreview(false);
      return;
    }

    if (!folderId || isLoadingContent) {
      return;
    }

    const matchedFile = files.find((file) => file.id === fileId);

    if (!matchedFile) {
      navigate(`/documents/folder/${folderId}`, { replace: true });
      return;
    }

    if (openedFileRef.current === fileId) {
      return;
    }

    openedFileRef.current = fileId;
    setIsLoadingPreview(true);

    void (async () => {
      try {
        const { download_url } = await downloadTrigger(fileId).unwrap();
        setPreviewUrl(download_url);
      } catch (error) {
        console.error("Failed to download:", error);
      } finally {
        setIsLoadingPreview(false);
      }
    })();
  }, [downloadTrigger, fileId, files, folderId, isLoadingContent, navigate]);

  const filteredFolders = folders.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const filteredFiles = files.filter((f) =>
    f.original_name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const notifySuccess = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const translateRole = (role: UserRole) => {
    if (role === UserRole.ADMIN) {
      return translate("documentLibraryPage.roleAdmin");
    }
    if (role === UserRole.MODERATOR) {
      return translate("documentLibraryPage.roleModerator");
    }
    if (role === UserRole.AUDITEUR) {
      return translate("documentLibraryPage.roleAuditeur");
    }
    if (role === UserRole.PARTENAIRES_TECHNICOPRO) {
      return translate("documentLibraryPage.rolePartners");
    }
    if (role === UserRole.COMITE_COPROPRIETAIRE) {
      return translate("documentLibraryPage.roleCommittee");
    }
    return translate("documentLibraryPage.roleMember");
  };

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createFolder({
        name: newFolderName,
        parent_id: currentFolder.id,
      }).unwrap();
      setNewFolderName("");
      setIsFolderModalOpen(false);
      notifySuccess();
    } catch (error) {
      console.error("Failed to create folder:", error);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    try {
      await uploadDocument({
        folder_id: currentFolder.id || "",
        file: selectedFile,
      }).unwrap();
      setSelectedFile(null);
      setIsUploadModalOpen(false);
      notifySuccess();
    } catch (error) {
      console.error("Failed to upload document:", error);
    }
  };

  const confirmDelete = (
    id: string,
    type: "folder" | "file",
    e?: React.MouseEvent,
  ) => {
    if (e) e.stopPropagation();
    setDeletingInfo({ id, type });
    setIsConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (deletingInfo) {
      try {
        if (deletingInfo.type === "folder") {
          await deleteFolderMutation(deletingInfo.id).unwrap();
        } else {
          await deleteDocumentMutation(deletingInfo.id).unwrap();
        }
        setDeletingInfo(null);
        setIsConfirmOpen(false);
        notifySuccess();

        if (deletingInfo.type === "folder") {
          const deletedFolderIndex = path.findIndex(
            (item) => item.id === deletingInfo.id,
          );

          if (deletedFolderIndex !== -1) {
            const parentFolderId = path[deletedFolderIndex - 1]?.id;
            navigate(
              parentFolderId
                ? `/documents/folder/${parentFolderId}`
                : "/documents",
            );
          }
        }

        if (deletingInfo.type === "file" && fileId === deletingInfo.id) {
          navigate(
            currentFolder.id
              ? `/documents/folder/${currentFolder.id}`
              : "/documents",
          );
        }
      } catch (error) {
        console.error("Failed to delete:", error);
      }
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameInfo) return;
    try {
      if (renameInfo.type === "folder") {
        await updateFolderMutation({
          id: renameInfo.id,
          body: { name: renamingName },
        }).unwrap();
      } else {
        await renameDocumentMutation({
          id: renameInfo.id,
          body: { original_name: renamingName },
        }).unwrap();
      }
      setIsRenameModalOpen(false);
      setRenameInfo(null);
      notifySuccess();
    } catch (error) {
      console.error("Failed to rename:", error);
    }
  };

  const handleDownload = async (id: string) => {
    try {
      const { download_url } = await downloadTrigger(id).unwrap();
      window.open(download_url, "_blank");
    } catch (error) {
      console.error("Failed to download:", error);
    }
  };

  const handleOpenFolder = (folder: DocumentFolder) => {
    navigate(`/documents/folder/${folder.id}`);
  };

  const handleOpenFile = (id: string) => {
    if (!currentFolder.id) {
      return;
    }

    navigate(`/documents/folder/${currentFolder.id}/file/${id}`);
  };

  const navigateToPathItem = (id: string | null) => {
    navigate(id ? `/documents/folder/${id}` : "/documents");
  };

  const handleClosePreview = () => {
    navigate(currentFolder.id ? `/documents/folder/${currentFolder.id}` : "/documents");
  };

  const getPreviewType = (mimeType?: string) => {
    if (!mimeType) return "unsupported";
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    if (mimeType === "application/pdf") return "pdf";
    if (
      mimeType.includes("word") ||
      mimeType.includes("excel") ||
      mimeType.includes("powerpoint") ||
      mimeType.includes("officedocument") ||
      mimeType === "application/msword" ||
      mimeType === "application/vnd.ms-excel" ||
      mimeType === "application/vnd.ms-powerpoint" ||
      mimeType === "text/plain"
    ) {
      return "document";
    }
    return "unsupported";
  };

  const previewType = getPreviewType(selectedPreviewFile?.mime_type);
  const officePreviewUrl =
    previewUrl && previewType === "document"
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewUrl)}`
      : null;

  const handleUpdatePermissions = async (roles: UserRole[], canRead: boolean, canUpload: boolean) => {
    if (!selectedFolderForPermissions) return;
    try {
      await updatePermissions({
        folder_id: [selectedFolderForPermissions],
        role: roles,
        can_read: canRead,
        can_upload: canUpload
      }).unwrap();
      notifySuccess();
    } catch (error) {
      console.error("Failed to update permissions:", error);
    }
  };

  const handleSubmitPermissions = async () => {
    if (!selectedFolderForPermissions) return;

    const allowedRoles = [
      UserRole.ADMIN,
      UserRole.MODERATOR,
      UserRole.MEMBRE,
      UserRole.AUDITEUR,
      UserRole.PARTENAIRES_TECHNICOPRO,
      UserRole.COMITE_COPROPRIETAIRE
    ];
    
    try {
      const combos: { [key: string]: UserRole[] } = {};
      
      allowedRoles.forEach(role => {
        const perms = pendingPermissions[role];
        if (perms) {
          const key = `${perms.can_read}-${perms.can_upload}`;
          if (!combos[key]) combos[key] = [];
          combos[key].push(role);
        }
      });

      for (const key of Object.keys(combos)) {
        const [canRead, canUpload] = key.split('-').map(v => v === 'true');
        await updatePermissions({
          folder_id: [selectedFolderForPermissions],
          role: combos[key],
          can_read: canRead,
          can_upload: canUpload
        }).unwrap();
      }
      
      setIsPermissionsModalOpen(false);
      notifySuccess();
    } catch (error) {
      console.error("Failed to update permissions in bulk:", error);
    }
  };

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
            {translate("documentLibraryPage.success")}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
            {translate("documentLibraryPage.title")}
          </h2>
          <div className="flex items-center gap-2 mt-4 text-sm text-slate-500 overflow-x-auto whitespace-nowrap">
            {path.map((item, idx) => (
              <div key={item.id || "root"} className="flex items-center gap-2">
                <button
                  onClick={() => navigateToPathItem(item.id)}
                  className={`transition-colors font-medium ${idx === path.length - 1 ? "text-slate-900 font-bold" : "hover:text-primary-dark"}`}
                >
                  {item.name}
                </button>
                {idx < path.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-slate-300" />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsFolderModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm"
          >
            <FolderPlus className="w-4 h-4" />{" "}
            {translate("documentLibraryPage.newFolder")}
          </button>
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-slate-900 rounded-xl text-sm font-bold shadow-sm hover:bg-primary-dark transition-all"
          >
            <Upload className="w-4 h-4" />{" "}
            {translate("documentLibraryPage.upload")}
          </button>
        </div>
      </header>

      {/* Tool bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={translate("documentLibraryPage.searchPlaceholder")}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-100">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-lg transition-all ${viewMode === "grid" ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-900"}`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-lg transition-all ${viewMode === "list" ? "bg-white shadow-sm text-slate-900" : "text-slate-400 hover:text-slate-900"}`}
          >
            <ListIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-10">
        {/* Folders */}
        <section>
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 ml-1">
            {translate("documentLibraryPage.folders")}
          </h3>
          {isLoadingFolders ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-32 bg-slate-100 rounded-2xl border border-slate-50"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredFolders.map((folder) => {
                  const colors = [
                    "bg-blue-50 text-blue-600",
                    "bg-emerald-50 text-emerald-600",
                    "bg-purple-50 text-purple-600",
                    "bg-amber-50 text-amber-600",
                  ];
                  const colorClass = colors[folder.name.length % colors.length];

                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      key={folder.id}
                      whileHover={{ y: -4 }}
                      onClick={() => handleOpenFolder(folder)}
                      className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group relative"
                    >
                      <div className="flex items-start justify-between">
                        <div className={`p-3 rounded-xl ${colorClass}`}>
                          <Folder className="w-6 h-6" />
                        </div>
                        <div className="flex gap-1">
                          {isAdminOrModerator && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFolderForPermissions(folder.id);
                                setIsPermissionsModalOpen(true);
                              }}
                              className="p-2 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                              title={translate("documentLibraryPage.permissions")}
                            >
                              <Globe className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenameInfo({
                                id: folder.id,
                                name: folder.name,
                                type: "folder",
                              });
                              setRenamingName(folder.name);
                              setIsRenameModalOpen(true);
                            }}
                            className="p-2 text-slate-300 hover:text-primary hover:bg-primary/10 rounded-lg transition-all"
                            title={translate("documentLibraryPage.rename")}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) =>
                              confirmDelete(folder.id, "folder", e)
                            }
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-4">
                        <h4 className="font-bold text-slate-900 group-hover:text-primary-dark transition-colors">
                          {folder.name}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          {translate("documentLibraryPage.filesLabel", {
                            count: folder.document_count,
                          })}{" "}
                          •{" "}
                          {folder.can_upload
                            ? translate("documentLibraryPage.uploadEnabled")
                            : translate("documentLibraryPage.readOnly")}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Files */}
        <section>
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 ml-1">
            {translate("documentLibraryPage.files")}
          </h3>
          {isLoadingContent ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-48 bg-slate-100 rounded-2xl border border-slate-50"
                />
              ))}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === "grid" ? (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                >
                  {filteredFiles.map((file) => (
                    <div
                      key={file.id}
                      onClick={() => handleOpenFile(file.id)}
                      className={`bg-white p-4 rounded-2xl border shadow-sm transition-colors group cursor-pointer ${
                        fileId === file.id
                          ? "border-primary/60 ring-2 ring-primary/10"
                          : "border-slate-100 hover:border-primary/40"
                      }`}
                    >
                      <div className="h-32 bg-slate-50 rounded-xl flex items-center justify-center relative mb-4">
                        <File className="w-12 h-12 text-slate-300 group-hover:text-primary transition-colors" />
                        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-white border border-slate-100 rounded text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                          {file.mime_type.split("/")[1]}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 truncate pr-4">
                        {file.original_name}
                      </h4>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-[10px] text-slate-400 font-medium tracking-tight uppercase">
                          {file.file_size_display} •{" "}
                          {new Date(file.created_at).toLocaleDateString()}
                        </span>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownload(file.id);
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenameInfo({
                                id: file.id,
                                name: file.original_name,
                                type: "file",
                              });
                              setRenamingName(file.original_name);
                              setIsRenameModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => confirmDelete(file.id, "file", e)}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                >
                  <table className="w-full text-left">
                    <thead className="bg-slate-50/50 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {translate("documentLibraryPage.name")}
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">
                          {translate("documentLibraryPage.modified")}
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">
                          {translate("documentLibraryPage.size")}
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">
                          {translate("documentLibraryPage.actions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-sm">
                      {filteredFiles.map((file) => (
                        <tr
                          key={file.id}
                          onClick={() => handleOpenFile(file.id)}
                          className={`transition-colors group cursor-pointer ${
                            fileId === file.id
                              ? "bg-primary/5"
                              : "hover:bg-slate-50/50"
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <File className="w-5 h-5 text-slate-400" />
                              <span className="font-semibold text-slate-900 truncate max-w-[200px] sm:max-w-md">
                                {file.original_name}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-500 hidden md:table-cell">
                            {new Date(file.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-slate-500 hidden md:table-cell">
                            {file.file_size_display}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenameInfo({
                                    id: file.id,
                                    name: file.original_name,
                                    type: "file",
                                  });
                                  setRenamingName(file.original_name);
                                  setIsRenameModalOpen(true);
                                }}
                                className="p-2 hover:bg-slate-100 rounded-lg text-slate-400"
                                title={translate("documentLibraryPage.rename")}
                              >
                                <Info className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownload(file.id);
                                }}
                                className="p-2 hover:bg-primary/10 rounded-lg text-primary-dark"
                                title={translate("documentLibraryPage.download")}
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => confirmDelete(file.id, "file", e)}
                                className="p-2 hover:bg-red-50 rounded-lg text-red-400"
                                title={translate("documentLibraryPage.delete")}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </section>
      </div>

      <Modal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        title={translate("documentLibraryPage.newFolder")}
      >
        <form onSubmit={handleAddFolder} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("documentLibraryPage.folderName")}
            </label>
            <input
              required
              autoFocus
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 font-bold uppercase tracking-widest"
          >
            {translate("documentLibraryPage.createFolder")}
          </button>
        </form>
      </Modal>

      <Modal
        isOpen={isRenameModalOpen}
        onClose={() => setIsRenameModalOpen(false)}
        title={
          renameInfo?.type === "folder"
            ? translate("documentLibraryPage.renameFolder")
            : translate("documentLibraryPage.renameFile")
        }
      >
        <form onSubmit={handleRename} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("documentLibraryPage.newName")}
            </label>
            <input
              required
              autoFocus
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none"
              value={renamingName}
              onChange={(e) => setRenamingName(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 font-bold uppercase tracking-widest"
          >
            {translate("documentLibraryPage.rename")}
          </button>
        </form>
      </Modal>

      {/* Upload Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title={translate("documentLibraryPage.uploadFileTitle")}
      >
        <form onSubmit={handleUploadFile} className="space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center bg-slate-50 hover:bg-white transition-colors group cursor-pointer mb-6"
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            />
            <Upload className="w-10 h-10 text-slate-300 group-hover:text-primary transition-colors mb-4" />
            <p className="text-sm font-medium text-slate-600">
              {selectedFile
                ? selectedFile.name
                : translate("documentLibraryPage.uploadDropzone")}
            </p>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest font-bold">
              {translate("documentLibraryPage.uploadHelp")}
            </p>
          </div>
          <button
            type="submit"
            disabled={!selectedFile || isUploading}
            className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 font-bold uppercase tracking-widest disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {isUploading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {translate("documentLibraryPage.uploading")}
              </>
            ) : (
              translate("documentLibraryPage.uploadDocument")
            )}
          </button>
        </form>
      </Modal>

      {/* Permissions Modal */}
      <Modal
        isOpen={isPermissionsModalOpen}
        onClose={() => {
          setIsPermissionsModalOpen(false);
          setSelectedFolderForPermissions(null);
        }}
        title={translate("documentLibraryPage.folderPermissions")}
      >
        <div className="space-y-6">
          {isFetchingPermissions ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-slate-500 font-medium italic">
                {translate("documentLibraryPage.loadingPermissions")}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                {translate("documentLibraryPage.permissionsDescription")}
              </p>
              
              <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <tr>
                      <th className="px-4 py-3">
                        {translate("documentLibraryPage.userRole")}
                      </th>
                      <th className="px-4 py-3 text-center">
                        {translate("documentLibraryPage.read")}
                      </th>
                      <th className="px-4 py-3 text-center">
                        {translate("documentLibraryPage.upload")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs">
                    {[
                      UserRole.ADMIN,
                      UserRole.MODERATOR,
                      UserRole.MEMBRE,
                      UserRole.AUDITEUR,
                      UserRole.PARTENAIRES_TECHNICOPRO,
                      UserRole.COMITE_COPROPRIETAIRE
                    ].map((role) => {
                      const perm = pendingPermissions[role] || { can_read: false, can_upload: false };
                      return (
                        <tr key={role} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-bold text-slate-700 capitalize">
                            {translateRole(role)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={perm.can_read}
                              onChange={(e) => setPendingPermissions({
                                ...pendingPermissions,
                                [role]: { ...perm, can_read: e.target.checked }
                              })}
                              disabled={isUpdatingPermissions}
                              className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={perm.can_upload}
                              onChange={(e) => setPendingPermissions({
                                ...pendingPermissions,
                                [role]: { ...perm, can_upload: e.target.checked }
                              })}
                              disabled={isUpdatingPermissions}
                              className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {isUpdatingPermissions && (
                <div className="flex items-center gap-2 text-[10px] font-bold text-primary animate-pulse uppercase tracking-widest">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {translate("documentLibraryPage.saveChanges")}
                </div>
              )}
            </div>
          )}
          
          <div className="flex gap-3">
            <button
              onClick={() => {
                setIsPermissionsModalOpen(false);
                setSelectedFolderForPermissions(null);
              }}
              className="flex-1 py-3 bg-white border border-slate-200 text-slate-900 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all uppercase tracking-widest"
            >
              {translate("documentLibraryPage.cancel")}
            </button>
            <button
              onClick={handleSubmitPermissions}
              disabled={isUpdatingPermissions || isFetchingPermissions}
              className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all uppercase tracking-widest disabled:opacity-50"
            >
              {translate("documentLibraryPage.savePermissions")}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title={
          deletingInfo?.type === "folder"
            ? translate("documentLibraryPage.deleteFolder")
            : translate("documentLibraryPage.deleteFile")
        }
        message={
          deletingInfo?.type === "folder"
            ? translate("documentLibraryPage.deleteFolderMessage")
            : translate("documentLibraryPage.deleteFileMessage")
        }
      />

      <Modal
        isOpen={Boolean(fileId && selectedPreviewFile)}
        onClose={handleClosePreview}
        title={
          selectedPreviewFile?.original_name ||
          translate("documentLibraryPage.filePreview")
        }
        maxWidth="max-w-6xl"
      >
        <div className="space-y-4">
          {selectedPreviewFile && (
            <div className="flex items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">
                  {selectedPreviewFile.original_name}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedPreviewFile.file_size_display} • {selectedPreviewFile.mime_type}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDownload(selectedPreviewFile.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  <Download className="w-4 h-4" />
                  {translate("documentLibraryPage.download")}
                </button>
                {previewUrl && (
                  <button
                    onClick={() => window.open(previewUrl, "_blank")}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {translate("documentLibraryPage.open")}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="min-h-[60vh] bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden">
            {isLoadingPreview ? (
              <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm font-medium text-slate-500">
                  {translate("documentLibraryPage.preparingPreview")}
                </p>
              </div>
            ) : !previewUrl || !selectedPreviewFile ? (
              <div className="h-[60vh] flex items-center justify-center text-slate-400">
                {translate("documentLibraryPage.previewUnavailable")}
              </div>
            ) : previewType === "image" ? (
              <div className="h-[60vh] flex items-center justify-center p-4 bg-slate-100">
                <img
                  src={previewUrl}
                  alt={selectedPreviewFile.original_name}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-sm"
                />
              </div>
            ) : previewType === "video" ? (
              <video
                src={previewUrl}
                controls
                className="w-full h-[60vh] bg-black"
              />
            ) : previewType === "pdf" ? (
              <iframe
                src={previewUrl}
                title={selectedPreviewFile.original_name}
                className="w-full h-[70vh]"
              />
            ) : previewType === "document" && officePreviewUrl ? (
              <iframe
                src={officePreviewUrl}
                title={selectedPreviewFile.original_name}
                className="w-full h-[70vh]"
              />
            ) : (
              <div className="h-[60vh] flex flex-col items-center justify-center gap-4 p-8 text-center">
                <File className="w-12 h-12 text-slate-300" />
                <div>
                  <p className="font-bold text-slate-700">
                    {translate("documentLibraryPage.previewNotAvailableTitle")}
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    {translate(
                      "documentLibraryPage.previewNotAvailableDescription",
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <div className="flex items-center gap-4 p-4 bg-primary/5 border border-primary/20 rounded-2xl">
        <Info className="w-5 h-5 text-primary-dark shrink-0" />
        <p className="text-xs text-primary-dark font-bold leading-tight">
          {translate("documentLibraryPage.retentionNotice")}
        </p>
      </div>
    </div>
  );
}
