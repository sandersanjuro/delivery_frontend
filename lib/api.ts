import axios from "axios";
import type {
  Category,
  Customer,
  CustomerAddress,
  DeliveryDriver,
  PickupAddress,
  Order,
  OrdersListMeta,
  Product,
  AdminUser,
  DriverDashboard,
  PaymentMethod,
  BusinessDashboard,
  SalesReport,
  StoreStatus,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("driver_token") || localStorage.getItem("admin_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const productApi = {
  list: (params?: { category_id?: number; search?: string }) =>
    api.get<{ data: Product[] }>("/products", { params }).then((r) => r.data.data),
  get: (id: number) =>
    api.get<{ data: Product }>(`/products/${id}`).then((r) => r.data.data),
  create: (data: Partial<Product>) =>
    api.post<{ data: Product }>("/products", data).then((r) => r.data.data),
  findByBarcode: (barcode: string) =>
    api.get<{ data: Product }>(`/products/barcode/${barcode}`).then((r) => r.data.data),
  addStockEntry: (data: { product_id?: number; barcode?: string; quantity: number }) =>
    api
      .post<{ data: Product; message: string }>("/products/stock-entry", data)
      .then((r) => r.data),
};

export const categoryApi = {
  list: () =>
    api.get<{ data: Category[] }>("/categories").then((r) => r.data.data),
};

export const customerApi = {
  login: (data: { email: string; password: string }) =>
    api.post<{ data: Customer }>("/customers/login", data).then((r) => r.data.data),
  register: (data: {
    name: string;
    phone: string;
    email: string;
    email_confirmation: string;
    password: string;
    password_confirmation: string;
  }) =>
    api
      .post<{ data: Customer; message: string }>("/customers/register", data)
      .then((r) => r.data),
  verifyEmail: (token: string) =>
    api
      .get<{
        data: Customer;
        message: string;
        password_setup_token: string | null;
        needs_password_setup: boolean;
      }>(`/customers/verify-email/${token}`)
      .then((r) => r.data),
  setPassword: (data: { token: string; password: string; password_confirmation: string }) =>
    api
      .post<{ data: Customer; message: string }>("/customers/set-password", data)
      .then((r) => r.data),
  continueRegistration: (email: string) =>
    api
      .post<{ message: string }>("/customers/continue-registration", { email })
      .then((r) => r.data),
  requestPasswordSetup: (id: number) =>
    api
      .post<{ data: { password_setup_token: string } }>(`/customers/${id}/password-setup`)
      .then((r) => r.data.data.password_setup_token),
  resendVerification: (id: number) =>
    api
      .post<{ message: string }>(`/customers/${id}/resend-verification`)
      .then((r) => r.data),
  get: (id: number) =>
    api.get<{ data: Customer }>(`/customers/${id}`).then((r) => r.data.data),
  listOrders: (customerId: number) =>
    api
      .get<{ data: Order[] }>(`/customers/${customerId}/orders`)
      .then((r) => r.data.data),
  listAddresses: (customerId: number) =>
    api
      .get<{ data: CustomerAddress[] }>(`/customers/${customerId}/addresses`)
      .then((r) => r.data.data),
  createAddress: (customerId: number, data: Record<string, unknown>) =>
    api
      .post<{ data: CustomerAddress; message: string }>(
        `/customers/${customerId}/addresses`,
        data
      )
      .then((r) => r.data),
  deleteAddress: (customerId: number, addressId: number) =>
    api
      .delete<{ message: string }>(`/customers/${customerId}/addresses/${addressId}`)
      .then((r) => r.data),
};

export const deliveryDriverApi = {
  list: () =>
    api.get<{ data: DeliveryDriver[] }>("/delivery-drivers").then((r) => r.data.data),
  create: (data: { name: string; email: string }) =>
    api
      .post<{ data: DeliveryDriver; message: string }>("/delivery-drivers", data)
      .then((r) => r.data),
  getByToken: (token: string) =>
    api
      .get<{ data: DeliveryDriver }>(`/delivery-drivers/invite/${token}`)
      .then((r) => r.data.data),
  setPassword: (data: { token: string; password: string; password_confirmation: string }) =>
    api
      .post<{ data: DeliveryDriver; message: string }>("/delivery-drivers/set-password", data)
      .then((r) => r.data),
  getDashboard: () =>
    api
      .get<{ data: DriverDashboard }>("/delivery-drivers/me/dashboard")
      .then((r) => r.data.data),
  startDelivery: (orderId: number) =>
    api
      .post<{ data: Order; message: string }>(
        `/delivery-drivers/me/deliveries/${orderId}/start`
      )
      .then((r) => r.data),
  completeDelivery: (orderId: number) =>
    api
      .post<{ data: Order; message: string }>(
        `/delivery-drivers/me/deliveries/${orderId}/complete`
      )
      .then((r) => r.data),
};

export const storeApi = {
  getStatus: () =>
    api.get<{ data: StoreStatus }>("/store/status").then((r) => r.data.data),
  updateStatus: (is_online: boolean) =>
    api
      .put<{ data: StoreStatus; message: string }>("/store/status", { is_online })
      .then((r) => r.data),
  getPickupAddress: () =>
    api
      .get<{ data: PickupAddress }>("/store/pickup-address")
      .then((r) => r.data.data),
  updatePickupAddress: (data: {
    name?: string | null;
    street: string;
    number: string;
    complement?: string | null;
    neighborhood: string;
    city: string;
    state: string;
    zip_code: string;
  }) =>
    api
      .put<{ data: PickupAddress; message: string }>("/store/pickup-address", data)
      .then((r) => r.data),
};

export const orderApi = {
  create: (data: Record<string, unknown>) =>
    api.post<{ data: Order }>("/orders", data).then((r) => r.data.data),
  get: (id: number) =>
    api.get<{ data: Order }>(`/orders/${id}`).then((r) => r.data.data),
  list: (params?: {
    status?: string;
    include_finished?: boolean;
    finished_days?: number;
  }) => {
    const query = params
      ? {
          ...params,
          ...(params.include_finished !== undefined
            ? { include_finished: params.include_finished ? 1 : 0 }
            : {}),
        }
      : undefined;

    return api
      .get<{ data: Order[]; meta?: OrdersListMeta }>("/orders", { params: query })
      .then((r) => ({ orders: r.data.data, meta: r.data.meta }));
  },
  updateStatus: (id: number, status: string, driverId?: number) =>
    api
      .patch<{ data: Order }>(`/orders/${id}/status`, {
        status,
        ...(driverId ? { driver_id: driverId } : {}),
      })
      .then((r) => r.data.data),
};

export const posApi = {
  createSale: (data: {
    items: Array<{
      product_id?: number;
      product_name?: string;
      unit_price?: number;
      quantity: number;
    }>;
    payment_method: PaymentMethod;
    amount_paid?: number;
    notes?: string | null;
  }) =>
    api
      .post<{ data: Order; message: string }>("/pos/sales", data)
      .then((r) => r.data),
};

export const authApi = {
  login: (email: string, password: string) =>
    api
      .post<{ data: { token: string; user: AdminUser } }>("/auth/login", {
        email,
        password,
      })
      .then((r) => r.data.data),
  logout: () => api.post("/auth/logout"),
  me: () => api.get<{ data: AdminUser }>("/auth/me").then((r) => r.data.data),
};

export const reportApi = {
  getDashboard: (params?: { from?: string; to?: string }) =>
    api
      .get<{ data: BusinessDashboard }>("/admin/dashboard", { params })
      .then((r) => r.data.data),
  listSales: (params?: {
    from?: string;
    to?: string;
    delivery_type?: string;
    payment_method?: string;
    page?: number;
    per_page?: number;
  }) =>
    api.get<{ data: SalesReport }>("/admin/sales", { params }).then((r) => r.data.data),
};

export default api;
