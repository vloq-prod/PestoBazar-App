import { B2BCartDiscount, OrderSummary } from "./cart.types";

// ======================================================
// REQUEST
// ======================================================

export interface CheckoutRequest {
  user_id: string;
}

// ======================================================
// CART SUMMARY
// ======================================================

export interface PromoCodeDetails {
  promo_code_id: number;
  promo_code: string;
  title: string;
  discount_amount: string | number;
}

export interface CartSummary {
  cart_id: string;
  cart_amount: string;
  cart_count: number;
  shipping_charge: string | number;
  amount_to_pay: number;
  free_shipping_message: string;
  free_shipping: string;
  gst_amount: string | number;
  cod_charges?: string | number;
  max_cod_amount_exceed?: string;
  cod_exceed_message?: string;
  promo_code?: string;
  applied_promo_code?: string;
  promo_discount_amount?: string | number;
  promo_code_details?: PromoCodeDetails;
  is_b2b?: boolean | string;
  b2b_cart_discount?: B2BCartDiscount;
  b2b_gst_no?: string;
}

// ======================================================
// CART ITEM
// ======================================================

export interface CartItem {
  id: number;
  qty: number;
  price_per_piece: string;
  pack: number | null;
  total_price: string;

  name: string;
  slug: string;

  active: "Active" | "Inactive";

  cart_amount: string;
  cart_id: number;

  enc_product_id: string;

  actual_price: string | null;
  you_save: string | null;

  variation_id: number;
  product_id: number;

  category_slug: string;
  product_slug: string;

  shipping_charge: string;

  main_image: string;
  s3_image_path: string;

  size: string;
  tax_percent: string;
  gst_amount: string;

  stock: number;
  branch_id: number;

  listing_type: "Static" | "Combo";
  parent_variant_id: number;

  sku: string;
  is_b2b_user?: string;
  price_exclusive_gst?: number | string;
  price_inclusive_gst?: number | string;
  line_total_exclusive_gst?: number | string;
  line_total_inclusive_gst?: number | string;
  price_exclusive_gst_amount?: number | string;
  discount_percentage?: string | number;
  discounted_amount?: number | string;
  post_discount_amount?: number | string;
  post_discount_gst_amount?: number | string;
}

// ======================================================
// RAZORPAY
// ======================================================

export interface RazorpayConfig {
  RAZORPAY_KEY: string;
  RAZORPAY_SECRET: string;
}

export interface FreeProductCheckoutItem {
  free_cart_item_id: number;
  quantity: number;
  original_unit_price: number;
  free_discount_amount: number;
  final_unit_price: number;
  application_count: number;
  promotion_instance_key: string;
  free_product_rule_id: number;
  free_product_rule_reward_id: number;
  eligibility_snapshot: string;
  rule_type: string;
  rule_name: string;
  free_product_source: string;
  product_id: number;
  product_name: string;
  product_slug: string;
  product_variation_id: number;
  size: string | null;
  unit: string | null;
  sku: string;
  selling_price: number | string | null;
  mrp: number | string | null;
  s3_image_path: string;
  is_combo_free_product: boolean;
  is_rule_free_product: boolean;
  display_price: string;
}

export interface CheckoutResponse {
  message: string;
  status: number;
  data: {
    cart: CartSummary;
    cart_details: CartItem[];
    cart_app: CartSummary;
    razorpay: RazorpayConfig;
    free_products: FreeProductCheckoutItem[];
    order_summary?: OrderSummary;
  };
}
// 🔹 Request Params
export interface GetAddressParams {
  user_id: string;
}

// 🔹 Address
export interface AddressItem {
  address_id: string;
  id: number;
  gst: string;
  full_name: string;
  pincode: string;
  address: string;
  city: string;
  email: string;
  address_name: string;
  building: string;
  area: string;
  state_name: string;
}

// 🔹 State Master
export interface StateItem {
  id: number;
  name: string;
  state_no: number | null;
}

// 🔹 Response
export interface GetAddressResponse {
  message: string;
  status: number;
  data: {
    billing_address: AddressItem[];
    delivery_address: AddressItem[];
    state_master: StateItem[];
  };
}

// 🔹 Request Params
export interface GetSingleAddressParams {
  user_id: string;
  id: number;
}

// 🔹 Single Address
export interface SingleAddress {
  id: number;
  user_id: number;
  full_name: string;
  gst: string;
  pincode: string;
  address: string;
  state: number;
  city: string;
  active: string;
  created_at: string;
  email: string;
  address_name: string;
  mobile_no: string;
  address_type: string;
  deleted_at: string | null;
  building: string;
  area: string;
}

// 🔹 Response
export interface GetSingleAddressResponse {
  message: string;
  status: number;
  data: {
    address: SingleAddress;
  };
}

// 🔹 Request
export interface SaveAddressRequest {
  user_id: string;
  address_name: string;
  full_name: string;
  number: string;
  email?: string;
  building: string;
  area: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
  gst?: string;
  address_id?: string;
  address_type: "billing" | "delivery";
}

// 🔹 Response
export interface SaveAddressResponse {
  message: string;
  status: number;
  data: {
    enc_id: string;
  };
}

export interface RemoveAddressRequest {
  user_id: string;
  address_id: number;
}

// 🔹 Response
export interface RemoveAddressResponse {
  message: string;
  status: number;
  data: [];
}

// 🔹 Request
export interface ShippingRequest {
  visitor_id: string;
  user_id: string;
  cart_id: string;
  address_id: string;
  payment_mode?: "cod" | "online";
}

// 🔹 Cart Summary (shipping result)
export interface ShippingCart {
  cart_amount: string;
  shipping_charge: string;
  amount_to_pay: string;
  free_shipping_message: string;
  free_shipping: string;
  cod_charges?: string;
  order_summary?: OrderSummary;
}

// 🔹 Response
export interface ShippingResponse {
  message: string;
  status: number;
  data: {
    cart: ShippingCart;
    order_summary?: OrderSummary;
  };
}

// 🔹 Request
export interface ValidateCartRequest {
  visitor_id: string;
  user_id: string;
  cart_id: string;
}

// 🔹 Response
export interface ValidateCartResponse {
  message: string;
  status: number;
  data: any[]; // usually empty, but keep flexible
}

// 🔹 Request
export interface ValidatePincodeRequest {
  cart_id: string;
  delivery_address_id: string;
  payment_method: "cash" | "online"; // extend if needed
}

// 🔹 Response
export interface ValidatePincodeResponse {
  message: string;
  status: number;
  data: any[]; // empty array (keep flexible)
}
