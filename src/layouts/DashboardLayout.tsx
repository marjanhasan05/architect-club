import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Navigate, Link, useLocation, Outlet } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  FileText,
  Calendar,
  BookOpen,
  ShieldCheck,
  Settings,
  LogOut,
  FolderOpen,
  Menu,
  X,
  ChevronDown,
  TrendingUp,
  Home,
  ExternalLink,
} from "lucide-react";
import { RootState } from "../redux/store";
import { logout, setUser } from "../redux/features/auth/authSlice";
import { UserRole } from "../types";
import { useGetMeQuery } from "../redux/features/auth/authApi";
import { useGetForumsQuery } from "../redux/features/forum/forumApi";
import { useGetUsersOnlineQuery } from "../redux/features/members/membersApi";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useI18n } from "../i18n";

const DashboardLayout: React.FC = () => {
  const { isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth,
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const dispatch = useDispatch();
  const location = useLocation();
  const { language, translate } = useI18n();

  const getRoleLabel = (role?: string | null) => {
    switch (role) {
      case UserRole.ADMIN:
        return translate("common.roleAdmin");
      case UserRole.MODERATOR:
        return translate("common.roleModerator");
      case UserRole.MEMBRE:
        return translate("common.roleMember");
      default:
        return role?.replace(/_/g, " ") || translate("common.member");
    }
  };

  // Automatically fetch user profile on hard refresh or if missing
  const { data: profileData } = useGetMeQuery(undefined, {
    skip: !isAuthenticated,
  });

  const { data: forumsData } = useGetForumsQuery(undefined, {
    skip: !isAuthenticated,
  });

  const { data: onlineUsersData } = useGetUsersOnlineQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [forumsDropdownOpen, setForumsDropdownOpen] = useState(false);
  const [showAllOnlineMembers, setShowAllOnlineMembers] = useState(false);

  useEffect(() => {
    if (location.pathname.startsWith("/forums")) {
      setForumsDropdownOpen(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (profileData) {
      console.log("Profile fetched successfully:", profileData.email);
      dispatch(setUser(profileData));
    }
  }, [profileData, dispatch]);

  const navItems = [
    { name: translate("common.home"), path: "/", icon: Home },
    {
      name: translate("common.dashboard"),
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: translate("common.forums"),
      path: "/forums",
      icon: MessageSquare,
    },
    {
      name: translate("common.articles"),
      path: "/articles",
      icon: FileText,
    },
    {
      name: translate("common.agenda"),
      path: "/agenda",
      icon: Calendar,
    },
    {
      name: translate("common.training"),
      path: "/trainings",
      icon: BookOpen,
    },
    {
      name: translate("common.documents"),
      path: "/documents",
      icon: FolderOpen,
    },
  ];

  const isAdmin = user?.role === UserRole.ADMIN;
  const isModerator = user?.role === UserRole.MODERATOR;

  if (isAdmin) {
    // Insert Members at position 1
    navItems.splice(1, 0, {
      name: translate("common.members"),
      path: "/directory",
      icon: Users,
    });
    navItems.push({
      name: translate("common.administration"),
      path: "/admin",
      icon: Settings,
    });
  }

  if (isModerator) {
    navItems.push({
      name: translate("common.moderation"),
      path: "/moderation",
      icon: ShieldCheck,
    });
  }

  const relativeTimeFormatter = new Intl.RelativeTimeFormat(language, {
    numeric: "auto",
  });

  const formatRelativeTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const diffInSeconds = Math.round((date.getTime() - Date.now()) / 1000);
    const absDiffInSeconds = Math.abs(diffInSeconds);
    if (absDiffInSeconds < 60)
      return relativeTimeFormatter.format(diffInSeconds, "second");
    const diffInMinutes = Math.round(diffInSeconds / 60);
    if (Math.abs(diffInMinutes) < 60)
      return relativeTimeFormatter.format(diffInMinutes, "minute");
    const diffInHours = Math.round(diffInMinutes / 60);
    if (Math.abs(diffInHours) < 24)
      return relativeTimeFormatter.format(diffInHours, "hour");
    const diffInDays = Math.round(diffInHours / 24);
    return relativeTimeFormatter.format(diffInDays, "day");
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 z-30"
          >
            <div className="p-4 flex items-center gap-3 border-b border-slate-100">
              <div className="w-10 h-10 bg-primary flex items-center justify-center rounded-lg font-black text-xl shadow-sm border-2 border-white overflow-hidden shrink-0">
                <img
                  src="/logo.png"
                  alt="Compagnie
des Architecte
de Copropriété"
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="font-black text-xs tracking-tighter text-slate-900 leading-[1.1] uppercase">
                Compagnie <br />
                des Architectes <br />
                de Copropriété
              </h1>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">
                {translate("common.navigation")}
              </div>
              {navItems.map((item) => {
                const isActive =
                  item.path === "/"
                    ? location.pathname === item.path
                    : location.pathname === item.path ||
                      location.pathname.startsWith(`${item.path}/`);

                if (item.path === "/forums") {
                  return (
                    <div key={item.path} className="space-y-1">
                      <button
                        onClick={() =>
                          setForumsDropdownOpen(!forumsDropdownOpen)
                        }
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-sm transition-colors group ${
                          isActive
                            ? "bg-primary text-slate-900"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <item.icon
                            className={`w-4 h-4 ${isActive ? "text-slate-900" : "text-slate-400 group-hover:text-slate-900"}`}
                          />
                          <span>{item.name}</span>
                        </div>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${forumsDropdownOpen ? "rotate-180" : ""}`}
                        />
                      </button>

                      <AnimatePresence>
                        {forumsDropdownOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden space-y-1 ml-4 border-l border-slate-100 pl-2"
                          >
                            <Link
                              to="/forums"
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                location.pathname === "/forums"
                                  ? "text-primary"
                                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                              }`}
                            >
                              <div
                                className={`w-1 h-1 rounded-full ${location.pathname === "/forums" ? "bg-primary" : "bg-slate-300"}`}
                              />
                              <span>
                                {translate("layout.allDiscussions")}
                              </span>
                            </Link>
                            {(forumsData || []).map((forum) => (
                              <Link
                                key={forum.id}
                                to={`/forums/${forum.id}`}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                  location.pathname.includes(
                                    `/forums/${forum.id}`,
                                  )
                                    ? "text-primary"
                                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                                }`}
                              >
                                <div
                                  className={`w-1 h-1 rounded-full ${location.pathname.includes(`/forums/${forum.id}`) ? "bg-primary" : "bg-slate-300"}`}
                                />
                                <span className="truncate">{forum.name}</span>
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors group ${
                      isActive
                        ? "bg-primary text-slate-900"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <item.icon
                      className={`w-4 h-4 ${isActive ? "text-slate-900" : "text-slate-400 group-hover:text-slate-900"}`}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Featured Members Section */}
            <div className="mx-4 mb-4 bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 bg-white/50 flex justify-between items-center">
                <h3 className="font-bold text-[10px] text-slate-500 uppercase tracking-widest">
                  {translate("common.membersOnline")}
                </h3>
                <TrendingUp className="w-3 h-3 text-emerald-500" />
              </div>
              <div className="p-3 space-y-3">
                {(onlineUsersData?.users || [])
                  .slice(0, showAllOnlineMembers ? 10 : 3)
                  .map((onlineUser) => {
                    const fullName =
                      `${onlineUser.first_name || ""} ${onlineUser.last_name || ""}`.trim() ||
                      translate("common.member");
                    const initials =
                      onlineUser.initials ||
                      fullName
                        .split(" ")
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0].toUpperCase())
                        .join("");

                    return (
                      <div
                        key={onlineUser.id}
                        className="flex items-center gap-2 group cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <div className="w-8 h-8 rounded-lg bg-white overflow-hidden border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                            {onlineUser.avatar_url ? (
                              <img
                                src={onlineUser.avatar_url}
                                alt={fullName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-slate-900 truncate group-hover:text-primary-dark transition-colors">
                            {fullName}
                          </p>
                          <p className="text-[9px] text-slate-400 font-medium">
                            {onlineUser.last_seen_at
                              ? formatRelativeTime(onlineUser.last_seen_at)
                              : translate("common.activeNow")}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                {(onlineUsersData?.users || []).length > 3 && (
                  <button
                    onClick={() =>
                      setShowAllOnlineMembers(!showAllOnlineMembers)
                    }
                    className="w-full py-2 bg-white border border-slate-200 rounded-lg text-[9px] font-bold uppercase tracking-widest text-slate-400 text-center hover:text-slate-900 hover:border-slate-300 transition-all"
                  >
                    {showAllOnlineMembers
                      ? translate("common.showLess")
                      : translate("layout.seeAll", {
                          count: (onlineUsersData?.users || []).length,
                        })}
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 space-y-2">
              <Link
                to="/profile"
                className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors group"
              >
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0 overflow-hidden border border-white">
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={translate("common.profile")}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user?.avatarInitials
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate text-slate-900">
                    {user?.first_name} {user?.last_name}
                  </p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate mt-0.5">
                    {getRoleLabel(user?.role)}
                  </p>
                </div>
              </Link>
              <button
                onClick={() => dispatch(logout())}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>{translate("common.logout")}</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100"
            >
              {sidebarOpen ? (
                <X className="w-5 h-5 text-slate-400" />
              ) : (
                <Menu className="w-5 h-5 text-slate-400" />
              )}
            </button>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-widest">
              {navItems.find((i) =>
                i.path === "/"
                  ? location.pathname === i.path
                  : location.pathname === i.path ||
                    location.pathname.startsWith(`${i.path}/`),
              )?.name || translate("layout.memberArea")}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <LanguageSwitcher compact />
            <a
              href="https://extra.archicopro.com/index.php"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-[10px] hover:bg-slate-800 transition-all shadow-lg group uppercase tracking-widest"
            >
              <span>
                {translate("layout.legacyExtranet")}
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-colors" />
            </a>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
