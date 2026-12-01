export interface AddToCartRequest {
  user_id?: string | number;
  visitor_id?: string | null;
  product_id: number;
  qty: number;
}

export interface PromoCodeDetails {
  promo_code_id: number;
  promo_code: string;
  title: string;
  discount_amount: string | number;
}

export interface B2BCartDiscountTier {
  from_amount: number;
  to_amount: number | null;
  discount_percent: number;
}

export interface B2BCartDiscount {
  is_discount_applicable: boolean;
  bracket?: {
    id: number;
    from_amount: number;
    to_amount: number | null;
    discount_percent: number;
  } | null;
  cart_amount: number;
  discount_percent: number;
  discount_amount: number;
  amount_after_discount: number;
  next_discount_percent: number | null;
  amount_to_shop_more: number;
  message: string;
  allBracket?: B2BCartDiscountTier[];
  tiers?: B2BCartDiscountTier[];
}

export interface CartSummary {
  cart_id: string;
  cart_amount: string;
  cart_count: number;
  shipping_charge: string | number;
  amount_to_pay: number;
  free_shipping_message: string;
  free_shipping: string;
  gst_amount?: number | string;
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

// src/types/cart.types.ts
export interface CartItem {
  id: number;
  qty: number;
  price_per_piece: string;
  pack: number;
  total_price: string;

  name: string;
  slug: string;
  active: string;

  cart_amount?: string;
  cart_id: number;
  enc_product_id: string;

  actual_price: string;
  you_save: string;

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
  listing_type: string;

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


export interface AddToCartData {
  cart: CartSummary;
  cart_details: CartItem[];
}

export interface AddToCartResponse {
  status: number;
  message: string;
  data: AddToCartData;
}


// get cart response
// src/types/cart.types.ts

export interface GetCartParams {
  user_id?: number | string;
  visitor_id?: string;
}

export interface UseCartParams {
  user_id?: number | string;
  visitor_id?: string;
}


export interface RazorpayConfig {
  RAZORPAY_KEY: string;
  RAZORPAY_SECRET: string;
}

export interface FreeProductCartItem {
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
  selling_price: number | null;
  mrp: number | null;
  s3_image_path: string;
  is_combo_free_product: boolean;
  is_rule_free_product: boolean;
  display_price: string;
}

export interface OrderSummary {
  base_amount: number | string;
  b2b_discount: number | string;
  sub_total: number | string;
  gst: number | string;
  shipping: number | string;
  coupon_discount: number | string;
  final_amount: number | string;
}

export interface CartData {
  cart: CartSummary;
  cart_details: CartItem[];
  cart_app: CartSummary;
  razorpay: RazorpayConfig;
  free_products: FreeProductCartItem[];
  order_summary?: OrderSummary;
}

export interface CartResponse {
  message: string;
  status: number;
  data: CartData;
}




export interface GetCartCountParams {
  user_id?: number | string;
  visitor_id: string;
}
export interface CartCountResponse {
  message: string;
  status: number;
  data: number; 
}





export interface GetQuickCartParams {
  user_id?: number | string;
  visitor_id: string;
}

export interface QuickCartItem {
  main_image: string;
}

export interface QuickCartResponse {
  message: string;
  status: number;
  data: QuickCartItem[];
}





export interface RemoveCartItemRequest {
  visitor_id?: string;
  user_id?: string  | number;
  product_id: string;
  qty: number; 
  cart_id: string;
  cart_detail_id: number;
}

export interface RemoveCartItemResponse {
  message: string;
  status: number;
  data: [];
}