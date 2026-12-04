// Mirrors Joryta.Application DTOs. Property names assume camelCase JSON (ASP.NET default).

export type UserRole = "customer" | "admin" | "print_operator";

export type OrderStatusName =
  | "PendingPayment" | "PendingProofApproval" | "InProduction"
  | "ReadyForShipping" | "Shipped" | "Completed" | "Cancelled";

export interface Category { id: number; nameAr: string; nameEn: string; slug: string; displayOrder: number }

export interface ProductListItem {
  id: string; categoryId: number | null; categoryNameAr: string | null;
  titleAr: string; titleEn: string | null; basePrice: number;
  minOrderQuantity: number; isFeatured: boolean; mainImageUrl: string | null;
}
export interface ProductImage { id: number; imageUrl: string; displayOrder: number }
export interface ProductDetail extends Omit<ProductListItem, "mainImageUrl"> {
  descriptionAr: string | null; stockQuantity: number; images: ProductImage[];
}

export interface ServiceOption {
  id: number; optionGroup: string; optionLabelAr: string; priceModifier: number; isDefault: boolean;
}
export interface CustomService {
  id: number; serviceNameAr: string; serviceSlug: string; descriptionAr: string | null;
  basePrice: number; requiresFileUpload: boolean; maxFileSizeMb: number; options: ServiceOption[];
}

export interface CalculatePriceRequest { serviceId: number; selectedOptionIds: number[]; quantity: number }
export interface PriceResult {
  serviceId: number; quantity: number; baseUnitPrice: number; optionsModifierTotal: number;
  finalUnitPrice: number; totalAmount: number; currency: string;
}

export interface User { id: string; fullName: string; email: string | null; phoneNumber: string; role: UserRole }
export interface AuthResponse { token: string; expiresAt: string; user: User }
export interface RegisterRequest { fullName: string; email?: string | null; phone: string; password: string; role?: string | null }
export interface LoginRequest { emailOrPhone: string; password: string }

export interface FileUploadResult {
  fileId: string; originalFileName: string; storedFileName: string; contentType: string;
  sizeInBytes: number; fileUrl: string; uploadedAtUtc: string;
}

export interface CreateStandardItem { productId: string; quantity: number; customNotes?: string | null; optionIds?: number[] }
export interface CreateCustomItem {
  serviceId: number; uploadedFileUrl: string; selectedOptionIds: number[]; quantity: number; notes?: string | null;
}
// userId and prices are NOT sent: the server takes the user from the JWT and computes prices.
export interface CreateOrderRequest {
  addressId: string; paymentMethod: string;
  standardItems: CreateStandardItem[]; customItems: CreateCustomItem[]; couponCode?: string | null;
}
export interface CreateOrderResponse { orderId: string; orderNumber: number; totalAmount: number; status: OrderStatusName }

export interface OrderStandardItem { id: string; productId: string | null; productTitle: string | null; quantity: number; unitPrice: number; customNotes: string | null }
export interface OrderCustomItem {
  id: string; serviceId: number | null; serviceName: string | null; uploadedFileUrl: string; digitalProofUrl: string | null;
  proofApproved: boolean; proofApprovedAt: string | null; specificationsJson: string; unitPrice: number; quantity: number;
}
export interface Order {
  id: string; orderNumber: number; status: OrderStatusName; subtotal: number; shippingFee: number;
  totalAmount: number; paymentMethod: string | null; createdAt: string; deliveryAddress: string | null;
  standardItems: OrderStandardItem[]; customItems: OrderCustomItem[];
}

export interface ProofStatus {
  orderCustomItemId: string; orderId: string; orderNumber: number; uploadedFileUrl: string;
  digitalProofUrl: string | null; proofApproved: boolean; proofApprovedAt: string | null;
  orderStatus: string; message: string;
}

export interface ApiError { message: string }

// Business rule from OrdersController: free shipping at subtotal >= 300 SAR, otherwise 25 SAR.
export const FREE_SHIPPING_THRESHOLD = 300;
export const SHIPPING_FEE = 25;

// From appsettings FileStorage
export const UPLOAD_ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".zip"];
export const UPLOAD_MAX_BYTES = 52_428_800;

