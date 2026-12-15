export type EducationLevel = "Ibtida'" | 'Diniyah' | 'Tsanawiyah' | 'Aliyah';

export type CurriculumType = 'Kurikulum Merdeka (K-21)' | 'Kurikulum Diniyah';

export type DeliveryMethod = 'pickup' | 'courier';

export type PaymentMethod = 'tunai_koperasi' | 'cod' | 'transfer_bsi';

export interface Book {
  id: string;
  isbn?: string;
  catalogCode?: string;
  title: string;
  subject: string;
  level: EducationLevel;
  grade: string;
  targetGroup?: string;
  curriculum: CurriculumType;
  author: string;
  publisher: string;
  editionYear?: number;
  catalogYear?: string;
  pages?: number;
  price: number | null;
  stock: number;
  coverImage?: string;
  coverPalette: {
    bg: string;
    accent: string;
    ink: string;
    motif: 'geometry' | 'science' | 'literature' | 'religion' | 'civics' | 'tech' | 'history';
  };
  summary: string;
  tableOfContents: string[];
  featured?: boolean;
}

export interface CartItem {
  bookId: string;
  quantity: number;
}

export interface CustomerOrderInfo {
  customerName: string;
  studentName: string;
  studentClass: string;
  phone: string;
  deliveryMethod: DeliveryMethod;
  address: string;
  postalCode: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  items: Array<{
    bookId: string;
    title: string;
    level: EducationLevel;
    grade: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  discountAmount: number;
  discountLabel?: string | null;
  shippingCost: number;
  totalAmount: number;
  promoCode: string | null;
  customer: CustomerOrderInfo;
  status: 'Dikonfirmasi — Sedang Disiapkan';
}
