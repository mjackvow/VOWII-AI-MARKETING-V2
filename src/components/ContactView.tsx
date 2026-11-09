import React, { useState } from 'react';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  MessageSquare, 
  ShieldCheck, 
  HelpCircle, 
  AlertCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { ActivePage } from '@/types';
import { VowiiLogo } from '@/components/VowiiLogo';
import { api } from '@/lib/supabase';

interface ContactViewProps {
  onNavigate: (page: ActivePage) => void;
  onStartScaling: () => void;
}

interface SupportFormState {
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  category: string;
  orderNumber: string;
  priority: string;
  message: string;
}

export function ContactView({ onNavigate, onStartScaling }: ContactViewProps) {
  const [formData, setFormData] = useState<SupportFormState>({
    fullName: '',
    email: '',
    phone: '+27 ',
    companyName: '',
    category: 'Active Project Support',
    orderNumber: '',
    priority: 'Normal',
    message: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{
    ticketId: string;
    date: string;
    data: SupportFormState;
  } | null>(null);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) errs.fullName = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@')) {
      errs.email = 'Valid business email is required';
    }
    if (!formData.phone.trim() || formData.phone.trim() === '+27') {
      errs.phone = 'Phone or WhatsApp number is required';
    }
    if (!formData.companyName.trim()) errs.companyName = 'Business name is required';
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      errs.message = 'Please provide details for your support request (at least 10 characters)';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const { id: ticketId } = await api<{ id: string }>('contact', { ...formData });
      const date = new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeZone: 'Africa/Johannesburg' }).format(new Date());
      setSubmittedTicket({ ticketId, date, data: { ...formData } });
      window.scrollTo({ top: 300, behavior: 'smooth' });
    } catch (error) {
      setErrors({ submit: error instanceof Error ? error.message : 'Your request could not be sent.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getWhatsAppSupportLink = () => {
    if (!submittedTicket) {
      const text = `Hi VOWII AI Marketing Support, I need assistance regarding my marketing campaign.`;
      return `https://wa.me/27768056285?text=${encodeURIComponent(text)}`;
    }
    const text = `Hi VOWII AI Support! I have submitted Ticket ${submittedTicket.ticketId} for "${submittedTicket.data.companyName}". Category: ${submittedTicket.data.category}. Priority: ${submittedTicket.data.priority}. Message: ${submittedTicket.data.message}`;
    return `https://wa.me/27768056285?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="pt-28 pb-24 bg-[#050505] min-h-screen text-neutral-100">
      <div className="max-w-6xl mx-auto px-6">
        
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="flex justify-center mb-6">
            <VowiiLogo size="xl" />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Dedicated Customer Support &amp; Care</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            We&apos;re Here to Support Your <span className="text-blue-500">Business Growth</span>
          </h1>
          <p className="text-neutral-400 text-sm md:text-base leading-relaxed">
            Have questions about our AI marketing services, need assistance with an active deliverable, or wish to speak with our dedicated team? Contact us directly by phone, WhatsApp, or submit a support ticket below.
          </p>
        </div>

        {/* Quick Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
          {/* Card 1: Phone */}
          <div className="bg-neutral-900/60 rounded-2xl p-6 border border-white/10 flex flex-col justify-between hover:border-blue-500/40 transition-all group backdrop-blur-xs">
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Phone className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Company Direct Line</h3>
              <p className="text-xs text-neutral-400 mb-4">
                Call our agency directly for prompt customer care and project inquiries.
              </p>
            </div>
            <div>
              <a 
                href="tel:0768056285"
                className="inline-flex items-center gap-2 text-lg font-bold text-blue-400 hover:text-blue-300 transition-colors"
              >
                <span>076 805 6285</span>
              </a>
              <div className="text-[11px] text-neutral-400 mt-1 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-neutral-400" />
                <span>Mon – Fri: 08:00 – 18:00 SAST</span>
              </div>
            </div>
          </div>

          {/* Card 2: WhatsApp */}
          <div className="bg-neutral-900/60 rounded-2xl p-6 border border-white/10 flex flex-col justify-between hover:border-emerald-500/40 transition-all group backdrop-blur-xs">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">WhatsApp Live Support</h3>
              <p className="text-xs text-neutral-400 mb-4">
                Chat with our operational team for instantaneous campaign updates and file sharing.
              </p>
            </div>
            <div>
              <a 
                href="https://wa.me/27768056285?text=Hi%20VOWII%20AI%20Marketing%20Support%2C%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <span>Chat on 076 805 6285</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <div className="text-[11px] text-emerald-500/80 mt-1 font-medium">
                Average reply time: under 15 minutes
              </div>
            </div>
          </div>

          {/* Card 3: Email & Address */}
          <div className="bg-neutral-900/60 rounded-2xl p-6 border border-white/10 flex flex-col justify-between hover:border-blue-500/40 transition-all group backdrop-blur-xs">
            <div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Official Support Desk</h3>
              <p className="text-xs text-neutral-400 mb-4">
                Send us formal inquiries, billing queries, and project materials.
              </p>
            </div>
            <div className="space-y-2">
              <a 
                href="mailto:vowiiaimarketing@gmail.com"
                className="text-xs font-semibold text-neutral-200 hover:text-white transition-colors block break-all"
              >
                vowiiaimarketing@gmail.com
              </a>
              <div className="text-[11px] text-neutral-400 flex items-start gap-1.5 pt-1 border-t border-white/5">
                <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <span>Quigney, East London, Eastern Cape, 5201</span>
              </div>
            </div>
          </div>
        </div>

        {/* Form Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form / Success state */}
          <div className="lg:col-span-8">
            <div className="bg-neutral-900/80 rounded-3xl p-8 md:p-10 border border-white/10 shadow-2xl backdrop-blur-md">
              
              {!submittedTicket ? (
                <div>
                  <div className="border-b border-white/10 pb-6 mb-8">
                    <h2 className="text-xl md:text-2xl font-bold text-white">
                      Submit a Customer Support Ticket
                    </h2>
                    <p className="text-xs text-neutral-400 mt-1">
                      Fill out the form below. Our support engineers and account managers will review your request promptly.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                  {errors.submit && <p role="alert" className="text-sm text-rose-300">{errors.submit}</p>}
                    {/* Row 1: Name & Business */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Your Full Name <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Thabo Ndlovu"
                          value={formData.fullName}
                          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                          className={`w-full bg-neutral-800/80 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors ${
                            errors.fullName ? 'border-rose-500' : 'border-white/10 focus:border-blue-500'
                          }`}
                        />
                        {errors.fullName && (
                          <span className="text-[11px] text-rose-400 mt-1 block">{errors.fullName}</span>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Business / Company Name <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Apex Legal &amp; Partners"
                          value={formData.companyName}
                          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                          className={`w-full bg-neutral-800/80 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors ${
                            errors.companyName ? 'border-rose-500' : 'border-white/10 focus:border-blue-500'
                          }`}
                        />
                        {errors.companyName && (
                          <span className="text-[11px] text-rose-400 mt-1 block">{errors.companyName}</span>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Email & Phone */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Email Address <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="email"
                          placeholder="you@company.co.za"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className={`w-full bg-neutral-800/80 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors ${
                            errors.email ? 'border-rose-500' : 'border-white/10 focus:border-blue-500'
                          }`}
                        />
                        {errors.email && (
                          <span className="text-[11px] text-rose-400 mt-1 block">{errors.email}</span>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Cellphone / WhatsApp <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="+27 76 805 6285"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className={`w-full bg-neutral-800/80 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors ${
                            errors.phone ? 'border-rose-500' : 'border-white/10 focus:border-blue-500'
                          }`}
                        />
                        {errors.phone && (
                          <span className="text-[11px] text-rose-400 mt-1 block">{errors.phone}</span>
                        )}
                      </div>
                    </div>

                    {/* Row 3: Category & Order Reference */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Support Category
                        </label>
                        <select
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          className="w-full bg-neutral-800/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="Active Project Support">Active Project Support &amp; Revisions</option>
                          <option value="New Service Inquiry">New Service Inquiry / Custom Package</option>
                          <option value="Billing &amp; Invoicing">Billing, Invoicing &amp; Payment Verification</option>
                          <option value="Technical Integration">Technical / AI Agent Integration</option>
                          <option value="General Customer Care">General Customer Support</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                          Order / Invoice Ref <span className="text-neutral-500 text-[10px] lowercase">(optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. VOW-8492"
                          value={formData.orderNumber}
                          onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                          className="w-full bg-neutral-800/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Priority Selector */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                        Urgency Level
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {['Standard (24h)', 'Priority (4h)', 'Urgent Live Campaign'].map((p) => (
                          <button
                            type="button"
                            key={p}
                            onClick={() => setFormData({ ...formData, priority: p })}
                            className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center ${
                              formData.priority === p
                                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                                : 'bg-neutral-800/60 border-white/5 text-neutral-400 hover:text-neutral-200'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Message Area */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-2">
                        How can we help your business? <span className="text-rose-400">*</span>
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Please describe your support request, campaign details, or questions..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        className={`w-full bg-neutral-800/80 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors ${
                          errors.message ? 'border-rose-500' : 'border-white/10 focus:border-blue-500'
                        }`}
                      />
                      {errors.message && (
                        <span className="text-[11px] text-rose-400 mt-1 block">{errors.message}</span>
                      )}
                    </div>

                    {/* Privacy Note */}
                    <div className="p-3.5 rounded-xl bg-neutral-800/40 border border-white/5 flex items-start gap-2.5 text-xs text-neutral-400">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>
                        Protected by POPIA. We strictly protect your contact and business records. Your information is only used to fulfill your support request.
                      </span>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-4 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(37,99,235,0.4)] cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <span>Submitting Ticket...</span>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Submit Support Request</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              ) : (
                /* Ticket Confirmation Receipt */
                <div className="text-center py-6 space-y-6">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                      Support Ticket Logged
                    </span>
                    <h2 className="text-2xl font-bold text-white">
                      Thank You, {submittedTicket.data.fullName.split(' ')[0]}!
                    </h2>
                    <p className="text-xs text-neutral-400 mt-2 max-w-md mx-auto">
                      Your customer support ticket has been received and assigned to our operational help desk.
                    </p>
                  </div>

                  {/* Ticket Card Details */}
                  <div className="bg-neutral-800/80 rounded-2xl p-6 border border-white/10 text-left text-xs space-y-3 max-w-lg mx-auto">
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <span className="text-neutral-400">Ticket Reference:</span>
                      <span className="font-mono font-bold text-blue-400 text-sm">
                        {submittedTicket.ticketId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Company:</span>
                      <span className="font-semibold text-white">{submittedTicket.data.companyName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Category:</span>
                      <span className="text-white">{submittedTicket.data.category}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Urgency:</span>
                      <span className="text-emerald-400 font-medium">{submittedTicket.data.priority}</span>
                    </div>
                    <div className="pt-2 border-t border-white/5">
                      <span className="text-neutral-400 block mb-1">Summary:</span>
                      <p className="text-neutral-300 italic bg-neutral-900/60 p-3 rounded-xl border border-white/5">
                        &ldquo;{submittedTicket.data.message}&rdquo;
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
                    <a
                      href={getWhatsAppSupportLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-500 transition-all shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Forward to WhatsApp (076 805 6285)</span>
                    </a>
                    <button
                      onClick={() => setSubmittedTicket(null)}
                      className="py-3 px-6 rounded-xl font-bold text-xs text-neutral-300 bg-neutral-800 hover:bg-neutral-700 transition-colors border border-white/10 cursor-pointer"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Right Column: Support SLA & Info */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Service SLA box */}
            <div className="bg-neutral-900/60 rounded-3xl p-6 border border-white/10 backdrop-blur-xs space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <span>Support Response Times</span>
              </h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                We believe in zero-fluff, agile customer service. Our engineering and marketing teams actively monitor tickets during working hours.
              </p>
              <ul className="text-xs text-neutral-300 space-y-3 pt-2">
                <li className="flex items-center justify-between pb-2 border-b border-white/5">
                  <span className="text-neutral-400">WhatsApp Queries:</span>
                  <span className="font-semibold text-emerald-400">&lt; 15 mins</span>
                </li>
                <li className="flex items-center justify-between pb-2 border-b border-white/5">
                  <span className="text-neutral-400">Phone Calls:</span>
                  <span className="font-semibold text-blue-400">Direct pickup</span>
                </li>
                <li className="flex items-center justify-between pb-2 border-b border-white/5">
                  <span className="text-neutral-400">Support Tickets:</span>
                  <span className="font-semibold text-white">Under 2 hours</span>
                </li>
                <li className="flex items-center justify-between">
                  <span className="text-neutral-400">Deliverable Turnaround:</span>
                  <span className="font-semibold text-blue-400">24 – 48 hours</span>
                </li>
              </ul>
            </div>

            {/* Need instant help banner */}
            <div className="bg-gradient-to-br from-blue-900/40 via-neutral-900 to-neutral-900 rounded-3xl p-6 border border-blue-500/30 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Urgent Campaign Assistance
                </span>
              </div>
              <h4 className="text-base font-bold text-white">
                Have a live ad or active launch?
              </h4>
              <p className="text-xs text-neutral-300 leading-relaxed">
                If your website or ad campaign is currently running and you need immediate adjustments, call our direct line:
              </p>
              <a
                href="tel:0768056285"
                className="w-full py-3 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors mt-2"
              >
                <Phone className="w-4 h-4 text-blue-600" />
                <span>Call 076 805 6285 Now</span>
              </a>
            </div>

            {/* Registered Entity Info */}
            <div className="bg-neutral-900/60 rounded-3xl p-6 border border-white/10 text-xs text-neutral-400 space-y-2">
              <div className="font-semibold text-white">
                VOWII AI MARKETING (PTY) LTD
              </div>
              <div>
                Registration Number: 2026 / 135559 / 07
              </div>
              <div>
                Operating Address: Quigney, East London, Eastern Cape, 5201
              </div>
              <div className="pt-2 text-blue-400 font-mono text-[11px]">
                Official Website: vowiiaimarketing.co.za
              </div>
            </div>

          </div>

        </div>

        {/* Section Copyright Footer */}
        <div className="mt-20 pt-8 border-t border-white/10 text-center text-xs text-neutral-400">
          Privacy Policy &middot; Legal &middot; &copy; 2026 VOWII AI MARKETING. All rights reserved.
        </div>

      </div>
    </div>
  );
}
