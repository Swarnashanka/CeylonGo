/** Shared API types mirroring the Spring Boot DTOs. */

export type Role = 'TOURIST' | 'ADMIN';
export type TourCategory =
  | 'BEACH'
  | 'CULTURE'
  | 'WILDLIFE'
  | 'ADVENTURE'
  | 'HILL_COUNTRY'
  | 'MIXED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED';
export type PaymentPlan = 'DEPOSIT' | 'FULL';
export type PaymentType = 'DEPOSIT' | 'BALANCE' | 'FULL';

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  role: Role;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: User;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface TourSummary {
  id: number;
  slug: string;
  title: string;
  summary: string;
  destination: string;
  category: TourCategory;
  durationDays: number;
  durationNights: number;
  maxGuests: number;
  priceLkr: number;
  discountPercent: number;
  discountedPriceLkr: number;
  rating: number;
  reviewCount: number;
  imageUrl?: string;
  featured: boolean;
  active: boolean;
}

export interface TourDetail extends TourSummary {
  description: string;
  depositPercent: number;
  depositAmountLkr: number;
  highlights: string[];
  itinerary: string[];
  includes: string[];
  excludes: string[];
  active: boolean;
}

export interface Payment {
  id: number;
  reference: string;
  type: PaymentType;
  status: PaymentStatus;
  method?: string;
  amount: number;
  currency: string;
  bookingReference?: string;
  tourTitle?: string;
  paymentLink?: string;
  failureReason?: string;
  createdAt?: string;
  processedAt?: string;
  expiresAt?: string;
}

export interface Booking {
  id: number;
  reference: string;
  status: BookingStatus;
  paymentPlan: PaymentPlan;
  tourSlug?: string;
  tourTitle?: string;
  tourImageUrl?: string;
  destination?: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  guests: number;
  contactPhone?: string;
  specialRequests?: string;
  currency: string;
  totalAmount: number;
  depositAmount: number;
  amountPaid: number;
  balanceDue: number;
  confirmedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt?: string;
  payments: Payment[];
}

export interface PaymentIntent {
  paymentReference: string;
  type: PaymentType;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentLink: string;
  expiresAt: string;
  simulated: boolean;
}

export interface PaymentStatusResponse {
  reference: string;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  message: string;
  bookingReference: string;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  /** LKR value of 1 unit of this currency. */
  rate: number;
  /** Whether tourists can pick this currency for display. */
  enabled?: boolean;
}

export interface SiteConfig {
  whatsappNumber: string;
  whatsappLink: string;
  payhereMode: 'SIMULATED' | 'SANDBOX' | 'LIVE';
  baseCurrency: string;
  defaultDepositPercent: number;
  supportEmail: string;
}

export interface AdminStats {
  totalTours: number;
  activeTours: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  totalTourists: number;
  totalRevenueLkr: number;
  pendingRevenueLkr: number;
  successfulPayments: number;
  pendingPayments: number;
  recentBookings: {
    reference: string;
    touristName: string;
    tourTitle: string;
    startDate: string;
    guests: number;
    status: BookingStatus;
    totalAmount: number;
    createdAt: string;
  }[];
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  role: Role;
  enabled: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface ApiErrorBody {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}
