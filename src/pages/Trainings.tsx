import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  GraduationCap,
  Clock,
  MapPin,
  ChevronRight,
  Award,
  Plus,
  Trash2,
  Calendar as CalendarIcon,
  User as UserIcon,
  Edit2,
  Upload,
  X,
  File as FileIcon,
  Eye,
  ChevronLeft,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import TiptapEditor from "../components/ui/TiptapEditor";
import { motion, AnimatePresence } from "motion/react";
import Modal from "../components/ui/Modal";
import ConfirmModal from "../components/ui/ConfirmModal";

import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { UserRole } from "../types";
import {
  useCreateTrainingMutation,
  useDeleteTrainingMutation,
  useGetAllTrainingsQuery,
  useRegisterForTrainingMutation,
  useUnregisterFromTrainingMutation,
  useUpdateTrainingMutation,
  buildTrainingFormData,
} from "../redux/features/trainings/trainingsApi";
import { useUploadFileMutation } from "../redux/features/articles/articlesApi";
import {
  Training as ApiTraining,
  TrainingFormat,
  TrainingStatus,
  TrainingRequest,
} from "../redux/features/trainings/trainingTypes";
import {
  format,
  parse,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  setMonth,
  setYear,
  startOfWeek,
  endOfWeek,
  isSameDay,
  parseISO,
} from "date-fns";
import { useNavigate, useParams } from "react-router-dom";
import { useI18n } from "../i18n";

interface TrainingCard {
  id: string;
  title: string;
  category: string;
  duration_hours: number;
  attendees: number;
  max_attendees: number;
  status: string;
  apiStatus: TrainingStatus;
  training_date: string;
  rawTrainingDate: string;
  location: string;
  instructor: string;
  format: TrainingFormat;
  isJoined?: boolean;
  description: string;
}

const getIsoDate = () => new Date().toISOString().slice(0, 10);

