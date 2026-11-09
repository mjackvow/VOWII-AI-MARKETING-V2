import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

interface LegalModalsProps {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export function LegalModals({ type, onClose }: LegalModalsProps) {
  if (!type) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-neutral-900 rounded-3xl max-w-2xl w-full p-6 md:p-8 max-h-[85vh] overflow-y-auto shadow-2xl border border-white/10 relative text-neutral-100">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {type === 'privacy' ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  Privacy Policy &amp; POPIA Compliance
                </h2>
                <p className="text-xs text-neutral-400">
                  Protection of Personal Information Act (Act 4 of 2013) &bull; ECT Act
                </p>
              </div>
            </div>

            {/* Official Company Identifier */}
            <div className="p-3.5 rounded-2xl bg-neutral-800/80 border border-white/5 text-[11px] text-neutral-300 space-y-1 my-4">
              <div className="font-semibold text-white">
                VOWII AI MARKETING (PTY) LTD &bull; Reg: 2026 / 135559 / 07
              </div>
              <div>
                Quigney, East London, Eastern Cape, 5201 &bull; Directed by Mr. Jekie Mokwala &bull; Cell: 076 805 6285
              </div>
              <div className="text-blue-400 font-mono text-[10px]">
                https://www.vowiiaimarketing.co.za
              </div>
            </div>

            <div className="text-xs text-neutral-300 space-y-4 leading-relaxed mt-4">
              <p>
                <strong>1. Commitment to Privacy:</strong> VOWII AI MARKETING (PTY) LTD (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) is committed to protecting and respecting your privacy. We will only use your personal information to administer your account and to provide the products and services you requested from us in full compliance with the South African Protection of Personal Information Act (POPIA Act 4 of 2013) and the Electronic Communications and Transactions (ECT) Act.
              </p>
              <p>
                <strong>2. Information Collection &amp; Purpose:</strong> When requesting project onboarding, custom AI deployment, or invoices, we collect required business and contact details (including full names, email addresses, phone/WhatsApp numbers, company name, and physical address). This personal information is stored and processed exclusively to execute your marketing campaigns, generate custom landing pages, and communicate essential operational milestones.
              </p>
              <p>
                <strong>3. Client Consent &amp; Communications:</strong> By submitting onboarding or contact forms on our platform, you consent to allow VOWII AI MARKETING to store and process the submitted information to provide the requested services. From time to time, we may contact you regarding operational progress or relevant service updates. You may unsubscribe or withdraw consent at any time.
              </p>
              <p>
                <strong>4. AI Data Isolation &amp; Model Privacy:</strong> We strictly do not use your private customer database, proprietary business records, or internal communication logs to train publicly accessible artificial intelligence models. All custom AI logic flows, trained WhatsApp sales agents, and automated workflows remain dedicated and isolated to your specific business instance.
              </p>
              <p>
                <strong>5. Third-Party Sharing:</strong> We do not sell, rent, or trade your personal or corporate data to external data brokers or advertisers. Data is solely processed through accredited infrastructure partners (such as payment gateways PayFast/Yoco and direct API service providers) necessary for project fulfillment.
              </p>
              <p>
                <strong>6. Information Officer Contact:</strong> To inspect, update, or request the deletion of your personal records under POPIA guidelines, please contact our Information Officer at <span className="font-semibold text-blue-400">vowiiaimarketing@gmail.com</span>.
              </p>
            </div>

            <div className="mt-6 pt-3 border-t border-white/5 text-[11px] text-neutral-400 flex items-center justify-between">
              <span>Privacy Policy &bull; Legal</span>
              <span>&copy; 2026 VOWII AI MARKETING. All rights reserved.</span>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  Terms and Conditions
                </h2>
                <p className="text-xs text-neutral-400">
                  Master Services Agreement &bull; VOWII AI MARKETING (PTY) LTD
                </p>
              </div>
            </div>