// ───── Admin ─────
export interface AdminStats { totalOrders: number; revenue: number; byStatus: Record<string, number>; activeProducts: number; activeServices: number; pendingRequests: number; lowStockProducts: number }
export interface AdminStdItem { id: string; productId: string | null; productTitle: string | null; quantity: number; unitPrice: number; customNotes: string | null }
export interface AdminCustomItem extends OrderCustomItem { serviceName: string | null }
export interface AdminOrder {
  id: string; orderNumber: number; userId: string; customerName: string | null; customerPhone: string | null; status: OrderStatusName; subtotal: number; shippingFee: number;
  totalAmount: number; paymentMethod: string | null; createdAt: string; deliveryAddress: string | null;
  standardItems: AdminStdItem[]; customItems: AdminCustomItem[];
}
export interface AdminProduct {
  id: string; categoryId: number | null; categoryNameAr: string | null; titleAr: string; titleEn: string | null;
  descriptionAr: string | null; basePrice: number; minOrderQuantity: number; stockQuantity: number;
  isFeatured: boolean; isActive: boolean; imageUrls: string[];
}
export type UpsertProduct = Omit<AdminProduct, "id" | "categoryNameAr">;
export interface AdminService extends CustomService { isActive: boolean }
export interface UpsertService {
  serviceNameAr: string; serviceSlug: string; descriptionAr: string | null; basePrice: number;
  requiresFileUpload: boolean; maxFileSizeMb: number; isActive: boolean;
}
export interface OptionInput { optionGroup: string; optionLabelAr: string; priceModifier: number; isDefault: boolean }
export const ALL_STATUSES: OrderStatusName[] = ["PendingPayment", "PendingProofApproval", "InProduction", "ReadyForShipping", "Shipped", "Completed", "Cancelled"];

export interface Address { id: string; city: string; district: string; streetAddress: string; shortAddress: string | null; isDefault: boolean }
export type UpsertAddress = Omit<Address, "id">;

// ───── Special requests (university projects, models, other) ─────
export type RequestType = "project" | "model" | "other";
export type RequestStatus = "pending" | "quoted" | "approved" | "rejected" | "in_progress" | "completed" | "cancelled";
export interface CreateRequest { requestType: RequestType; title: string; details: string; deadline: string | null; fileUrl: string | null }
export interface ProjectRequest {
  id: string; requestType: RequestType; title: string; details: string; deadline: string | null; fileUrl: string | null;
  status: RequestStatus; quotedPrice: number | null; adminNote: string | null; createdAt: string; updatedAt: string;
}
export interface AdminProjectRequest extends ProjectRequest { userId: string; customerName: string | null; customerPhone: string | null }
export interface UpdateRequest { status: RequestStatus; quotedPrice: number | null; adminNote: string | null }
export interface AdminCategory { id: number; nameAr: string; nameEn: string; slug: string; displayOrder: number; isActive: boolean; productCount: number }
export type UpsertCategory = Omit<AdminCategory, "id" | "productCount">;

// ───── Coupons / customers / alerts ─────
export interface CouponCheck { valid: boolean; discount: number; message: string | null }
export interface Coupon {
  id: string; code: string; discountType: "percent" | "fixed"; value: number; minSubtotal: number; maxUses: number | null; usedCount: number;
  userId: string | null; customerName: string | null; customerPhone: string | null; expiresAt: string | null; isActive: boolean; note: string | null; createdAt: string;
}
export interface UpsertCoupon {
  code: string; discountType: "percent" | "fixed"; value: number; minSubtotal: number; maxUses: number | null;
  userId: string | null; expiresAt: string | null; isActive: boolean; note: string | null;
}
export interface AdminCustomer {
  id: string; fullName: string; phoneNumber: string; email: string | null; role: string; isActive: boolean; createdAt: string;
  ordersCount: number; cancelledCount: number; totalSpent: number; avgOrder: number; lastOrderAt: string | null; requestsCount: number;
}
export interface AdminCustomerDetail {
  customer: AdminCustomer;
  orders: { id: string; orderNumber: number; status: OrderStatusName; totalAmount: number; paymentMethod: string | null; createdAt: string }[];
  requests: ProjectRequest[]; coupons: Coupon[];
}
export interface AdminAlerts { pendingOrders: number; latestOrderNumber: number; latestOrderAt: string | null; pendingRequests: number }

// ───── Product options / sharing ─────
export interface ProductOption {
  id: number; groupKey: string; groupLabelAr: string; selectionType: "single" | "multi"; isRequired: boolean; labelAr: string;
  priceModifier: number; imageUrl: string | null; isDefault: boolean; displayOrder: number; isActive: boolean;
}
export type ProductOptionInput = Omit<ProductOption, "id">;
export interface ServiceOptionImage { optionId: number; imageUrl: string }
export interface PublicInvoice { order: Order; customerName: string | null }

export interface AdminReport {
  days: { date: string; orders: number; revenue: number }[]; top: { name: string; quantity: number; revenue: number }[];
  ordersTotal: number; revenueTotal: number; avgOrder: number;
}

export interface ReviewItem { id: string; name: string; rating: number; comment: string | null; createdAt: string }
export interface ReviewSummary { average: number; count: number; stars: number[]; items: ReviewItem[]; canReview: boolean; alreadyReviewed: boolean }
export interface AdminReview { id: string; productId: string; productTitle: string; customerName: string; rating: number; comment: string | null; isApproved: boolean; createdAt: string }
