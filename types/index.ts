export type Category = {
  id: number;
  name: string;
  slug: string;
  image_url: string | null;
};

export type Product = {
  id: number;
  category_id: number | null;
  name: string;
  slug: string;
  sku: string | null;
  barcode: string | null;
  description: string | null;
  price: number;
  cost_price: number | null;
  stock: number;
  min_stock: number;
  unit: string;
  volume_ml: number | null;
  brand: string | null;
  image_url: string | null;
  is_active: boolean;
  is_featured: boolean;
};

export type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
  email_verified: boolean;
  has_password: boolean;
  account_complete: boolean;
};

export type DeliveryDriver = {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  has_password: boolean;
  active_deliveries_count?: number;
};

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "out_for_delivery"
  | "ready_for_pickup"
  | "delivered"
  | "completed"
  | "cancelled";

export type DeliveryType = "delivery" | "pickup" | "counter";

export type PaymentMethod = "cash" | "pix" | "debit" | "credit";

export type OrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  barcode: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

export type StatusTransition = {
  value: OrderStatus;
  label: string;
};

export type CustomerAddress = {
  id: number;
  label: string | null;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
  is_default: boolean;
  full_address: string;
};

export type PickupAddress = {
  name: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  full_address: string;
  is_configured: boolean;
};

export type StoreStatus = {
  is_online: boolean;
};

export type OrdersListMeta = {
  hidden_finished_count: number;
  finished_shown: number;
};

export type Order = {
  id: number;
  order_number: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  address_id: number | null;
  address_full: string | null;
  status: OrderStatus;
  status_label: string;
  delivery_type: DeliveryType;
  delivery_type_label: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  notes: string | null;
  confirmed_at: string | null;
  completed_at: string | null;
  created_at: string;
  items: OrderItem[];
  allowed_transitions: StatusTransition[];
  driver_id?: number | null;
  driver_name?: string | null;
  payment_method?: PaymentMethod | null;
  payment_method_label?: string | null;
  amount_paid?: number | null;
  change_amount?: number | null;
};

export type DriverEarnings = {
  today: number;
  week: number;
  month: number;
  total: number;
};

export type DriverDashboard = {
  earnings: DriverEarnings;
  counts: {
    today_deliveries: number;
    active: number;
  };
  active: Order[];
  recent: Order[];
};

export type CartItem = {
  product: Product;
  quantity: number;
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type SalesTypeSummary = {
  order_count: number;
  revenue: number;
};

export type SalesSummary = {
  order_count: number;
  total_revenue: number;
  subtotal_revenue: number;
  delivery_fees: number;
  counter: SalesTypeSummary;
  delivery: SalesTypeSummary;
  pickup: SalesTypeSummary;
  payment_methods: Array<{
    payment_method: string;
    order_count: number;
    revenue: number;
  }>;
  pending_orders: number;
};

export type TopSellingProduct = {
  product_id: number | null;
  product_name: string;
  quantity: number;
  revenue: number;
};

export type BusinessDashboard = {
  period: { from: string | null; to: string | null };
  summary: SalesSummary;
  top_products: TopSellingProduct[];
  low_stock: Product[];
};

export type SalesReport = {
  summary: SalesSummary;
  items: Order[];
  pagination: {
    total: number;
    page: number;
    per_page: number;
    last_page: number;
  };
};
