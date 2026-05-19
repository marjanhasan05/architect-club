
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mail, ArrowLeft, Send, CheckCircle2 } from 'lucide-react';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useI18n } from '../i18n';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { translate } = useI18n();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 relative">
      <div className="fixed top-4 right-4 z-10">
        <LanguageSwitcher />
      </div>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden"
      >
        <div className="p-8 bg-slate-900 flex flex-col items-center text-white">
          <div className="w-16 h-16 bg-white flex items-center justify-center rounded-2xl shadow-xl border-4 border-slate-900 mb-4 overflow-hidden">
             <img src="/logo.png" alt="ARCHICOPRO" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-2xl font-black tracking-tighter uppercase leading-none">
            {translate("forgotPassword.title")}
          </h2>
          <p className="opacity-60 text-center mt-2 px-6 text-[10px] font-bold leading-tight uppercase tracking-[0.2em] text-primary">
            {translate("forgotPassword.subtitle")}
          </p>
        </div>

        <div className="p-8">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <p className="text-slate-500 text-sm leading-relaxed text-center">
                {translate("forgotPassword.description")}
              </p>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                  {translate("forgotPassword.emailAddress")}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="email" 
                    required
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all text-sm"
                    placeholder={translate("forgotPassword.emailPlaceholder")}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-dark text-black font-bold py-4 px-6 rounded-xl shadow-lg transform active:scale-95 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 uppercase tracking-widest text-[11px]"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{translate("forgotPassword.sendInstructions")}</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600 mb-4">
                 <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {translate("forgotPassword.emailSent")}
              </h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                {translate("forgotPassword.accountExistsPrefix")}{" "}
                <b>{email}</b>,{" "}
                {translate("forgotPassword.accountExistsSuffix")}
              </p>
              <div className="pt-4 flex flex-col gap-3">
                <button 
                  onClick={() => setSubmitted(false)}
                  className="text-sm text-slate-400 hover:text-slate-600 font-bold uppercase tracking-widest"
                >
                  {translate("forgotPassword.resendEmail")}
                </button>
                <Link to="/verify-otp" state={{ email }} className="text-primary-dark font-bold text-xs uppercase tracking-widest underline underline-offset-4">
                  {translate("forgotPassword.enterOtpInstead")}
                </Link>
              </div>
            </motion.div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
            <Link to="/login" className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-900 uppercase tracking-widest transition-colors">
              <ArrowLeft className="w-4 h-4" />
              {translate("forgotPassword.backToLogin")}
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
