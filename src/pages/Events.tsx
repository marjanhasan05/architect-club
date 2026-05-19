import React, { useEffect, useState } from 'react';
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
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isToday, 
  addMonths, 
  subMonths,
  isWithinInterval,
} from 'date-fns';
import { enUS } from 'date-fns/locale';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';

import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import { UserRole } from '../types';
import { useNavigate, useParams } from 'react-router-dom';

interface Event {
  id: string;
  title: string;
  type: string;
  date: Date;
  endDate: Date;
  location: string;
  participants: { name: string; initials: string }[];
}


export default function Events() {
  const { user } = useSelector((state: RootState) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;
  const navigate = useNavigate();
  const { eventId } = useParams<{ eventId?: string }>();

  const [currentMonth, setCurrentMonth] = useState(new Date(2024, 3, 1));
  const [events, setEvents] = useState<Event[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: '', type: 'general', day: '12', endDay: '12', time: '14:00', location: 'Zoom' });
  const [showSuccess, setShowSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'participants'>('info');
  const [successMsg, setSuccessMsg] = useState('');


  const notifySuccess = (msg: string = 'Operation successful!') => {
    setSuccessMsg(msg);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  });

  useEffect(() => {
    if (!eventId) {
      setSelectedEvent(null);
      return;
    }

    const matchedEvent = events.find((event) => event.id === eventId);

    if (matchedEvent) {
      setSelectedEvent(matchedEvent);
      setActiveTab('info');
      return;
    }

    navigate('/events', { replace: true });
  }, [eventId, events, navigate]);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const [hours, minutes] = formData.time.split(':');
    const newEvent: Event = {
      id: Math.random().toString(36).substr(2, 9),
      title: formData.title,
      type: formData.type,
      date: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), parseInt(formData.day), parseInt(hours), parseInt(minutes)),
      endDate: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), parseInt(formData.endDay), parseInt(hours), parseInt(minutes)),
      location: formData.location,
      participants: []
    };
    setEvents([...events, newEvent]);
    setIsModalOpen(false);
    setFormData({ title: '', type: 'general', day: '12', endDay: '12', time: '14:00', location: 'Zoom' });
    notifySuccess('Event created successfully!');
  };

  const confirmDeleteEvent = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    setIsConfirmOpen(true);
  };

  const handleDeleteEvent = () => {
    if (deletingId) {
      if (selectedEvent?.id === deletingId) {
        setSelectedEvent(null);
        navigate('/events');
      }
      setEvents(events.filter(ev => ev.id !== deletingId));
      setDeletingId(null);
      notifySuccess('Event deleted successfully!');
    }
  };

  const handleJoinEvent = () => {
    notifySuccess('Registration recorded!');
  };

  const handleEventClick = (event: Event) => {
    navigate(`/events/${event.id}`);
  };

  const handleCloseDetails = () => {
    navigate('/events');
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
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
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 underline decoration-primary decoration-4 underline-offset-8">Event Calendar</h2>
          <p className="text-slate-500 mt-4 text-sm">Meetings, trainings, and association commissions.</p>
        </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm text-slate-600">
            <Download className="w-4 h-4" /> Export ICS
          </button>
          {isAdmin && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-slate-900 rounded-xl text-sm font-bold shadow-sm hover:bg-primary-dark transition-all"
            >
              <CalendarCheck className="w-4 h-4" />
              New Event
            </button>
          )}

      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Calendar Grid */}
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                 <h3 className="text-xl font-bold capitalize text-slate-900">{format(currentMonth, 'MMMM yyyy', { locale: enUS })}</h3>
                 <div className="flex gap-1">
                    <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400"><ChevronLeft className="w-5 h-5" /></button>
                    <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400"><ChevronRight className="w-5 h-5" /></button>
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-7 border-b border-slate-100">
             {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
               <div key={day} className="py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50/20">{day}</div>
             ))}
           </div>

           <div className="grid grid-cols-7 auto-rows-[120px]">
              {days.map((day) => {
                const dayEvents = events.filter(
                  (e) =>
                    isWithinInterval(day, {
                      start: e.date,
                      end: e.endDate,
                    }) && isSameMonth(day, currentMonth),
                );
                return (
                  <div key={day.toString()} className={`border-r border-b border-slate-50 p-2 hover:bg-slate-50/50 transition-colors relative ${!isSameMonth(day, currentMonth) ? 'opacity-30' : ''}`}>
                     <span className={`text-sm font-bold ${isToday(day) ? 'w-8 h-8 flex items-center justify-center bg-primary rounded-full shadow-sm text-slate-900' : 'text-slate-400'}`}>
                       {format(day, 'd')}
                     </span>
                     <div className="mt-2 space-y-1 text-slate-900">
                        {dayEvents.map(event => (
                          <div 
                            key={event.id}
                            onClick={() => handleEventClick(event)}
                            className={`text-[9px] font-bold py-1 px-1.5 rounded truncate border shadow-xs group/item flex items-center justify-between overflow-hidden cursor-pointer ${
                              event.type === 'training' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                              event.type === 'commission' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                              event.type === 'board' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                              'bg-amber-50 text-amber-700 border-amber-100'
                            }`}
                          >
                             <span className="truncate">{event.title}</span>
                             {isAdmin && (
                               <button 
                                 onClick={(e) => confirmDeleteEvent(event.id, e)}
                                 className="opacity-0 group-hover/item:opacity-100 bg-white/50 rounded-sm"
                               >
                                 <Trash2 className="w-2 h-2 text-red-500" />
                               </button>
                             )}

                          </div>
                        ))}
                     </div>
                  </div>
                );
              })}
           </div>
        </div>

        {/* Upcoming List */}
        <div className="space-y-6">
           <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm text-slate-900">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">Upcoming</h3>
                <Filter className="w-4 h-4 text-slate-400" />
              </div>
              <div className="space-y-6">
                 {events.sort((a,b) => a.date.getTime() - b.date.getTime()).slice(0, 5).map(event => (
                   <div key={event.id} className="group cursor-pointer" onClick={() => handleEventClick(event)}>
                      <div className="flex gap-4">
                         <div className="flex-shrink-0 w-12 h-12 bg-slate-50 rounded-2xl flex flex-col items-center justify-center border border-slate-100 group-hover:bg-primary group-hover:border-primary transition-colors text-slate-900">
                            <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-900 uppercase tracking-tighter">{format(event.date, 'MMM', { locale: enUS })}</span>
                            <span className="text-lg font-bold group-hover:text-slate-900 leading-tight">{format(event.date, 'd')}</span>
                         </div>
                         <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold group-hover:text-primary-dark transition-colors truncate">{event.title}</h4>
                            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" /> {format(event.date, 'HH:mm')}</p>
                            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" /> {event.location}</p>
                         </div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>

           <div className="bg-primary/10 border border-primary/20 p-6 rounded-3xl">
              <Users className="w-8 h-8 text-primary-dark mb-3" />
              <h4 className="font-bold text-slate-900 uppercase tracking-tight">Annual General Meeting 2024</h4>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">Don't forget to confirm your presence for the annual meeting on June 15th at Pavillon de l'Arsenal.</p>
              <button 
                onClick={handleJoinEvent}
                className="mt-4 w-full py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 shadow-sm transition-all uppercase tracking-widest"
              >
                Register (Mandatory)
              </button>
           </div>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Event">
        <form onSubmit={handleAddEvent} className="space-y-4 text-slate-900">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Event Title</label>
            <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Start Day</label>
              <input required type="number" min="1" max="31" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.day} onChange={e => setFormData({ ...formData, day: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">End Day</label>
              <input required type="number" min="1" max="31" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.endDay} onChange={e => setFormData({ ...formData, endDay: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Time</label>
              <input required type="time" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.time} onChange={e => setFormData({ ...formData, time: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type</label>
            <select className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
              <option value="general">General</option>
              <option value="commission">Commission</option>
              <option value="training">Training</option>
              <option value="board">Administrative</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location</label>
            <input required type="text" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none text-sm" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} />
          </div>
          <button type="submit" className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all mt-4 uppercase tracking-widest shadow-xl">
            Create Event
          </button>
        </form>
      </Modal>

      <ConfirmModal 
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDeleteEvent}
        title="Delete Event"
        message="Are you sure you want to delete this event? This action cannot be undone."
      />

      <Modal isOpen={Boolean(eventId && selectedEvent)} onClose={handleCloseDetails} title="Event Details">
        {selectedEvent && (
          <div className="space-y-6 text-slate-900 text-left">
            <div className="flex items-center justify-between border-b border-slate-100">
               <div className="flex gap-6">
                  <button 
                    onClick={() => setActiveTab('info')}
                    className={`pb-3 text-sm font-bold uppercase tracking-widest transition-all relative ${
                      activeTab === 'info' ? 'text-primary-dark' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    Details
                    {activeTab === 'info' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />}
                  </button>
                  <button 
                    onClick={() => setActiveTab('participants')}
                    className={`pb-3 text-sm font-bold uppercase tracking-widest transition-all relative ${
                      activeTab === 'participants' ? 'text-primary-dark' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    Participants ({selectedEvent.participants.length})
                    {activeTab === 'participants' && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full" />}
                  </button>
               </div>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'info' ? (
                <motion.div 
                  key="info"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="space-y-6"
                >
                  <div className={`w-fit px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                        selectedEvent.type === 'training' ? 'bg-blue-50 text-blue-700' :
                        selectedEvent.type === 'commission' ? 'bg-emerald-50 text-emerald-700' :
                        selectedEvent.type === 'board' ? 'bg-purple-50 text-purple-700' :
                        'bg-amber-50 text-amber-700'
                      }`}>
                    {selectedEvent.type}
                  </div>
                  
                  <h3 className="text-2xl font-bold leading-tight">{selectedEvent.title}</h3>
                  
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                     <div className="flex items-center gap-4 text-slate-600">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                           <CalendarIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Date</p>
                          <p className="font-bold">
                            {format(selectedEvent.date, 'EEEE, MMMM d, yyyy', { locale: enUS })}
                            {!isSameMonth(selectedEvent.date, selectedEvent.endDate) || format(selectedEvent.date, 'yyyy-MM-dd') !== format(selectedEvent.endDate, 'yyyy-MM-dd')
                              ? ` - ${format(selectedEvent.endDate, 'EEEE, MMMM d, yyyy', { locale: enUS })}`
                              : ''}
                          </p>
                        </div>
                     </div>

                     <div className="flex items-center gap-4 text-slate-600">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                           <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Time</p>
                          <p className="font-bold">{format(selectedEvent.date, 'HH:mm')}</p>
                        </div>
                     </div>

                     <div className="flex items-center gap-4 text-slate-600">
                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-primary-dark">
                           <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Location</p>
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
                      <p className="text-xs text-slate-500 font-medium">List of members registered for this event. You can register too using the button below.</p>
                   </div>
                   
                   <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {selectedEvent.participants.length > 0 ? (
                        selectedEvent.participants.map((p, idx) => (
                          <div key={idx} className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl hover:border-primary/30 transition-colors group">
                            <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center font-bold text-slate-600 group-hover:bg-primary group-hover:text-primary-dark transition-colors">
                              {p.initials}
                            </div>
                            <div className="flex-1 text-left">
                               <p className="text-sm font-bold text-slate-900">{p.name}</p>
                               <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Active Member</p>
                            </div>
                            <button className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-primary-dark">Profile</button>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 text-center text-slate-400">
                           <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                           <p className="font-medium">No participants yet</p>
                        </div>
                      )}
                   </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-6 border-t border-slate-100">
               <button 
                 onClick={() => { handleCloseDetails(); handleJoinEvent(); }}
                 className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-all uppercase tracking-widest shadow-xl"
               >
                 Register for this Event
               </button>
               <button 
                 onClick={handleCloseDetails}
                 className="w-full py-4 mt-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all uppercase tracking-widest"
               >
                 Close
               </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
