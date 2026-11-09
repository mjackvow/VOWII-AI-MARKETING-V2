export type ServiceCategory = 'all' | 'web' | 'ads' | 'local' | 'content' | 'agent' | 'strategy' | 'offline';

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  priceZAR: number;
  priceLabel: string;
  shortDesc: string;
  fullDesc: string;
  turnaround: string;
  category: ServiceCategory;
  badge?: string;
  icon: string;
  included: string[];
  popular?: boolean;
}

export interface OnboardingFormState {
  fullName: string;
  whatsappNumber: string;
  email: string;
  businessName: string;
  description: string;
}

export interface OrderConfirmation {
  orderId: string;
  service: ServiceItem;
  formData: OnboardingFormState;
  date: string;
  status: string;
}

export type ActivePage = 'home' | 'services' | 'service-detail' | 'checkout' | 'about' | 'contact' | 'privacy' | 'terms' | 'admin' | 'dashboard' | 'blog' | 'auth';

export type OrderStatus = 
  | 'Pending PayFast' 
  | 'Payment Confirmed' 
  | 'In Discovery' 
  | 'In AI Production' 
  | 'Client Review' 
  | 'Completed' 
  | 'Cancelled';

export interface AdminNote {
  id: string;
  date: string;
  author: string;
  text: string;
}

export interface OrderRecord {
  orderId: string;
  serviceId: string;
  serviceTitle: string;
  serviceCategory: ServiceCategory;
  priceZAR: number;
  turnaround: string;
  clientName: string;
  whatsappNumber: string;
  email: string;
  businessName: string;
  description: string;
  date: string;
  timestamp: number;
  status: OrderStatus;
  stageStep: number; // 1 to 5: 1: Onboarding, 2: Strategy, 3: AI Production, 4: Review, 5: Live / Complete
  notes: AdminNote[];
  paymentMethod?: 'PayFast' | 'EFT' | 'Direct';
}

export type TicketStatus = 'New' | 'In Review' | 'Contacted' | 'Resolved';
export type TicketPriority = 'Normal' | 'Urgent' | 'High';

export interface ContactSubmission {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  category: string;
  orderNumber?: string;
  priority: TicketPriority;
  message: string;
  date: string;
  timestamp: number;
  status: TicketStatus;
  adminNotes: AdminNote[];
}

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  whatsappNumber?: string;
  businessName?: string;
  role: 'client' | 'admin';
  totalOrders: number;
  totalSpendZAR: number;
  createdAt: string;
  updatedAt?: string;
}
