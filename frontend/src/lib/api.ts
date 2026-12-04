import { tNow } from "./translate";
import axios, { AxiosError } from "axios";
import type * as T from "./types";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5192";

export const http = axios.create({ baseURL: `${API_BASE}/api/v1` });

const TOKEN_KEY = "joryta_token";
export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

http.interceptors.request.use((cfg) => {
  const t = tokenStore.get();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Backend errors are shaped { message } — surface that as an Error message.
export function errorMessage(e: unknown): string {
  const err = e as AxiosError<T.ApiError>;
  if (!err.response) return tNow("تعذر الاتصال بالخادم. تأكد من تشغيل الـ API.");
  const m = err.response.data?.message;
  return m ? tNow(m) : tNow("خطأ من الخادم ({0})", [err.response.status]);
}

// Uploaded images/files may be relative paths; make them absolute.
export const assetUrl = (u?: string | null) =>
  !u ? "" : /^https?:\/\//.test(u) ? u : `${API_BASE}${u.startsWith("/") ? "" : "/"}${u}`;

export const api = {
  // Catalog
  categories: () => http.get<T.Category[]>("/products/categories").then((r) => r.data),
  products: (p?: { categoryId?: number; featuredOnly?: boolean }) =>
    http.get<T.ProductListItem[]>("/products", { params: p }).then((r) => r.data),
  product: (id: string) => http.get<T.ProductDetail>(`/products/${id}`).then((r) => r.data),

  // Custom print services
  services: () => http.get<T.CustomService[]>("/services").then((r) => r.data),
  service: (slug: string) => http.get<T.CustomService>(`/services/${slug}`).then((r) => r.data),
  calculatePrice: (b: T.CalculatePriceRequest) =>
    http.post<T.PriceResult>("/catalog/calculate-custom-price", b).then((r) => r.data),

  // Auth
  register: (b: T.RegisterRequest) => http.post<T.AuthResponse>("/auth/register", b).then((r) => r.data),
  reviews: (pid: string) => http.get<T.ReviewSummary>(`/products/${pid}/reviews`).then((r) => r.data),
  createReview: (pid: string, b: { rating: number; comment: string }) => http.post<{ message: string }>(`/products/${pid}/reviews`, b).then((r) => r.data),
  adminReviews: (pendingOnly: boolean) => http.get<T.AdminReview[]>("/admin/reviews", { params: { pendingOnly } }).then((r) => r.data),
  approveReview: (id: string, approved: boolean) => http.put(`/admin/reviews/${id}/approve`, null, { params: { approved } }).then((r) => r.data),
  deleteReview: (id: string) => http.delete(`/admin/reviews/${id}`).then((r) => r.data),
  forgotPassword: (email: string) => http.post<{ message: string }>("/auth/forgot", { email }).then((r) => r.data),
  resetPassword: (token: string, password: string) => http.post<{ message: string }>("/auth/reset", { token, password }).then((r) => r.data),
  otpRequest: (identifier: string) => http.post<{ message: string }>("/auth/otp/request", { identifier }).then((r) => r.data),
  otpVerify: (identifier: string, code: string) => http.post<T.AuthResponse>("/auth/otp/verify", { identifier, code }).then((r) => r.data),
  login: (b: T.LoginRequest) => http.post<T.AuthResponse>("/auth/login", b).then((r) => r.data),
  me: () => http.get<T.User>("/auth/me").then((r) => r.data),

  // Uploads
  upload: (file: File, userId?: string, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append("File", file);
    if (userId) fd.append("UserId", userId);
    return http
      .post<T.FileUploadResult>("/uploads", fd, {
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
      })
      .then((r) => r.data);
  },

  // Orders
  createOrder: (b: T.CreateOrderRequest) =>
    http.post<T.CreateOrderResponse>("/orders", b).then((r) => r.data),
  myOrders: () => http.get<T.Order[]>("/orders/mine").then((r) => r.data),
  order: (id: string) => http.get<T.Order>(`/orders/${id}`).then((r) => r.data),
  cancelOrder: (id: string) => http.post(`/orders/${id}/cancel`).then((r) => r.data),

  // Special requests
  createRequest: (b: T.CreateRequest) => http.post<T.ProjectRequest>("/requests", b).then((r) => r.data),
  myRequests: () => http.get<T.ProjectRequest[]>("/requests/mine").then((r) => r.data),
  cancelRequest: (id: string) => http.post<T.ProjectRequest>(`/requests/${id}/cancel`).then((r) => r.data),
  adminRequests: (status?: string) => http.get<T.AdminProjectRequest[]>("/requests/admin", { params: { status } }).then((r) => r.data),
  updateRequest: (id: string, b: T.UpdateRequest) => http.put<T.ProjectRequest>(`/requests/admin/${id}`, b).then((r) => r.data),
  adminCategories: () => http.get<T.AdminCategory[]>("/admin/categories").then((r) => r.data),
  saveCategory: (id: number | null, b: T.UpsertCategory) =>
    (id ? http.put(`/admin/categories/${id}`, b) : http.post("/admin/categories", b)).then((r) => r.data),

  // Proofs
  proofStatus: (customItemId: string) =>
    http.get<T.ProofStatus>(`/proofs/item/${customItemId}`).then((r) => r.data),
  approveProof: (orderCustomItemId: string) =>
    http.post<T.ProofStatus>("/proofs/approve", { orderCustomItemId }).then((r) => r.data),
  rejectProof: (orderCustomItemId: string, rejectionReason: string) =>
    http
      .post<T.ProofStatus>("/proofs/reject", { orderCustomItemId, rejectionReason })
      .then((r) => r.data),

  // Admin / staff
  adminStats: () => http.get<T.AdminStats>("/admin/stats").then((r) => r.data),
  adminOrders: (status?: string) => http.get<T.AdminOrder[]>("/admin/orders", { params: { status } }).then((r) => r.data),
  setOrderStatus: (id: string, status: T.OrderStatusName) => http.put(`/admin/orders/${id}/status`, { status }).then((r) => r.data),
  uploadProof: (orderCustomItemId: string, digitalProofUrl: string, adminUserId: string, notes?: string) =>
    http.post<T.ProofStatus>("/proofs/upload", { orderCustomItemId, digitalProofUrl, adminUserId, notes }).then((r) => r.data),
  adminProducts: () => http.get<T.AdminProduct[]>("/admin/products").then((r) => r.data),
  saveProduct: (id: string | null, b: T.UpsertProduct) =>
    (id ? http.put(`/admin/products/${id}`, b) : http.post("/admin/products", b)).then((r) => r.data),
  adminServices: () => http.get<T.AdminService[]>("/admin/services").then((r) => r.data),
  saveService: (id: number | null, b: T.UpsertService) =>
    (id ? http.put(`/admin/services/${id}`, b) : http.post("/admin/services", b)).then((r) => r.data),
  addOption: (serviceId: number, b: T.OptionInput) => http.post(`/admin/services/${serviceId}/options`, b).then((r) => r.data),
  updateOption: (id: number, b: T.OptionInput) => http.put(`/admin/options/${id}`, b).then((r) => r.data),
  deleteOption: (id: number) => http.delete(`/admin/options/${id}`).then((r) => r.data),

  // Coupons
  validateCoupon: (code: string, subtotal: number) => http.post<T.CouponCheck>("/coupons/validate", { code, subtotal }).then((r) => r.data),
  myCoupons: () => http.get<T.Coupon[]>("/coupons/mine").then((r) => r.data),
  adminCoupons: () => http.get<T.Coupon[]>("/coupons/admin").then((r) => r.data),
  saveCoupon: (id: string | null, b: T.UpsertCoupon) =>
    (id ? http.put(`/coupons/admin/${id}`, b) : http.post("/coupons/admin", b)).then((r) => r.data),
  adminCustomers: () => http.get<T.AdminCustomer[]>("/admin/customers").then((r) => r.data),
  adminCustomer: (id: string) => http.get<T.AdminCustomerDetail>(`/admin/customers/${id}`).then((r) => r.data),
  adminReport: (days = 14) => http.get<T.AdminReport>("/admin/reports", { params: { days } }).then((r) => r.data),
  adminAlerts: () => http.get<T.AdminAlerts>("/admin/alerts").then((r) => r.data),

  // Product options, option pictures, invoice sharing
  productOptions: (id: string) => http.get<T.ProductOption[]>(`/products/${id}/options`).then((r) => r.data),
  adminProductOptions: (id: string) => http.get<T.ProductOption[]>(`/admin/products/${id}/options`).then((r) => r.data),
  saveProductOptions: (id: string, list: T.ProductOptionInput[]) => http.put(`/admin/products/${id}/options`, list).then((r) => r.data),
  optionImages: () => http.get<T.ServiceOptionImage[]>("/services/option-images").then((r) => r.data),
  setOptionImage: (optionId: number, imageUrl: string | null) => http.put(`/admin/options/${optionId}/image`, { imageUrl }).then((r) => r.data),
  shareToken: (orderId: string) => http.get<{ token: string }>(`/orders/${orderId}/share`).then((r) => r.data.token),
  publicInvoice: (id: string, token: string) => http.get<T.PublicInvoice>(`/orders/public/${id}/${token}`).then((r) => r.data),
  telegramTest: () => http.post<{ ok: boolean; detail: string; email: boolean }>("/admin/telegram-test").then((r) => r.data),

  // Addresses
  myAddresses: () => http.get<T.Address[]>("/addresses").then((r) => r.data),
  saveAddress: (id: string | null, b: T.UpsertAddress) =>
    (id ? http.put<T.Address>(`/addresses/${id}`, b) : http.post<T.Address>("/addresses", b)).then((r) => r.data),
  deleteAddress: (id: string) => http.delete(`/addresses/${id}`).then((r) => r.data),
  setDefaultAddress: (id: string) => http.put(`/addresses/${id}/default`).then((r) => r.data),
};
