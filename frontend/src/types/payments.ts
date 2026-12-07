export type PaymentCurrency = "KES";
export type PaymentLinkStatus = "Active" | "Paid" | "Expired";
export type TransactionStatus =
  | "Pending"
  | "Successful"
  | "Failed"
  | "Review"
  | "Refunded";

export interface PaymentLink {
  id: string;
  code: string;
  title: string;
  expectedAmount: number;
  currency: PaymentCurrency;
  status: PaymentLinkStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  paymentLinkId: string;
  description: string;
  reference: string;
  expectedAmount: number;
  actualAmount: number | null;
  currency: PaymentCurrency;
  actualCurrency: string | null;
  status: TransactionStatus;
  paymentMethod: string | null;
  fee: number | null;
  receiptNumber: string | null;
  dateOfPayment: string | null;
  createdAt: string;
}

export interface CheckoutDetails {
  code: string;
  title: string;
  expectedAmount: number;
  currency: PaymentCurrency;
  status: PaymentLinkStatus;
  merchantName: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