            {/* Official Company Identifier */}
            <div className="p-3.5 rounded-2xl bg-neutral-800/80 border border-white/5 text-[11px] text-neutral-300 space-y-1 my-4">
              <div className="font-semibold text-white">
                VOWII AI MARKETING (PTY) LTD &bull; Reg: 2026 / 135559 / 07
              </div>
              <div>
                Quigney, East London, Eastern Cape, 5201 &bull; Founded &amp; Directed by Mr. Jekie Mokwala &bull; Cell: 076 805 6285
              </div>
              <div className="text-blue-400 font-mono text-[10px]">
                Official Website: vowiiaimarketing.co.za
              </div>
            </div>

            <div className="text-xs text-neutral-300 space-y-4 leading-relaxed mt-4">
              <p>
                <strong>1. Company Information:</strong> Welcome to VOWII AI MARKETING (PTY) LTD, a registered proprietary limited company in South Africa (Registration Number: 2026 / 135559 / 07). These terms and conditions govern your use of our website, vowiiaimarketing.co.za, and the purchase of our digital marketing services. Our registered operating address is Quigney, East London, Eastern Cape, 5201, and our direct agency telephone contact is 076 805 6285. The company is founded and directed by Mr. Jekie Mokwala.
              </p>
              <p>
                <strong>2. Services and Pricing:</strong> We provide AI-driven marketing solutions categorized into once-off Core Products (e.g., Instant AI Web, 3D Business Web, AI Ad Spark, VOW Agent) and monthly Subscription Growth Engines (e.g., AI Content Engine, Outdoor Marketing). All prices are listed in South African Rands (ZAR). We reserve the right to modify our pricing structure; however, active monthly subscriptions will be notified of any changes prior to their next billing cycle.
              </p>
              <p>
                <strong>3. Onboarding and Service Delivery:</strong> Service delivery workflows commence immediately upon successful payment through our PayFast or Yoco payment links, or direct EFT. Upon payment, clients complete necessary business details, logos, and raw images via our automated intake workflows. It is the client&apos;s responsibility to provide accurate and timely information. Delays in submitting this intake data will result in corresponding delays in your project&apos;s production schedule.
              </p>
              <p>
                <strong>4. Intellectual Property:</strong> All digital assets created—including AI-generated website structures (via 10Web or Durable.co), ad creatives (via AdCreative.ai), and custom AI logic flows (via Voiceflow or Botpress)—remain the intellectual property of VOWII AI MARKETING until the final handover guide or digital Google Drive folder is transferred to the client. Upon final handover, full commercial ownership rights are assigned to the client.
              </p>
              <p>
                <strong>5. Refund Policy (Digital Services Exemption):</strong> Due to the immediate and proprietary nature of our AI-generated workflows—such as our rapid website generation and automated AI content creation—our services are classified as customized digital goods. Under the South African Consumer Protection Act (CPA) and Electronic Communications and Transactions (ECT) Act, customized digital assets are generally exempt from standard cooling-off periods once performance has begun. Therefore, once your intake data is processed and our internal automation triggers the project workflow, payments become non-refundable. Pre-onboarding payments reversed prior to submitting intake data are eligible for a full refund (less gateway processing fees).
              </p>
              <p>
                <strong>6. Cancellation Policy:</strong> For our monthly recurring services (Growth Engines), clients are billed on a recurring basis. To cancel a monthly subscription, we require a standard 20 business days&apos; written notice in accordance with South African consumer guidelines. Cancellation of one-off services must be requested prior to the submission of your business details into our intake system.
              </p>
              <p>
                <strong>7. Governing Law:</strong> These terms and conditions are governed by and construed in accordance with the laws of the Republic of South Africa.
              </p>
            </div>

            <div className="mt-6 pt-3 border-t border-white/5 text-[11px] text-neutral-400 flex items-center justify-between">
              <span>Privacy Policy &bull; Legal</span>
              <span>&copy; 2026 VOWII AI MARKETING. All rights reserved.</span>
            </div>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold transition-colors cursor-pointer border border-white/10"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
