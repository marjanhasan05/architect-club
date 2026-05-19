import React from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  MessageSquare,
  FileText,
  Award,
  ArrowRight,
  LayoutDashboard,
  Users,
  Calendar,
  Clock,
  MapPin,
  ChevronRight,
  TrendingUp,
  Mail,
} from "lucide-react";
import { RootState } from "../redux/store";
import { useGetForumsQuery } from "../redux/features/forum/forumApi";
import {
  useGetArticlesQuery,
  useGetArticleCategoriesQuery,
} from "../redux/features/articles/articlesApi";
import { useGetAllTrainingsQuery } from "../redux/features/trainings/trainingsApi";
import { useGetDashboardUpcomingEventsQuery } from "../redux/features/dashboard/dashboardApi";
import { useI18n } from "../i18n";

export default function Home() {
  const { user } = useSelector((state: RootState) => state.auth);
  const navigate = useNavigate();
  const { localeCode, translate } = useI18n();

  // Data Fetching
  const { data: forums = [], isLoading: isForumsLoading } = useGetForumsQuery();
  const { data: articlesData, isLoading: isArticlesLoading } =
    useGetArticlesQuery({ page: 1, pageSize: 4 });
  const { data: categoriesData } = useGetArticleCategoriesQuery();
  const { data: trainings = [], isLoading: isTrainingsLoading } =
    useGetAllTrainingsQuery();
  const { data: upcomingEvents = [], isLoading: isUpcomingEventsLoading } =
    useGetDashboardUpcomingEventsQuery();

  const articles = articlesData?.results || [];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="p-8 space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 rounded-[40px] p-12 text-white shadow-2xl">
        <div className="absolute top-0 right-0 p-12 opacity-10">
          <LayoutDashboard className="w-64 h-64 rotate-12" />
        </div>
        <div className="relative z-10 space-y-6 max-w-2xl text-left">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 text-primary rounded-full text-xs font-bold uppercase tracking-widest border border-primary/30"
          >
            <TrendingUp className="w-4 h-4" />
            {translate("homePage.hero.welcome")}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl font-black tracking-tight leading-tight"
          >
            {translate("homePage.hero.title")}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg leading-relaxed"
          >
            {translate("homePage.hero.description")}
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex gap-4 pt-4"
          >
            <button
              onClick={() => navigate("/dashboard")}
              className="px-8 py-4 bg-primary text-slate-900 rounded-2xl font-bold text-sm hover:bg-white hover:scale-105 transition-all shadow-xl flex items-center gap-2 uppercase tracking-widest"
            >
              {translate("homePage.hero.goToDashboard")}
              <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Forums Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <MessageSquare className="w-6 h-6 text-primary-dark" />
              {translate("homePage.forums.title")}
            </h2>
            <p className="text-slate-500 text-sm">
              {translate("homePage.forums.description")}
            </p>
          </div>
          <button
            onClick={() => navigate("/forums")}
            className="text-sm font-bold text-primary-dark hover:underline flex items-center gap-1 uppercase tracking-widest"
          >
            {translate("homePage.forums.viewAll")} <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {isForumsLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 bg-slate-100 rounded-3xl animate-pulse"
                />
              ))
            : forums.slice(0, 4).map((forum) => (
                <motion.div
                  key={forum.id}
                  variants={item}
                  onClick={() => navigate(`/forums/${forum.id}`)}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md hover:border-primary/50 transition-all cursor-pointer group text-left"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-primary transition-colors">
                    <MessageSquare className="w-6 h-6 text-primary-dark group-hover:text-slate-900" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2 group-hover:text-primary-dark transition-colors line-clamp-1">
                    {forum.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {forum.description ||
                      translate("homePage.forums.defaultDescription")}
                  </p>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    <span>
                      {forum.topic_count || 0} {translate("homePage.forums.topics")}
                    </span>
                    <span>
                      {forum.post_count || 0} {translate("homePage.forums.posts")}
                    </span>
                  </div>
                </motion.div>
              ))}
        </motion.div>
      </section>

      {/* Articles Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <FileText className="w-6 h-6 text-primary-dark" />
              {translate("homePage.articles.title")}
            </h2>
            <p className="text-slate-500 text-sm">
              {translate("homePage.articles.description")}
            </p>
          </div>
          <button
            onClick={() => navigate("/articles")}
            className="text-sm font-bold text-primary-dark hover:underline flex items-center gap-1 uppercase tracking-widest"
          >
            {translate("homePage.articles.explore")} <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {isArticlesLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 bg-slate-100 rounded-3xl animate-pulse"
                />
              ))
            : articles.slice(0, 4).map((article) => {
                const category =
                  categoriesData?.find((c) => c.id === article.category_id)
                    ?.name || translate("homePage.articles.general");
                return (
                  <motion.div
                    key={article.id}
                    variants={item}
                    onClick={() => navigate(`/articles/${article.id}`)}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer group flex flex-col h-full text-left"
                  >
                    <div className="h-32 bg-primary flex items-center justify-center relative overflow-hidden shrink-0">
                      <span className="text-xl font-black text-slate-900 tracking-tighter opacity-20 select-none group-hover:scale-110 transition-transform duration-500">
                        ARCHICOPRO
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/10 to-transparent" />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-primary-dark uppercase tracking-widest">
                          {category}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(article.created_at).toLocaleDateString(localeCode)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-dark transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                      <div className="mt-auto pt-4 flex items-center text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        <span>
                          {article.structured_fields?.author || "ArchiCoPro"}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
        </motion.div>
      </section>

      {/* Agenda Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <Calendar className="w-6 h-6 text-primary-dark" />
              {translate("homePage.agenda.title")}
            </h2>
            <p className="text-slate-500 text-sm">
              {translate("homePage.agenda.description")}
            </p>
          </div>
          <button
            onClick={() => navigate("/agenda")}
            className="text-sm font-bold text-primary-dark hover:underline flex items-center gap-1 uppercase tracking-widest"
          >
            {translate("homePage.agenda.fullAgenda")} <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {isUpcomingEventsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 bg-slate-100 rounded-3xl animate-pulse"
              />
            ))
          ) : upcomingEvents.length > 0 ? (
            upcomingEvents.slice(0, 4).map((event) => (
              <motion.div
                key={event.id}
                variants={item}
                onClick={() => navigate("/agenda")}
                className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md hover:border-primary/50 transition-all cursor-pointer group flex gap-4 items-center text-left"
              >
                <div className="flex-shrink-0 w-14 h-14 bg-slate-50 rounded-2xl flex flex-col items-center justify-center border border-slate-100 group-hover:bg-primary group-hover:border-primary transition-colors text-slate-900">
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-900 uppercase tracking-tighter">
                    {event.month}
                  </span>
                  <span className="text-lg font-bold group-hover:text-slate-900 leading-tight">
                    {event.day}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-primary-dark transition-colors truncate">
                    {event.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {event.location}
                  </p>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full py-8 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200">
              <p className="text-sm font-medium text-slate-400">
                {translate("homePage.agenda.empty")}
              </p>
            </div>
          )}
        </motion.div>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
              <Award className="w-6 h-6 text-primary-dark" />
              {translate("homePage.trainings.title")}
            </h2>
            <p className="text-slate-500 text-sm">
              {translate("homePage.trainings.description")}
            </p>
          </div>
          <button
            onClick={() => navigate("/trainings")}
            className="text-sm font-bold text-primary-dark hover:underline flex items-center gap-1 uppercase tracking-widest"
          >
            {translate("homePage.trainings.catalog")} <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {isTrainingsLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 bg-slate-100 rounded-3xl animate-pulse"
                />
              ))
            : trainings.slice(0, 4).map((training) => (
                <motion.div
                  key={training.id}
                  variants={item}
                  onClick={() => navigate("/trainings")}
                  className="bg-slate-50 p-6 rounded-3xl border border-slate-200 shadow-sm hover:bg-white hover:shadow-md hover:border-primary transition-all cursor-pointer group text-left"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-100 group-hover:bg-primary transition-colors">
                      <Calendar className="w-5 h-5 text-primary-dark" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg uppercase">
                      {training.duration_hours} {translate("homePage.trainings.hours")}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 mb-3 group-hover:text-primary-dark transition-colors line-clamp-1">
                    {training.title}
                  </h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      {new Date(training.training_date).toLocaleDateString(
                        localeCode,
                        { month: "long", day: "numeric" },
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {training.format === "online"
                        ? translate("homePage.trainings.videoconference")
                        : translate("homePage.trainings.onsite")}
                    </div>
                  </div>
                </motion.div>
              ))}
        </motion.div>
      </section>

      {/* Footer Info */}
      <section className="bg-slate-50 border border-slate-100 rounded-[32px] p-8 text-center space-y-4">
        <Users className="w-10 h-10 text-primary-dark mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">
          {translate("homePage.footer.title")}
        </h2>
        <p className="text-slate-500 text-sm max-w-lg mx-auto">
          {translate("homePage.footer.description")}
        </p>
        <div className="pt-2">
          <a
            href="mailto:contact@archicopro.com"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 hover:border-primary hover:text-primary-dark transition-all shadow-sm"
          >
            <Mail className="w-4 h-4 text-primary" />
            contact@archicopro.com
          </a>
        </div>
      </section>
    </div>
  );
}