const formatTrainingDate = (value: string, localeCode: string) => {
  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(localeCode, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

const getCreatorName = (training: ApiTraining, fallback: string) => {
  const name =
    `${training.created_by?.first_name || ""} ${training.created_by?.last_name || ""}`.trim();
  return name || fallback;
};

const mapTrainingToCard = (
  training: ApiTraining,
  joinedOverrides: Record<string, boolean>,
  localeCode: string,
  translate: (key: string, params?: Record<string, string | number>) => string,
): TrainingCard => {
  const isJoined = joinedOverrides[training.id] ?? training.is_registered;
  const attendees = Math.max(
    0,
    training.attendee_count +
      (isJoined && !training.is_registered ? 1 : 0) -
      (!isJoined && training.is_registered ? 1 : 0),
  );

  return {
    id: training.id,
    title: training.title,
    category:
      training.status === "completed"
        ? translate("trainingsPage.completed")
        : translate("trainingsPage.training"),
    duration_hours: training.duration_hours,
    attendees,
    max_attendees: training.max_attendees,
    status: training.is_at_capacity ? "full" : training.status,
    apiStatus: training.status,
    training_date: formatTrainingDate(training.training_date, localeCode),
    rawTrainingDate: training.training_date,
    location:
      training.format === "online"
        ? translate("trainingsPage.videoconference")
        : translate("trainingsPage.onsite"),
    instructor: getCreatorName(
      training,
      translate("trainingsPage.defaultCreator"),
    ),
    format: training.format,
    isJoined,
    description: training.description,
  };
};

type TrainingFormData = {
  title: string;
  description: string;
  format: TrainingFormat;
  training_date: string;
  duration_hours: number;
  max_attendees: number;
  status: TrainingStatus;
  attachments?: any[]; // Existing attachments from API
};

const getDefaultFormData = (): TrainingFormData => ({
  title: "",
  description: "",
  format: "online",
  training_date: getIsoDate(),
  duration_hours: 7,
  max_attendees: 20,
  status: "open",
  attachments: [],
});

export default function Trainings() {
  const { dateLocale, localeCode, translate } = useI18n();
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;
  const navigate = useNavigate();
  const { trainingId } = useParams<{ trainingId?: string }>();

  const {
    data: trainingData = [],
    isLoading: isTrainingsLoading,
    isFetching: isTrainingsFetching,
  } = useGetAllTrainingsQuery();
  const [unregisterFromTraining, { isLoading: isUnregistering }] =
    useUnregisterFromTrainingMutation();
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
  const [createTraining, { isLoading: isCreatingTraining }] =
    useCreateTrainingMutation();
  const [updateTraining, { isLoading: isUpdatingTraining }] =
    useUpdateTrainingMutation();
  const [deleteTraining, { isLoading: isDeletingTraining }] =
    useDeleteTrainingMutation();
  const [registerForTraining] = useRegisterForTrainingMutation();

  const [joinedOverrides, setJoinedOverrides] = useState<
    Record<string, boolean>
  >({});
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [selectedTraining, setSelectedTraining] = useState<TrainingCard | null>(
    null,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState<{
    show: boolean;
    msg: string;
  }>({ show: false, msg: "" });
  const [editingTrainingId, setEditingTrainingId] = useState<string | null>(
    null,
  );
  const [formData, setFormData] =
    useState<TrainingFormData>(getDefaultFormData);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [removedFileUrls, setRemovedFileUrls] = useState<string[]>([]);

  const trainings = useMemo(
    () =>
      trainingData.map((training) =>
        mapTrainingToCard(training, joinedOverrides, localeCode, translate),
      ),
    [trainingData, joinedOverrides, localeCode, translate],
  );

  useEffect(() => {
    if (!trainingId) {
      setSelectedTraining(null);
      return;
    }

    const matchedTraining = trainings.find((training) => training.id === trainingId);

    if (matchedTraining) {
      setSelectedTraining(matchedTraining);
      return;
    }

    if (!isTrainingsLoading && !isTrainingsFetching) {
      navigate("/trainings", { replace: true });
    }
  }, [trainingId, trainings, isTrainingsLoading, isTrainingsFetching, navigate]);

  const showMessage = (msg: string) => {
    setShowSuccess({ show: true, msg });
    setTimeout(() => setShowSuccess({ show: false, msg: "" }), 3000);
  };


  const handleOpenModal = () => {
    setEditingTrainingId(null);
    setFormData(getDefaultFormData());
    setSelectedFiles([]);
    setRemovedFileUrls([]);
    setIsModalOpen(true);
  };

  const handleOpenDetails = (training: TrainingCard) => {
    navigate(`/trainings/${training.id}`);
  };

  const handleCloseDetails = () => {
    navigate("/trainings");
  };

  const handleOpenEdit = (
    training: ApiTraining,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    setEditingTrainingId(training.id);
    setFormData({
      title: training.title,
      description: training.description,
      format: training.format,
      training_date: training.training_date,
      duration_hours: training.duration_hours,
      max_attendees: training.max_attendees,
      status: training.status,
      attachments: (training as any).attachments || [],
    });
    setSelectedFiles([]);
    setRemovedFileUrls([]);
    setIsModalOpen(true);
  };

  const handleJoin = async (id: string) => {
    const training = trainings.find((t) => t.id === id);

    if (!training) {
      return;
    }

    const isJoining = !training.isJoined;

    try {
      setJoiningId(id);

      if (isJoining) {
        await registerForTraining(id).unwrap();
      } else {
        await unregisterFromTraining(id).unwrap();
      }

      setJoinedOverrides((prev) => ({
        ...prev,
        [id]: isJoining,
      }));
      showMessage(
        isJoining
          ? translate("trainingsPage.registrationValidated")
          : translate("trainingsPage.registrationCancelled"),
      );
    } catch (error) {
      console.error("Training registration failed", error);
      showMessage(translate("trainingsPage.registrationUpdateError"));
    } finally {
      setJoiningId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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
      attachments: editingTrainingId ? undefined : selectedFiles,
      new_attachments: editingTrainingId ? selectedFiles : undefined,
    };

    const data = buildTrainingFormData(requestBody);

    try {
      if (editingTrainingId) {
        await updateTraining({ id: editingTrainingId, formData: data }).unwrap();
        showMessage(translate("trainingsPage.trainingUpdated"));
      } else {
        await createTraining(data).unwrap();
        showMessage(translate("trainingsPage.trainingProposed"));
      }

      setIsModalOpen(false);
      setEditingTrainingId(null);
      setFormData(getDefaultFormData());
      setSelectedFiles([]);
      setRemovedFileUrls([]);
    } catch (error) {
      console.error("Training save failed", error);
      showMessage(translate("trainingsPage.trainingSaveError"));
    }
  };

  const confirmDelete = (
    id: string,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event?.stopPropagation();
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) {
      return;
    }

    try {
      await deleteTraining(deletingId).unwrap();
      if (selectedTraining?.id === deletingId) {
        setSelectedTraining(null);
        navigate("/trainings");
      }
      setDeletingId(null);
      setIsConfirmOpen(false);
      showMessage(translate("trainingsPage.trainingDeleted"));
    } catch (error) {
      console.error("Training delete failed", error);
      showMessage(translate("trainingsPage.trainingDeleteError"));
    }
  };

  return (
    <div className="p-8 space-y-8 text-slate-900">
      <AnimatePresence>
        {showSuccess.show && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 font-bold"
          >
            <CheckCircle2 className="w-5 h-5" />
            {showSuccess.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary-dark rounded-full text-[10px] font-bold uppercase tracking-widest">
            <GraduationCap className="w-3.5 h-3.5" />
            {translate("trainingsPage.catalogBadge")}
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
            {translate("trainingsPage.title")}
          </h2>
          <p className="text-slate-500 max-w-2xl mt-4">
            {translate("trainingsPage.description")}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={handleOpenModal}
            className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95"
          >
            <Plus className="w-5 h-5" />
            {translate("trainingsPage.proposeTraining")}
          </button>
        )}
      </header>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <AnimatePresence mode="popLayout">
          {(isTrainingsLoading || isTrainingsFetching) && !trainings.length ? (
            <div className="lg:col-span-2 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
              <p className="text-slate-400 font-medium">
                {translate("trainingsPage.loading")}
              </p>
            </div>
          ) : trainings.length ? (
            trainings.map((training) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                key={training.id}
                whileHover={{ scale: 1.01 }}
                className={`bg-white rounded-3xl border ${training.status === "full" ? "border-slate-100 opacity-80" : "border-slate-200"} shadow-sm p-8 flex flex-col md:flex-row gap-8 relative overflow-hidden group cursor-pointer`}
                onClick={() => handleOpenDetails(training)}
              >
                {training.status === "full" && !training.isJoined && (
                  <div className="absolute top-0 right-0 p-4">
                    <span className="px-3 py-1 bg-red-50 text-red-600 text-[10px] font-bold uppercase rounded-lg border border-red-100">
                      {translate("trainingsPage.full")}
                    </span>
                  </div>
                )}

                {isAdmin && (
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-20">
                    <button
                      onClick={(event) => {
                        const original = trainingData.find(t => t.id === training.id);
                        if (original) handleOpenEdit(original, event);
                      }}
                      className="p-2 bg-slate-50 text-slate-300 hover:text-primary-dark rounded-xl transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(event) => confirmDelete(training.id, event)}
                      className="p-2 bg-slate-50 text-slate-300 hover:text-red-500 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="w-full md:w-48 h-48 bg-primary rounded-2xl flex-shrink-0 flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform duration-500 shadow-inner">
                  <div className="relative z-10 bg-white/90 backdrop-blur p-4 rounded-xl shadow-lg border border-white">
                    <BookOpen className="w-10 h-10 text-primary-dark" />
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-primary-dark uppercase tracking-widest">
                        {training.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${training.format === "online" ? "bg-blue-50 text-blue-600" : "bg-amber-50 text-amber-600"}`}
                      >
                        {training.format === "in_person"
                          ? translate("trainingsPage.onsite")
                          : training.format === "online"
                            ? translate("trainingsPage.formatOnline")
                            : translate("trainingsPage.formatHybrid")}
                      </span>
                    </div>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                      <Clock className="w-3.5 h-3.5" />{" "}
                      {translate("trainingsPage.hours", {
                        count: training.duration_hours,
                      })}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold leading-tight group-hover:text-primary-dark transition-colors">
                    {training.title}
                  </h3>
                  <p className="text-slate-500 text-sm mt-4 flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-slate-400" />{" "}
                    {translate("trainingsPage.instructorLabel")}{" "}
                    <span className="font-semibold text-slate-900">
                      {training.instructor}
                    </span>
                  </p>
                  <div className="pt-6 grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-tighter">
                      <CalendarIcon className="w-4 h-4 text-primary" />{" "}
                      {training.training_date}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-tighter">
                      <MapPin className="w-4 h-4 text-primary" />{" "}
                      {training.location}
                    </div>
                  </div>

                  {/* <div className="mt-auto pt-6 flex items-center justify-between gap-4 border-t border-slate-50">
                   <div className="flex-1">
                      <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2">
                         <div 
                           className={`h-1.5 rounded-full transition-all duration-1000 ${ (training.status === 'full' && !training.isJoined) ? 'bg-red-500' : 'bg-primary'}`} 
                           style={{ width: `${training.max_attendees ? Math.min((training.attendees / training.max_attendees) * 100, 100) : 100}%` }}
                         />
                      </div>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                        {training.attendees} / {training.max_attendees} registered
                      </p>
                   </div>
                   <button 
                     onClick={(event) => {
                       event.stopPropagation();
                       handleJoin(training.id);
                     }}
                     disabled={(training.status === 'full' && !training.isJoined) || joiningId === training.id}
                     className={`px-5 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-2 transition-all shadow-sm ${
                       (training.status === 'full' && !training.isJoined) || joiningId === training.id
                         ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                         : training.isJoined 
                         ? 'bg-emerald-600 text-white' 
                         : 'bg-primary text-slate-900 hover:bg-slate-900 hover:text-white'
                   }`}
                   >
                     {joiningId === training.id ? 'Saving' : training.status === 'full' && !training.isJoined ? 'Full' : training.isJoined ? 'Withdraw' : 'Register'}
                     <ChevronRight className="w-4 h-4" />
                   </button>
                </div> */}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="lg:col-span-2 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
              <p className="text-slate-400 font-medium">
                {translate("trainingsPage.noTrainings")}
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>

      <Modal
        isOpen={Boolean(trainingId && selectedTraining)}
        onClose={handleCloseDetails}
        title={translate("trainingsPage.detailsTitle")}
      >
        {selectedTraining && (
          <div className="space-y-6 text-slate-900 text-left">
            <div className="flex items-center justify-between border-b border-slate-100 mb-6">
              <div className="pb-3 text-sm font-bold uppercase tracking-widest relative text-primary-dark">
                {translate("trainingsPage.context")}
                <motion.div
                  layoutId="cert-tab-underline"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full"
                />
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center shrink-0 border border-slate-100 shadow-sm">
                    <Award className="w-8 h-8 text-primary-dark" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-primary-dark uppercase tracking-widest mb-1 block">
                      {selectedTraining.category}
                    </span>
                    <h3 className="text-2xl font-bold leading-tight">
                      {selectedTraining.title}
                    </h3>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <p className="text-sm text-slate-600 leading-relaxed italic">
                    "{selectedTraining.description}"
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary-dark">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                        {translate("trainingsPage.duration")}
                      </p>
                      <p className="text-sm font-bold">
                        {translate("trainingsPage.durationHours", {
                          count: selectedTraining.duration_hours,
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl relative overflow-hidden">
                    <div
                      className={`absolute top-0 right-0 px-2 py-0.5 text-[8px] font-bold uppercase rounded-bl-lg ${selectedTraining.format === "online" ? "bg-blue-500 text-white" : "bg-amber-500 text-white"}`}
                    >
                      {selectedTraining.format === "in_person"
                        ? translate("trainingsPage.onsite")
                        : selectedTraining.format === "online"
                          ? translate("trainingsPage.formatOnline")
                          : translate("trainingsPage.formatHybrid")}
                    </div>
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary-dark">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">
                        {translate("trainingsPage.instructor")}
                      </p>
                      <p className="text-sm font-bold">
                        {selectedTraining.instructor}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary-dark">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">
                        {translate("trainingsPage.location")}
                      </p>
                      <p className="text-sm font-bold">
                        {selectedTraining.location}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary-dark">
                      <CalendarIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">
                        {translate("trainingsPage.session")}
                      </p>
                      <p className="text-sm font-bold">
                        {selectedTraining.training_date}
                      </p>
                    </div>
                  </div>
                </div>
            </motion.div>

            <div className="pt-8 mt-4 border-t border-slate-100 flex gap-4">
              <button
                onClick={handleCloseDetails}
                className="flex-1 py-4 border border-slate-200 rounded-2xl font-bold text-sm text-slate-500 hover:bg-slate-50 transition-all uppercase tracking-widest"
              >
                {translate("trainingsPage.close")}
              </button>
              <button
                onClick={() => {
                  handleCloseDetails();
                  handleJoin(selectedTraining.id);
                }}
                disabled={
                  (selectedTraining.status === "full" &&
                    !selectedTraining.isJoined) ||
                  joiningId === selectedTraining.id
                }
                className={`flex-[2] py-4 rounded-2xl font-bold text-sm transition-all shadow-xl uppercase tracking-widest ${
                  selectedTraining.isJoined
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {joiningId === selectedTraining.id
                  ? translate("trainingsPage.savingEllipsis")
                  : selectedTraining.isJoined
                    ? translate("trainingsPage.withdrawFromCourse")
                    : translate("trainingsPage.joinTrainingSession")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTrainingId(null);
        }}
        title={
          editingTrainingId
            ? translate("trainingsPage.editTraining")
            : translate("trainingsPage.proposeNewTraining")
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label={translate("trainingsPage.trainingTitle")}
            value={formData.title || ""}
            onChange={(val) => setFormData({ ...formData, title: val })}
          />
          <div className="grid grid-cols-2 gap-4">
            <BeautifulDateTimePicker
              label={translate("trainingsPage.trainingDate")}
              type="date"
              value={formData.training_date || ""}
              onChange={(val) =>
                setFormData({ ...formData, training_date: val })
              }
              icon={<CalendarIcon className="w-4 h-4 text-primary" />}
            />
            <SelectField
              label={translate("trainingsPage.format")}
              options={[
                {
                  label: translate("trainingsPage.formatOnline"),
                  value: "online",
                },
                {
                  label: translate("trainingsPage.formatInPerson"),
                  value: "in_person",
                },
                {
                  label: translate("trainingsPage.formatHybrid"),
                  value: "hybrid",
                },
              ]}
              value={formData.format}
              onChange={(val) =>
                setFormData({ ...formData, format: val as TrainingFormat })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label={translate("trainingsPage.durationHoursLabel")}
              type="number"
              value={formData.duration_hours || 0}
              onChange={(val) =>
                setFormData({ ...formData, duration_hours: parseInt(val) })
              }
            />
            <FormField
              label={translate("trainingsPage.maxAttendees")}
              type="number"
              value={formData.max_attendees || 20}
              onChange={(val) =>
                setFormData({ ...formData, max_attendees: parseInt(val) })
              }
            />
            <SelectField
              label={translate("trainingsPage.statusOptional")}
              options={[
                { label: translate("trainingsPage.statusOpen"), value: "open" },
                { label: translate("trainingsPage.statusFull"), value: "full" },
                {
                  label: translate("trainingsPage.statusCompleted"),
                  value: "completed",
                },
                {
                  label: translate("trainingsPage.statusCancelled"),
                  value: "cancelled",
                },
              ]}
              value={formData.status}
              onChange={(val) =>
                setFormData({ ...formData, status: val as TrainingStatus })
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              {translate("trainingsPage.attachmentsLabel")}
            </label>
            {editingTrainingId &&
              formData.attachments &&
              formData.attachments.length > 0 && (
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
                            title={translate("trainingsPage.viewFile")}
                          >
                            <Eye className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              if (isRemoved)
                                setRemovedFileUrls(
                                  removedFileUrls.filter((u) => u !== file.url),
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
                                ? translate("trainingsPage.restoreFile")
                                : translate("trainingsPage.removeFile")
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
              {translate("trainingsPage.descriptionLabel")}
            </label>
            <TiptapEditor
              content={formData.description || ""}
              onChange={(content) =>
                setFormData({ ...formData, description: content })
              }
              onImageUpload={handleImageUpload}
            />
          </div>

          <button
            type="submit"
            disabled={isCreatingTraining || isUpdatingTraining}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 font-bold uppercase tracking-widest shadow-lg disabled:opacity-50"
          >
            {editingTrainingId ? (
              isUpdatingTraining ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                  {translate("trainingsPage.savingEllipsis")}
                </>
              ) : (
                translate("trainingsPage.saveTraining")
              )
            ) : isCreatingTraining ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                {translate("trainingsPage.publishing")}
              </>
            ) : (
              translate("trainingsPage.publishTraining")
            )}
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => {
          if (!isDeletingTraining) {
            setIsConfirmOpen(false);
            setDeletingId(null);
          }
        }}
        onConfirm={handleDelete}
        title={translate("trainingsPage.deleteTraining")}
        message={translate("trainingsPage.deleteTrainingMessage")}
        confirmText={translate("common.confirm")}
        loadingText={translate("common.confirm")}
        isLoading={isDeletingTraining}
        closeOnConfirm={false}
      />
    </div>
  );
}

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
        <option value="">
          {translate("trainingsPage.selectLabel", { label })}
        </option>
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
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(new Date());
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const weekdayLabels = eachDayOfInterval({
    start: startOfWeek(new Date()),
    end: endOfWeek(new Date()),
  }).map((day) => format(day, "EEE", { locale: dateLocale }));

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
      <div className="p-4 w-72 bg-white rounded-3xl shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 relative">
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
          {weekdayLabels.map((day) => (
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
      <div className="p-4 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 flex gap-4 max-h-72 overflow-hidden relative">
        <div className="flex-1 overflow-y-auto pr-2 space-y-1 custom-scrollbar">
          <div className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-2 px-2">
            {translate("trainingsPage.hour")}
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
            {translate("trainingsPage.minute")}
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
              {translate("trainingsPage.selectLabel", { label })}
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
              {translate("trainingsPage.clickOrDragDrop")}
            </p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              {translate("trainingsPage.attachmentsHint")}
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
