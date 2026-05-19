import React, { useEffect, useState } from "react";
import {
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  Users,
  ChevronLeft,
  ChevronRight,
  Filter,
  Download,
  Plus,
  Trash2,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import TiptapEditor from "../../components/ui/TiptapEditor";
import { motion, AnimatePresence } from "motion/react";
import {
  format,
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
  parse,
  isWithinInterval,
} from "date-fns";
import Modal from "../../components/ui/Modal";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { useI18n } from "../../i18n";

import { useSelector } from "react-redux";
import { RootState } from "../../redux/store";
import { UserRole } from "../../types";
import {
  useGetEventsQuery,
  useGetUpcomingEventsQuery,
  useDeleteEventMutation,
  useCreateEventMutation,
  useRegisterForEventMutation,
  useUnregisterFromEventMutation,
  useGetEventRegistrationsQuery,
} from "../../redux/features/events/eventsApi";
import { useUploadFileMutation } from "../../redux/features/articles/articlesApi";
import { Event as APIEvent } from "../../redux/features/events/eventTypes";
import { parseISO, isSameDay } from "date-fns";
import { useNavigate, useParams } from "react-router-dom";

const YEARS = Array.from({ length: 21 }, (_, i) => 2020 + i);

export default function Agenda() {
  const { dateLocale, translate } = useI18n();
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;
  const navigate = useNavigate();
  const { agendaId } = useParams<{ agendaId?: string }>();
  const canSeeParticipants =
    user?.role === UserRole.ADMIN || user?.role === UserRole.MODERATOR;

  const [currentMonth, setCurrentMonth] = useState(new Date());

  // API Fetching
  const { data: apiEvents, isLoading: isLoadingEvents } = useGetEventsQuery();
  const {
    data: upcomingEvents,
    isLoading: isLoadingUpcoming,
    isError: isUpcomingError,
  } = useGetUpcomingEventsQuery({ limit: 6 });

  const [createEvent, { isLoading: isCreatingEvent }] =
    useCreateEventMutation();
  const [deleteEvent] = useDeleteEventMutation();
  const [registerForEvent, { isLoading: isRegistering }] =
    useRegisterForEventMutation();
  const [unregisterFromEvent, { isLoading: isUnregistering }] =
    useUnregisterFromEventMutation();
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const { data: registrationsData, isLoading: isLoadingRegistrations } =
    useGetEventRegistrationsQuery(selectedEventId || "", {
      skip: !selectedEventId,
    });

  const selectedEvent = (apiEvents || []).find((e) => e.id === selectedEventId);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    event_type: "general",
    event_date: format(new Date(), "yyyy-MM-dd"),
    end_date: format(new Date(), "yyyy-MM-dd"),
    event_time: "14:00",
    location: "Zoom",
    description: "",
    max_attendees: 50,
    is_public: false,
  });
  const [showSuccess, setShowSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "participants">("info");
  const [dayViewModal, setDayViewModal] = useState<{
    isOpen: boolean;
    date: Date | null;
    events: APIEvent[];
  }>({
    isOpen: false,
    date: null,
    events: [],
  });
  const [successMsg, setSuccessMsg] = useState("");

  const notifySuccess = (
    msg: string = translate("agendaPage.operationSuccessful"),
  ) => {
    setSuccessMsg(msg);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const weekdayLabels = [
    translate("agendaPage.weekdayMon"),
    translate("agendaPage.weekdayTue"),
    translate("agendaPage.weekdayWed"),
    translate("agendaPage.weekdayThu"),
    translate("agendaPage.weekdayFri"),
    translate("agendaPage.weekdaySat"),
    translate("agendaPage.weekdaySun"),
  ];
  const pickerWeekdayLabels = eachDayOfInterval({
    start: startOfWeek(new Date()),
    end: endOfWeek(new Date()),
  }).map((day) => format(day, "EEE", { locale: dateLocale }));

  const translateEventType = (type: string) => {
    if (type === "training") return translate("agendaPage.eventTypeTraining");
    if (type === "commission")
      return translate("agendaPage.eventTypeCommission");
    if (type === "board") return translate("agendaPage.eventTypeBoard");
    return translate("agendaPage.eventTypeGeneral");
  };

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  useEffect(() => {
    if (!agendaId) {
      setSelectedEventId(null);
      return;
    }

    const matchedEvent = (apiEvents || []).find((event) => event.id === agendaId);

    if (matchedEvent) {
      setSelectedEventId(matchedEvent.id);
      setActiveTab("info");
      return;
    }

    if (!isLoadingEvents) {
      navigate("/agenda", { replace: true });
    }
  }, [agendaId, apiEvents, isLoadingEvents, navigate]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createEvent(formData).unwrap();

      setIsModalOpen(false);
      setFormData({
        title: "",
        event_type: "general",
        event_date: format(new Date(), "yyyy-MM-dd"),
        end_date: format(new Date(), "yyyy-MM-dd"),
        event_time: "14:00",
        location: "Zoom",
        description: "",
        max_attendees: 50,
        is_public: false,
      });
      notifySuccess(translate("agendaPage.eventCreatedSuccess"));
    } catch (err) {
      console.error("Failed to create event:", err);
    }
  };

  const confirmDeleteEvent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDeleteEvent = async () => {
    if (deletingId) {
      try {
        await deleteEvent(deletingId).unwrap();
        if (selectedEventId === deletingId) {
          setSelectedEventId(null);
          navigate("/agenda");
        }
        setDeletingId(null);
        setIsConfirmOpen(false);
        notifySuccess(translate("agendaPage.eventDeletedSuccess"));
      } catch (err) {
        console.error("Failed to delete event:", err);
      }
    }
  };

  const handleToggleRegistration = async (
    id: string,
    isRegistered: boolean,
  ) => {
    try {
      if (isRegistered) {
        await unregisterFromEvent(id).unwrap();
        notifySuccess(translate("agendaPage.unregisteredSuccess"));
      } else {
        await registerForEvent(id).unwrap();
        notifySuccess(translate("agendaPage.registeredSuccess"));
      }
    } catch (err) {
      console.error("Registration error:", err);
    }
  };

  const handleEventClick = (event: APIEvent) => {
    navigate(`/agenda/${event.id}`);
  };

  const handleCloseDetails = () => {
    navigate("/agenda");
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
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(new Date());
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
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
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
            {pickerWeekdayLabels.map((day) => (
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
              {translate("agendaPage.hour")}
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
              {translate("agendaPage.minute")}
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
                {translate("agendaPage.selectLabel", { label })}
              </span>
            )}
          </div>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
            <Plus className="w-3 h-3 rotate-45" />
          </div>
        </div>

        <AnimatePresence mode="wait">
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

  const handleMonthChange = (monthIndex: number) => {
    setCurrentMonth(setMonth(currentMonth, monthIndex));
  };

  const handleYearChange = (year: number) => {
    setCurrentMonth(setYear(currentMonth, year));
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
            {successMsg}
          </motion.div>
        )}
      </AnimatePresence>
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">
            {translate("agendaPage.title")}
          </h2>
          <p className="text-slate-500 mt-4 text-sm">
            {translate("agendaPage.description")}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-2 bg-primary text-slate-900 rounded-xl text-sm font-bold shadow-sm hover:bg-primary-dark transition-all"
          >
            <CalendarCheck className="w-4 h-4" />
            {translate("agendaPage.newEvent")}
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 ">
        {/* Agenda Grid */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm">
                <select
                  value={currentMonth.getMonth()}
                  onChange={(e) => handleMonthChange(parseInt(e.target.value))}
                  className="bg-transparent border-none outline-none text-sm font-bold text-slate-900 cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index} value={index}>
                      {format(setMonth(new Date(), index), "MMMM", {
                        locale: dateLocale,
                      })}
                    </option>
                  ))}
                </select>
                <select
                  value={currentMonth.getFullYear()}
                  onChange={(e) => handleYearChange(parseInt(e.target.value))}
                  className="bg-transparent border-none outline-none text-sm font-bold text-slate-900 cursor-pointer"
                >
                  {YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1 ma">
                <button
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 bg-white border border-slate-100 shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 bg-white border border-slate-100 shadow-sm"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
              {format(currentMonth, "MMMM yyyy", { locale: dateLocale })}
            </div>
          </div>

          <div className="relative">
            {isLoadingEvents && (
              <div className="absolute inset-0 z-20 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-white rounded-3xl shadow-xl flex items-center justify-center border border-slate-100">
                    <RefreshCw className="w-8 h-8 animate-spin text-primary" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 animate-pulse">
                    {translate("agendaPage.syncingAgenda")}
                  </p>
                </div>
              </div>
            )}
            <div className="">
              <div className="grid grid-cols-7 border-b border-slate-100">
                {weekdayLabels.map((day) => (
                    <div
                      key={day}
                      className="py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50/20"
                    >
                      {day}
                    </div>
                  ))}
              </div>
              <div className="grid grid-cols-7 auto-rows-[120px]">
                {days.map((day) => {
                  const dayEvents = (apiEvents || []).filter((e) => {
                    const startDate = parseISO(e.event_date);
                    const endDate = parseISO(e.end_date || e.event_date);
                    return isWithinInterval(day, {
                      start: startDate,
                      end: endDate,
                    });
                  });
                  return (
                    <div
                      key={day.toString()}
                      className={`border-r border-b border-slate-50 p-2 hover:bg-slate-50/50 transition-colors relative ${!isSameMonth(day, currentMonth) ? "opacity-30" : ""}`}
                    >
                      <span
                        className={` text-sm font-bold ${isToday(day) ? "w-8 h-8 flex items-center justify-center bg-primary rounded-full shadow-sm text-slate-900" : " pl-4 text-slate-400"}`}
                      >
                        {format(day, "d")}
                      </span>

                      {/* Event posting */}
                      {dayEvents.length > 0 ? (
                        <div className="mt-2 space-y-1 text-slate-900">
                          <div
                            onClick={() => handleEventClick(dayEvents[0])}
                            className={`text-[9px] font-bold py-1 px-1.5 rounded truncate border shadow-xs group/item flex items-center justify-between overflow-hidden cursor-pointer ${
                              dayEvents[0].event_type === "training"
                                ? "bg-blue-50 text-blue-700 border-blue-100"
                                : dayEvents[0].event_type === "commission"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                  : dayEvents[0].event_type === "board"
                                    ? "bg-purple-50 text-purple-700 border-purple-100"
                                    : "bg-amber-50 text-amber-700 border-amber-100"
                            }`}
                          >
                            <span className="truncate">
                              {dayEvents[0].title}
                            </span>
                            {isAdmin && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  confirmDeleteEvent(dayEvents[0].id, e);
                                }}
                                className="opacity-0 group-hover/item:opacity-100 bg-white/50 rounded-sm"
                              >
                                <Trash2 className="w-2 h-2 text-red-500" />
                              </button>
                            )}
                          </div>

                          {dayEvents.length > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDayViewModal({
                                  isOpen: true,
                                  date: day,
                                  events: dayEvents,
                                });
                              }}
                              className="w-full py-1 bg-slate-50 border border-slate-100 rounded text-[9px] font-bold text-slate-400 flex items-center justify-center gap-1 hover:bg-primary/20 hover:text-primary-dark transition-all"
                            >
                              <Plus className="w-2 h-2" />{" "}
                              {translate("agendaPage.calendarMore", {
                                count: dayEvents.length - 1,
                              })}
                            </button>
                          )}
                        </div>
                      ) : (
                        <></>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming List */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm text-slate-900">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold">
                {translate("agendaPage.upcoming")}
              </h3>
              <Filter className="w-4 h-4 text-slate-400" />
            </div>

            {/* Upcomming event Items */}
            <div className="space-y-6">
              {isLoadingUpcoming ? (
                // Skeleton Loader
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex gap-4 animate-pulse">
                    <div className="flex-shrink-0 w-12 h-12 bg-slate-100 rounded-2xl" />
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-slate-100 rounded w-3/4" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                ))
              ) : isUpcomingError ? (
                <div className="py-8 text-center text-red-400 bg-red-50/50 rounded-2xl border border-red-100">
                  <XCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-[10px] font-bold uppercase tracking-widest">
                    {translate("agendaPage.failedToLoadEvents")}
                  </p>
                </div>
              ) : upcomingEvents && upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => {
                  const eDate = parseISO(event.event_date);
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={event.id}
                      className="group cursor-pointer"
                      onClick={() => handleEventClick(event)}
                    >
                      <div className="flex gap-4">
                        <div className="flex-shrink-0 w-12 h-12 bg-slate-50 rounded-2xl flex flex-col items-center justify-center border border-slate-100 group-hover:bg-primary group-hover:border-primary transition-colors text-slate-900">
                          <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-900 uppercase tracking-tighter">
                            {format(eDate, "MMM", { locale: dateLocale })}
                          </span>
                          <span className="text-lg font-bold group-hover:text-slate-900 leading-tight">
                            {format(eDate, "d")}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold group-hover:text-primary-dark transition-colors truncate">
                            {event.title}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {event.event_time}
                          </p>
                          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {event.location}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-slate-400 bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                  <CalendarIcon className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-1">
                    {translate("agendaPage.quietHorizon")}
                  </p>
                  <p className="text-[9px] font-medium italic">
                    {translate("agendaPage.noUpcomingEvents")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={translate("agendaPage.createNewEvent")}
      >
        <form onSubmit={handleAddEvent} className="space-y-4 text-slate-900">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("agendaPage.eventTitle")}
            </label>
            <input
              required
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <BeautifulDateTimePicker
              label={translate("agendaPage.startDate")}
              type="date"
              value={formData.event_date}
              onChange={(val) => setFormData({ ...formData, event_date: val })}
              icon={<CalendarIcon className="w-4 h-4 text-primary" />}
            />
            <BeautifulDateTimePicker
              label={translate("agendaPage.endDate")}
              type="date"
              value={formData.end_date}
              onChange={(val) => setFormData({ ...formData, end_date: val })}
              icon={<CalendarIcon className="w-4 h-4 text-primary" />}
            />
            <BeautifulDateTimePicker
              label={translate("agendaPage.eventTime")}
              type="time"
              value={formData.event_time}
              onChange={(val) => setFormData({ ...formData, event_time: val })}
              icon={<Clock className="w-4 h-4 text-primary" />}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("agendaPage.eventType")}
              </label>
              <select
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-primary/10 outline-none font-bold text-sm transition-all"
                value={formData.event_type}
                onChange={(e) =>
                  setFormData({ ...formData, event_type: e.target.value })
                }
              >
                <option value="general">
                  {translate("agendaPage.eventTypeGeneral")}
                </option>
                <option value="training">
                  {translate("agendaPage.eventTypeTraining")}
                </option>
                <option value="commission">
                  {translate("agendaPage.eventTypeCommission")}
                </option>
                <option value="board">
                  {translate("agendaPage.eventTypeBoard")}
                </option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {translate("agendaPage.maxAttendees")}
              </label>
              <input
                type="number"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-primary/10 outline-none font-bold text-sm transition-all"
                value={formData.max_attendees}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    max_attendees: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("agendaPage.location")}
            </label>
            <input
              required
              type="text"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm"
              value={formData.location}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {translate("agendaPage.descriptionLabel")}
            </label>
            <TiptapEditor
              content={formData.description}
              onChange={(content) =>
                setFormData({ ...formData, description: content })
              }
              placeholder={translate("agendaPage.descriptionPlaceholder")}
              onImageUpload={handleImageUpload}
            />
          </div>
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <input
              type="checkbox"
              id="is_public"
              className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
              checked={formData.is_public}
              onChange={(e) =>
                setFormData({ ...formData, is_public: e.target.checked })
              }
            />
            <label
              htmlFor="is_public"
              className="text-xs font-bold text-slate-700 uppercase tracking-widest cursor-pointer"
            >
              {translate("agendaPage.publicEvent")}
            </label>
          </div>
          <button
            type="submit"
            disabled={isCreatingEvent}
            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isCreatingEvent ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                {translate("agendaPage.syncingToNexus")}
              </>
            ) : (
              translate("agendaPage.createEvent")
            )}
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDeleteEvent}
        title={translate("agendaPage.deleteEvent")}
        message={translate("agendaPage.deleteEventMessage")}
      />
      {/* Event Details Modal */}
      <Modal
        isOpen={Boolean(agendaId && selectedEvent)}
        onClose={handleCloseDetails}
        title={translate("agendaPage.eventDetails")}
      >
        {selectedEvent && (
          <div className="space-y-6 text-slate-900 text-left">
            <div className="flex items-center justify-between border-b border-slate-100">
              <div className="flex gap-6">
                <button
                  onClick={() => setActiveTab("info")}
                  className={`pb-3 text-sm font-bold uppercase tracking-widest transition-all relative ${
                    activeTab === "info"
                      ? "text-primary-dark"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {translate("agendaPage.details")}
                  {activeTab === "info" && (
                    <motion.div
                      layoutId="tab-underline"
                      className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full"
                    />
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("participants")}
                  className={`pb-3 text-sm font-bold uppercase tracking-widest transition-all relative ${
                    activeTab === "participants"
                      ? "text-primary-dark"
                      : selectedEvent.attendee_count >=
                          selectedEvent.max_attendees
                        ? "text-red-500 hover:text-red-600"
                        : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {translate("agendaPage.participants", {
                    count: selectedEvent.attendee_count,
                  })}
                  {activeTab === "participants" && (
                    <motion.div
                      layoutId="tab-underline"
                      className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full"
                    />
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === "info" ? (
                <motion.div
                  key="info"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="space-y-6"
                >
                  <div
                    className={`w-fit px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                      selectedEvent.event_type === "training"
                        ? "bg-blue-50 text-blue-700"
                        : selectedEvent.event_type === "commission"
                          ? "bg-emerald-50 text-emerald-700"
                          : selectedEvent.event_type === "board"
                            ? "bg-purple-50 text-purple-700"
                            : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {translateEventType(selectedEvent.event_type)}
                  </div>

                  <h3 className="text-2xl font-bold leading-tight">
                    {selectedEvent.title}
                  </h3>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-4 text-slate-600">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                        <CalendarIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                          {translate("agendaPage.date")}
                        </p>
                        <p className="font-bold">
                          {selectedEvent.end_date &&
                          selectedEvent.end_date !== selectedEvent.event_date
                            ? `${format(parseISO(selectedEvent.event_date), "EEEE, MMMM d, yyyy", {
                                locale: dateLocale,
                              })} - ${format(parseISO(selectedEvent.end_date), "EEEE, MMMM d, yyyy", {
                                locale: dateLocale,
                              })}`
                            : format(
                                parseISO(selectedEvent.event_date),
                                "EEEE, MMMM d, yyyy",
                                { locale: dateLocale },
                              )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-slate-600">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                          {translate("agendaPage.time")}
                        </p>
                        <p className="font-bold">{selectedEvent.event_time}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-slate-600">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                          {translate("agendaPage.location")}
                        </p>
                        <p className="font-bold">{selectedEvent.location}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="participants"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-4"
                >
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <p className="text-xs text-slate-500 font-medium">
                      {canSeeParticipants
                        ? translate("agendaPage.fullRegistryMessage")
                        : translate("agendaPage.privacyRestrictedMessage")}
                    </p>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2 custom-scrollbar text-left">
                    {!canSeeParticipants ? (
                      <div className="py-12 text-center text-slate-400">
                        <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 border border-slate-100">
                          <Users className="w-6 h-6 opacity-40" />
                        </div>
                        <p className="font-bold text-[10px] uppercase tracking-widest">
                          {translate("agendaPage.privacyRestricted")}
                        </p>
                        <p className="text-[9px] mt-1 italic font-medium">
                          {translate("agendaPage.registryLimited")}
                        </p>
                      </div>
                    ) : isLoadingRegistrations ? (
                      <div className="py-12 text-center">
                        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
                        <p className="text-xs text-slate-400 mt-2 font-bold uppercase tracking-widest">
                          {translate("agendaPage.retrievingRegistry")}
                        </p>
                      </div>
                    ) : registrationsData?.registrations &&
                      registrationsData.registrations.length > 0 ? (
                      registrationsData.registrations.map((reg) => (
                        <div
                          key={reg.id}
                          className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100"
                        >
                          <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-[10px] font-black text-primary uppercase">
                            {(reg.user.first_name?.[0] || "") +
                              (reg.user.last_name?.[0] || "")}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {reg.user.first_name} {reg.user.last_name}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                              {translate("agendaPage.joinedOn", {
                                date: format(parseISO(reg.registered_at), "PPP", {
                                  locale: dateLocale,
                                }),
                              })}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 text-center text-slate-400">
                        <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p className="font-medium text-sm">
                          {translate("agendaPage.noMembersRegistered")}
                        </p>
                        <p className="text-xs mt-1">
                          {translate("agendaPage.beFirstToJoin")}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-6 border-t border-slate-100 space-y-2">
              {selectedEvent.is_registered ? (
                <button
                  disabled={isUnregistering || isRegistering}
                  onClick={() =>
                    handleToggleRegistration(selectedEvent.id, true)
                  }
                  className="w-full py-4 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-all uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isUnregistering ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      {translate("agendaPage.unregistering")}
                    </>
                  ) : (
                    translate("agendaPage.unregisterFromEvent")
                  )}
                </button>
              ) : (
                <button
                  disabled={
                    isRegistering ||
                    isUnregistering ||
                    (selectedEvent.attendee_count >=
                      selectedEvent.max_attendees &&
                      !selectedEvent.is_registered)
                  }
                  onClick={() =>
                    handleToggleRegistration(selectedEvent.id, false)
                  }
                  className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all uppercase tracking-widest shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {isRegistering ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      {translate("agendaPage.registering")}
                    </>
                  ) : selectedEvent.attendee_count >=
                      selectedEvent.max_attendees &&
                    !selectedEvent.is_registered ? (
                    translate("agendaPage.eventAtCapacity")
                  ) : (
                    translate("agendaPage.registerForEvent")
                  )}
                </button>
              )}
              <button
                onClick={handleCloseDetails}
                className="w-full py-4 mt-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all uppercase tracking-widest"
              >
                {translate("agendaPage.close")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Day List View Modal */}
      <Modal
        isOpen={dayViewModal.isOpen}
        onClose={() => setDayViewModal({ ...dayViewModal, isOpen: false })}
        title={
          dayViewModal.date
            ? format(dayViewModal.date, "MMMM d, yyyy", { locale: dateLocale })
            : translate("agendaPage.dailyEvents")
        }
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {dayViewModal.events.map((event) => (
            <div
              key={event.id}
              onClick={() => {
                setDayViewModal({ ...dayViewModal, isOpen: false });
                handleEventClick(event);
              }}
              className={`p-4 rounded-2xl border flex items-center justify-between group cursor-pointer transition-all hover:translate-x-1 ${
                event.event_type === "training"
                  ? "bg-blue-50 border-blue-100 hover:bg-blue-100"
                  : event.event_type === "commission"
                    ? "bg-emerald-50 border-emerald-100 hover:bg-emerald-100"
                    : event.event_type === "board"
                      ? "bg-purple-50 border-purple-100 hover:bg-purple-100"
                      : "bg-amber-50 border-amber-100 hover:bg-amber-100"
              }`}
            >
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">
                  {event.event_time} • {translateEventType(event.event_type)}
                </span>
                <span className="font-bold text-sm text-slate-900 group-hover:text-primary-dark transition-colors">
                  {event.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    onClick={(e) => {
                      setDayViewModal({ ...dayViewModal, isOpen: false });
                      confirmDeleteEvent(event.id, e);
                    }}
                    className="p-2 hover:bg-red-50 rounded-xl text-slate-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary-dark transition-all" />
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
