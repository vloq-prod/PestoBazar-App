import React, { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../src/lib/apiClient";
import {
  View,
  Text,
  StatusBar,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import AppNavbar from "../../src/components/comman/AppNavbar";
import { useTheme } from "../../src/theme";
import { useResponsive } from "../../src/utils/useResponsive";
import { getImageUrl } from "../../src/utils/imageUtils";
import { getCartItemMaxQty } from "../../src/utils/productHelpers";
import {
  useCart,
  useCartAction,
  useRemoveCartItem,
} from "../../src/hooks/cartHooks";
import { useAppVisitorStore } from "../../src/store/auth";
import { useB2BApplicationStatus } from "../../src/hooks/b2bHooks";
import CartItem from "../../src/components/cart/CartItem";
import CartRecentlyViewed from "../../src/components/cart/CartRecentlyViewed";
import B2BCartDiscountCard from "../../src/components/cart/B2BCartDiscountCard";
import { CartItem as CartItemTypes } from "../../src/types/cart.types";
import { ConfirmationModal } from "../../src/components/comman/ConfirmationModal";
import {
  Info,
  MoveRight,
  Gift,
  Tag,
  ChevronRight,
  Receipt,
  BadgePercent,
  Clock,
  CreditCard,
} from "lucide-react-native";
import LottieView from "lottie-react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import CartItemSkeleton from "../../src/skeleton/CartItemSkeleton";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useApplyPromoCode, useRemovePromoCode } from "../../src/hooks/prompoCouponHooks";
import { useToast } from "../../src/context/ToastContext";
import { useQueryClient } from "@tanstack/react-query";
import { useCartStore } from "../../src/store/cartStore";
import { trackCheckout } from "../../src/lib/analytics";

const WavyDivider = ({ color, spacing }: { color: string; spacing: any }) => {
  return (
    <View
      style={{ height: 10, overflow: "hidden", marginVertical: spacing(8) }}
    >
      <Svg height="10" width="1000">
        <Path
          d="M0 5 Q 3 1, 6 5 T 12 5 T 18 5 T 24 5 T 30 5 T 36 5 T 42 5 T 48 5 T 54 5 T 60 5 T 66 5 T 72 5 T 78 5 T 84 5 T 90 5 T 96 5 T 102 5 T 108 5 T 114 5 T 120 5 T 126 5 T 132 5 T 138 5 T 144 5 T 150 5 T 156 5 T 162 5 T 168 5 T 174 5 T 180 5 T 186 5 T 192 5 T 198 5 T 204 5 T 210 5 T 216 5 T 222 5 T 228 5 T 234 5 T 240 5 T 246 5 T 252 5 T 258 5 T 264 5 T 270 5 T 276 5 T 282 5 T 288 5 T 294 5 T 300 5 T 306 5 T 312 5 T 318 5 T 324 5 T 330 5 T 336 5 T 342 5 T 348 5 T 354 5 T 360 5 T 366 5 T 372 5 T 378 5 T 384 5 T 390 5 T 396 5 T 402 5 T 408 5 T 414 5 T 420 5 T 426 5 T 432 5 T 438 5 T 444 5 T 450 5 T 456 5 T 462 5 T 468 5 T 474 5 T 480 5 T 486 5 T 492 5 T 498 5"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
        />
      </Svg>
    </View>
  );
};

const FilledWavyDivider = ({ color }: { color: string }) => {
  let path = "M0 0 L0 3 Q 4 1, 8 3 ";
  for (let x = 16; x <= 1000; x += 8) {
    path += `T ${x} 3 `;
  }
  path += "L 1000 0 Z";

  return (
    <View style={{ height: 6, overflow: "hidden", marginTop: -1 }}>
      <Svg height="6" width="1000">
        <Path d={path} fill={color} />
      </Svg>
    </View>
  );
};

export default function CartScreen() {
  const { visitorId, userId } = useAppVisitorStore((state) => state);

  const router = useRouter();
  const isFocused = useIsFocused();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { mutate: removePromo, isPending: isRemovingPromo } =
    useRemovePromoCode();

  const { colors } = useTheme();
  const { font, spacing } = useResponsive();

  const insets = useSafeAreaInsets();
  const { updateCart, loading: isUpdatingCart } = useCartAction();

  const { mutate: removeCartItem, isPending: isRemoving } = useRemoveCartItem();

  const [removeModalVisible, setRemoveModalVisible] = useState(false);
  const [itemToRemove, setItemToRemove] = useState<CartItemTypes | null>(null);

  const params = useLocalSearchParams<{
    couponApplied?: string;
    couponCode?: string;
  }>();
  const [showCouponSuccessModal, setShowCouponSuccessModal] = useState(false);
  const [successCouponCode, setSuccessCouponCode] = useState("");
  const couponSuccessCode = useCartStore((state) => state.couponSuccessCode);
  const clearCouponSuccessCode = useCartStore(
    (state) => state.clearCouponSuccessCode,
  );

  const scrollViewRef = useRef<ScrollView>(null);

  React.useEffect(() => {
    if (params.couponApplied === "true" && params.couponCode) {
      setShowCouponSuccessModal(true);
      setSuccessCouponCode(params.couponCode);
      // Clear navigation params from the route so it doesn't pop up again
      router.setParams({ couponApplied: undefined, couponCode: undefined });
    }
  }, [params.couponApplied, params.couponCode, router]);

  React.useEffect(() => {
    if (couponSuccessCode) {
      setSuccessCouponCode(couponSuccessCode);
      setShowCouponSuccessModal(true);
      clearCouponSuccessCode();
    }
  }, [clearCouponSuccessCode, couponSuccessCode]);

  const {
    data: cartData,
    isLoading,
    isFetching: isCartFetching,
    error,
  } = useCart({
    user_id: userId || undefined,
    visitor_id: visitorId || "",
  });

  // const cart = cartData?.data.cart;
  const items = cartData?.data?.cart_details;
  const freeProducts = cartData?.data?.free_products;

  // Wait for any refetch to finish: right after an add-to-cart the cached cart can
  // still be the old empty one, and redirecting on it bounced "View Cart" to home.
  const isCartEmpty = Boolean(
    !isLoading &&
      !isCartFetching &&
      !error &&
      cartData &&
      (!items || items.length === 0),
  );

  // Only redirect while the cart itself is on screen. This screen can stay mounted
  // under checkout/ordersuccess; when an order empties the cart, an unguarded
  // replace() would swap out the Order Confirmed screen instead.
  React.useEffect(() => {
    if (isFocused && isCartEmpty) {
      router.replace("/(tabs)");
    }
  }, [isFocused, isCartEmpty, router]);

  const cartId =
    cartData?.data?.cart_app?.cart_id || cartData?.data?.cart?.cart_id;

  const cartTotal = cartData?.data?.cart_app || cartData?.data?.cart;
  const orderSummary = cartData?.data?.order_summary;
  const isFreeShipping = cartTotal?.free_shipping;
  const appliedPromo = cartTotal?.promo_code_details;

  const { data: cartPromoOfferData } = useQuery({
    queryKey: [
      "app-promotion-banner-cart",
      userId,
      visitorId,
      items?.length,
    ],
    queryFn: async () => {
      const res = await apiClient.get("/app-api/v1/app-promotion-banner", {
        params: {
          ...(userId ? { user_id: userId } : {}),
          ...(visitorId ? { visitor_id: visitorId } : {}),
        },
      });
      console.log("[CartPromoOffer]", { userId, visitorId, res: res.data });
      return res.data;
    },
    enabled: Boolean(userId || visitorId),
    staleTime: 0,
  });

  const cartOffer = cartPromoOfferData?.data;
  const cartOfferDiscount = Number(cartOffer?.discount_amount || 0);
  const isWithinPromoSchedule = (() => {
    const now = Date.now();
    if (cartOffer?.start_date) {
      const start = new Date(String(cartOffer.start_date).replace(" ", "T")).getTime();
      if (!Number.isNaN(start) && now < start) return false;
    }
    if (cartOffer?.end_date) {
      const end = new Date(String(cartOffer.end_date).replace(" ", "T")).getTime();
      if (!Number.isNaN(end) && now > end) return false;
    }
    return true;
  })();
  const b2bCartDiscount = cartTotal?.b2b_cart_discount;

  // ── B2B Status Validation (Pending applications must NOT receive B2B pricing) ──
  const { data: b2bStatusData } = useB2BApplicationStatus();
  const rawB2BStatus = (b2bStatusData?.status || "").toLowerCase().trim();
  const isB2BPendingOrUnapproved =
    rawB2BStatus.includes("pending") ||
    rawB2BStatus.includes("submit") ||
    rawB2BStatus.includes("review") ||
    rawB2BStatus.includes("waiting") ||
    rawB2BStatus.includes("draft") ||
    rawB2BStatus.includes("correction") ||
    rawB2BStatus.includes("reject") ||
    b2bStatusData?.status_badge?.is_approved === false ||
    (b2bStatusData?.has_application === true &&
      b2bStatusData?.is_b2b_user === false);

  const isB2BApproved =
    !isB2BPendingOrUnapproved &&
    (rawB2BStatus === "approved" ||
      b2bStatusData?.status_badge?.is_approved === true ||
      b2bStatusData?.is_b2b_user === true);

  const cartHasB2B =
    cartTotal?.is_b2b === true ||
    cartTotal?.is_b2b === "Yes" ||
    String(cartTotal?.is_b2b) === "1" ||
    String(cartTotal?.is_b2b).toLowerCase() === "true" ||
    Boolean(
      b2bCartDiscount && (b2bCartDiscount.allBracket || b2bCartDiscount.tiers),
    );

  // CRITICAL: User is B2B ONLY IF their application is officially APPROVED!
  const isB2BUser = !isB2BPendingOrUnapproved && isB2BApproved && cartHasB2B;
  const showCartOffer =
    !isB2BUser &&
    !appliedPromo?.promo_code &&
    Number(cartPromoOfferData?.status) === 1 &&
    Boolean(cartOffer?.show_cart_offer) &&
    cartOffer?.promo_coupon_used !== true &&
    isWithinPromoSchedule &&
    cartOfferDiscount > 0;

  const { mutate: applyPromoCode } = useApplyPromoCode();
  const hasAutoAppliedRef = useRef(false);

  useEffect(() => {
    if (
      showCartOffer &&
      cartOffer?.coupon_code &&
      cartTotal?.cart_id &&
      !appliedPromo?.promo_code &&
      !hasAutoAppliedRef.current
    ) {
      hasAutoAppliedRef.current = true;
      applyPromoCode(
        {
          cart_id: cartTotal.cart_id,
          promo_code: cartOffer.coupon_code,
          user_id: userId || "",
          visitor_id: visitorId || "",
        },
        {
          onError: () => {
            hasAutoAppliedRef.current = false;
          },
        }
      );
    }
  }, [showCartOffer, cartOffer?.coupon_code, cartTotal?.cart_id, appliedPromo?.promo_code, userId, visitorId, applyPromoCode]);

  const b2bDiscountAmount = parseFloat(
    String(orderSummary?.b2b_discount ?? b2bCartDiscount?.discount_amount ?? 0),
  );
  const couponDiscountAmount = parseFloat(
    String(
      orderSummary?.coupon_discount ??
        appliedPromo?.discount_amount ??
        cartTotal?.promo_discount_amount ??
        0,
    ),
  );
  const itemSavings = (items || []).reduce((acc: number, item: any) => {
    const youSave = parseFloat(String(item.you_save || 0));
    return acc + (isNaN(youSave) ? 0 : youSave);
  }, 0);
  const totalSaved =
    isB2BUser && orderSummary
      ? b2bDiscountAmount + couponDiscountAmount + itemSavings
      : couponDiscountAmount + itemSavings;

  // Shipping is only known once checkout has an address. Before that the API sends 0,
  // and the cart shows no Shipping row at all (no "FREE", no "₹0"). After a trip to
  // checkout the API includes shipping in the totals, and the row appears with it.
  const cartShippingAmount = (() => {
    const raw =
      isB2BUser && orderSummary
        ? orderSummary.shipping
        : cartTotal?.shipping_charge;
    const num = parseFloat(String(raw ?? 0).replace(/[^\d.]/g, ""));
    return isNaN(num) ? 0 : num;
  })();
  const finalPayableAmount =
    isB2BUser && orderSummary
      ? parseFloat(String(orderSummary.final_amount || 0))
      : parseFloat(String(cartTotal?.amount_to_pay || 0));

  const isCouponSuccessLoading =
    showCouponSuccessModal &&
    (isCartFetching ||
      !appliedPromo?.promo_code ||
      appliedPromo.promo_code.toUpperCase() !==
        successCouponCode.toUpperCase());

  const handleCouponsPress = () => {
    if (!userId) {
      router.push({
        pathname: "/login",
        params: { redirectTo: "/(stack)/coupons" },
      });
      return;
    }

    router.push({
      pathname: "/(stack)/coupons",
      params: { cartId: String(cartId || ""), returnToCart: "true" },
    });
  };
  const handleRemovePromo = () => {
    if (!cartId) return;

    removePromo(
      {
        cart_id: String(cartId),
        user_id: String(userId || 0),
        visitor_id: visitorId || "",
      },
      {
        onSuccess: (res) => {
          if (res.status) {
            showToast(
              res.message || "Promo code removed successfully",
              "success",
            );
            queryClient.invalidateQueries({ queryKey: ["cart"] });
            queryClient.invalidateQueries({
              queryKey: ["applicable-promo-codes"],
            });
          } else {
            showToast(res.message || "Failed to remove promo code", "error");
          }
        },
        onError: (err: any) => {
          showToast(err?.message || "Failed to remove promo code", "error");
        },
      },
    );
  };

  const getCartPayloadProductId = (item: CartItemTypes) => {
    return item.variation_id || item.product_id;
  };

  const handleIncrease = (item: CartItemTypes) => {
    if (item.qty >= getCartItemMaxQty(item)) {
      return;
    }

    updateCart({
      product_id: getCartPayloadProductId(item),
      qty: item.qty + 1,
      user_id: userId ?? 0,
      visitor_id: visitorId,
    });
  };

  const handleDecrease = (item: CartItemTypes) => {
    if (item.qty <= 1) return;

    updateCart({
      user_id: userId ?? 0,
      visitor_id: visitorId,
      product_id: getCartPayloadProductId(item),
      qty: item.qty - 1,
    });
  };

  const handleRemove = (item: CartItemTypes) => {
    const performRemoval = () => {
      removeCartItem({
        product_id: item.enc_product_id,
        qty: 0,
        user_id: userId ? String(userId) : "",
        visitor_id: visitorId || "",
        cart_id: String(cartId || item.cart_id || ""),
        cart_detail_id: item.id,
      });
    };

    if (item.qty > 1) {
      setItemToRemove(item);
      setRemoveModalVisible(true);
    } else {
      performRemoval();
    }
  };

  const confirmRemove = () => {
    if (itemToRemove) {
      removeCartItem({
        product_id: itemToRemove.enc_product_id,
        qty: 0,
        user_id: userId ? String(userId) : "",
        visitor_id: visitorId || "",
        cart_id: String(cartId || itemToRemove.cart_id || ""),
        cart_detail_id: itemToRemove.id,
      });
      setRemoveModalVisible(false);
      setItemToRemove(null);
    }
  };

  const handleChangeQty = (item: CartItemTypes, qty: number) => {
    let finalQty = qty;
    const maxQty = getCartItemMaxQty(item);
    if (finalQty > maxQty) {
      finalQty = Math.max(1, maxQty);
    }

    updateCart({
      product_id: getCartPayloadProductId(item),
      qty: finalQty,
      user_id: userId ?? 0,
      visitor_id: visitorId,
    });
  };

  const formatINR = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const cleanPrice = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return "₹0";
    if (typeof val === "number") {
      return formatINR(val);
    }
    if (typeof val === "string") {
      if (val.trim().startsWith("₹") || val.includes("₹")) {
        return val.replace(/\s+/g, " ");
      }
      const num = parseFloat(val.replace(/[^\d.]/g, ""));
      return isNaN(num) ? val : formatINR(num);
    }
    return String(val);
  };

  const handleContinue = () => {
    trackCheckout({
      value:
        finalPayableAmount ||
        cartTotal?.amount_to_pay ||
        cartTotal?.cart_amount,
      coupon: appliedPromo?.promo_code,
    });
    if (userId) {
      router.push("/(stack)/checkout");
    } else {
      router.push({
        pathname: "/login",
        params: { redirectTo: "/(stack)/checkout" },
      });
    }
  };

  // Stale empty cache while a refetch is in flight: show skeletons, not "cart is empty".
  const showCartSkeleton =
    isLoading || (isCartFetching && !(items && items.length > 0));

  return (
    <SafeAreaView
      style={[styles.root, { backgroundColor: colors.background }]}
      edges={["top"]} // Removed "bottom" to allow absolute footer to handle safe area
    >
      <StatusBar barStyle="dark-content" />

      <AppNavbar title="Cart Item" showBack count={items?.length} />

      {showCartSkeleton || (items && items.length > 0) || error ? (
        <ScrollView
          ref={scrollViewRef}
          style={[styles.content, { backgroundColor: colors.backgroundgray }]}
          contentContainerStyle={{
            paddingTop: spacing(15),
            paddingBottom: insets.bottom + 170,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingHorizontal: spacing(15), gap: spacing(15) }}>
            {/* ── Bulk Buyer (B2B) Cart Discount Card ── */}
            {isB2BUser && b2bCartDiscount ? (
              <B2BCartDiscountCard discountData={b2bCartDiscount} />
            ) : null}

            {/* Cart Product List Section */}
            {showCartSkeleton ? (
              <View style={{ gap: spacing(12) }}>
                {[1, 2, 3, 4, 5].map((_, i) => (
                  <CartItemSkeleton key={i} />
                ))}
              </View>
            ) : error ? (
              <View style={styles.emptyContainer}>
                <Text style={{ color: colors.text }}>
                  Error loading cart data
                </Text>
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: spacing(12),
                  borderWidth: 1,
                  borderColor: colors.border,
                  overflow: "hidden",
                }}
              >
                {/* Unified Card Header */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingHorizontal: spacing(14),
                    paddingVertical: spacing(12),
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing(10),
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: colors.backgroundgray,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Clock size={16} color={colors.text} />
                    </View>
                    <View>
                      <Text
                        style={{
                          fontSize: font(13),
                          fontFamily: "Poppins_600SemiBold",
                          color: colors.text,
                        }}
                      >
                        Delivering soon
                      </Text>
                      <Text
                        style={{
                          fontSize: font(11),
                          fontFamily: "Poppins_400Regular",
                          color: colors.textSecondary,
                        }}
                      >
                        {items?.length || 0} item
                        {items && items.length > 1 ? "s" : ""}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Divider Line */}
                <View style={{ height: 1, backgroundColor: colors.border }} />

                {/* Items List */}
                <View>
                  {items?.map((item, index) => (
                    <View key={item.id}>
                      {index > 0 && (
                        <View
                          style={{
                            height: 1,
                            backgroundColor: colors.border,
                          }}
                        />
                      )}
                      <CartItem
                        item={item}
                        isB2B={isB2BUser}
                        isUpdating={isUpdatingCart || isRemoving}
                        onDecrease={handleDecrease}
                        onIncrease={handleIncrease}
                        onRemove={handleRemove}
                        onChangeQty={handleChangeQty}
                      />
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Free Products */}
            {!isLoading &&
              !error &&
              freeProducts &&
              freeProducts.length > 0 && (
                <View
                  style={{
                    borderWidth: 1.2,
                    borderColor: "#A7F3D0", // Soft light green border
                    borderRadius: spacing(12),
                    backgroundColor: colors.surface,
                    overflow: "hidden", // Clips header's background to rounded corners
                  }}
                >
                  {/* Section Header */}
                  <View
                    style={{
                      backgroundColor: "#E8FDF0", // Soft success green
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: spacing(12),
                      paddingHorizontal: spacing(14),
                      gap: spacing(10),
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: "#10B981",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Gift size={16} color="#FFFFFF" />
                    </View>
                    <Text
                      style={{
                        fontSize: font(13),
                        fontFamily: "Poppins_600SemiBold",
                        color: "#06563F",
                        flex: 1,
                      }}
                    >
                      {freeProducts.length} Free gift
                      {freeProducts.length > 1 ? "s" : ""} added to your order
                    </Text>
                  </View>

                  {/* Divider Line connecting sides */}
                  <FilledWavyDivider color="#E8FDF0" />

                  {/* Free Products Cards */}
                  <View style={{ padding: spacing(14), gap: spacing(16) }}>
                    {freeProducts.map((item) => {
                      // Resolve image path
                      const imageUri = getImageUrl(item.s3_image_path);

                      return (
                        <View
                          key={item.free_cart_item_id}
                          style={{
                            flexDirection: "row",
                            backgroundColor: "transparent",
                            gap: spacing(12),
                            alignItems: "center",
                          }}
                        >
                          {/* Image */}
                          <View
                            style={{
                              width: spacing(75),
                              height: spacing(75),
                              borderRadius: spacing(8),
                              borderWidth: 1,
                              borderColor: colors.border,
                              backgroundColor: colors.background,
                              overflow: "hidden",
                              justifyContent: "center",
                              alignItems: "center",
                            }}
                          >
                            <Image
                              source={{ uri: imageUri }}
                              style={{
                                width: spacing(65),
                                height: spacing(65),
                              }}
                              resizeMode="contain"
                            />
                          </View>

                          {/* Content */}
                          <View
                            style={{
                              flex: 1,
                              justifyContent: "center",
                            }}
                          >
                            <Text
                              numberOfLines={2}
                              style={{
                                fontSize: font(12.5),
                                fontFamily: "Poppins_600SemiBold",
                                color: colors.text,
                                lineHeight: font(17),
                              }}
                            >
                              {item.product_name}
                            </Text>

                            <Text
                              style={{
                                fontSize: font(10.5),
                                fontFamily: "Poppins_400Regular",
                                color: colors.textSecondary,
                                marginTop: spacing(3),
                              }}
                            >
                              {item.size ? `${item.size} • ` : ""}
                              {item.quantity
                                ? `${item.quantity} unit`
                                : "1 unit"}
                            </Text>
                          </View>

                          {/* Green FREE text label instead of ADD button */}
                          <View
                            style={{
                              borderWidth: 1,
                              borderColor: "#10B981",
                              borderRadius: 8,
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              backgroundColor: "#10B98110",
                            }}
                          >
                            <Text
                              style={{
                                fontSize: font(11.5),
                                fontFamily: "Poppins_700Bold",
                                color: "#10B981",
                                textTransform: "uppercase",
                              }}
                            >
                              Free
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

            {/* ── Coupons & Offers Premium Card ── */}
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: spacing(12),
                borderWidth: 1,
                borderColor: colors.border,
                overflow: "hidden",
              }}
            >
              {/* Blue Header Tag */}
              <View
                style={{
                  backgroundColor: "#F0F6FF",
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: spacing(8),
                  paddingHorizontal: spacing(14),
                  gap: spacing(8),
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View
                  style={{
                    backgroundColor: "#006FEE",
                    borderRadius: 4,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Poppins_700Bold",
                      fontSize: font(9),
                      color: "#FFFFFF",
                      textTransform: "uppercase",
                    }}
                  >
                    New
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: "Poppins_600SemiBold",
                    fontSize: font(11.5),
                    color: "#005BC6",
                    flex: 1,
                  }}
                >
                  Apply coupons offers & save more
                </Text>
              </View>

              {/* Main Body */}
              <View style={{ padding: spacing(12), gap: spacing(8) }}>
                <Text
                  style={{
                    fontFamily: "Poppins_700Bold",
                    fontSize: font(13.5),
                    color: colors.text,
                  }}
                >
                  Coupons & offers
                </Text>

                {/* Section 1: Applied Coupon Row (Only shown when a coupon is applied) */}
                {appliedPromo?.promo_code && (
                  <>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: spacing(10),
                      }}
                    >
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: "#E5E7EB",
                          backgroundColor: "#FFFFFF",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        <BadgePercent size={20} color="#16A34A" />
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={handleCouponsPress}
                        style={{ flex: 1, gap: 1 }}
                      >
                        <Text
                          style={{
                            fontFamily: "Poppins_600SemiBold",
                            fontSize: font(12),
                            color: colors.text,
                          }}
                          numberOfLines={1}
                        >
                          {parseFloat(
                            String(appliedPromo.discount_amount || 0),
                          ) > 0
                            ? `Saved ${cleanPrice(
                                appliedPromo.discount_amount,
                              )} with ${appliedPromo.promo_code}`
                            : `${appliedPromo.title || "Coupon"} with ${
                                appliedPromo.promo_code
                              }`}
                        </Text>
                        <View
                          style={{ flexDirection: "row", alignItems: "center" }}
                        >
                          <Text
                            style={{
                              fontFamily: "Poppins_500Medium",
                              fontSize: font(10.5),
                              color: colors.textSecondary,
                            }}
                          >
                            View all coupons
                          </Text>
                          <ChevronRight
                            size={11}
                            color={colors.textSecondary}
                            style={{ marginTop: 1 }}
                          />
                        </View>
                      </TouchableOpacity>

                      {/* Remove Button */}
                      <TouchableOpacity
                        disabled={isRemovingPromo}
                        onPress={handleRemovePromo}
                        style={{
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: 8,
                          paddingHorizontal: 12,
                          paddingVertical: 5,
                          backgroundColor: colors.background,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: font(11),
                            fontFamily: "Poppins_600SemiBold",
                            color: colors.text,
                          }}
                        >
                          {isRemovingPromo ? "..." : "Remove"}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Full Width Edge-to-Edge Dashed Divider Line */}
                    <View
                      style={{
                        borderBottomWidth: 1,
                        borderColor: "#E5E7EB",
                        borderStyle: "dashed",
                        marginHorizontal: -spacing(12),
                        marginVertical: spacing(4),
                      }}
                    />
                  </>
                )}

                {/* Section 2: View Payment Offers Row */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleCouponsPress}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing(10),
                  }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#E5E7EB",
                      backgroundColor: "#FFFFFF",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <CreditCard size={20} color="#006FEE" />
                  </View>

                  <View style={{ flex: 1, gap: 1 }}>
                    <Text
                      style={{
                        fontFamily: "Poppins_600SemiBold",
                        fontSize: font(12.5),
                        color: colors.text,
                      }}
                    >
                      Apply coupon & save extra
                    </Text>
                    <Text
                      style={{
                        fontFamily: "Poppins_400Regular",
                        fontSize: font(10.5),
                        color: colors.textSecondary,
                      }}
                    >
                      View available coupons
                    </Text>
                  </View>

                  <ChevronRight size={18} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Bill Summary Ticket Card ── */}
            {cartTotal ? (
              <View
                style={[
                  styles.ticketCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {/* Internal Header */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 12,
                    paddingTop: 12,
                    paddingBottom: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                    marginBottom: 12,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      padding: 6,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.backgroundgray,
                    }}
                  >
                    <Receipt size={16} color={colors.textSecondary} />
                  </View>
                  <Text
                    style={{
                      fontFamily: "Poppins_600SemiBold",
                      fontSize: font(14),
                      color: colors.text,
                    }}
                  >
                    Bill Summary
                  </Text>
                </View>

                <View style={styles.cardContent}>
                  {/* Item Total */}
                  <View style={styles.summaryRow}>
                    <Text
                      style={{
                        fontFamily: "Poppins_500Medium",
                        fontSize: font(12.5),
                        color: colors.textSecondary,
                      }}
                    >
                      Item Total
                    </Text>
                    <Text
                      style={{
                        fontFamily: "Poppins_600SemiBold",
                        fontSize: font(12.5),
                        color: colors.text,
                      }}
                    >
                      {cleanPrice(
                        isB2BUser && orderSummary
                          ? orderSummary.base_amount
                          : cartTotal?.cart_amount,
                      )}
                    </Text>
                  </View>

                  {/* Promo Discount Row */}
                  {(isB2BUser && orderSummary
                    ? parseFloat(String(orderSummary.coupon_discount || 0))
                    : parseFloat(
                        String(cartTotal?.promo_discount_amount || 0),
                      )) > 0 && (
                    <View style={styles.summaryRow}>
                      <Text
                        style={{
                          fontFamily: "Poppins_500Medium",
                          fontSize: font(12.5),
                          color: colors.textSecondary,
                        }}
                      >
                        Promo Discount
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Poppins_700Bold",
                          fontSize: font(12.5),
                          color: "#10B981",
                        }}
                      >
                        -{" "}
                        {cleanPrice(
                          isB2BUser && orderSummary
                            ? orderSummary.coupon_discount
                            : cartTotal?.promo_discount_amount,
                        )}
                      </Text>
                    </View>
                  )}

                  {/* Bulk Buyer (B2B) Cart Discount Row */}
                  {(isB2BUser && orderSummary
                    ? parseFloat(String(orderSummary.b2b_discount || 0))
                    : parseFloat(
                        String(b2bCartDiscount?.discount_amount || 0),
                      )) > 0 && (
                    <View style={styles.summaryRow}>
                      <Text
                        style={{
                          fontFamily: "Poppins_500Medium",
                          fontSize: font(12.5),
                          color: "#10B981",
                        }}
                      >
                        Bulk Buyer Discount ({b2bCartDiscount?.discount_percent}
                        %)
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Poppins_700Bold",
                          fontSize: font(12.5),
                          color: "#10B981",
                        }}
                      >
                        -{" "}
                        {cleanPrice(
                          isB2BUser && orderSummary
                            ? orderSummary.b2b_discount
                            : b2bCartDiscount?.discount_amount,
                        )}
                      </Text>
                    </View>
                  )}

                  {/* Shipping Row: only once checkout has worked out a charge */}
                  {cartShippingAmount > 0 && (
                    <View style={styles.summaryRow}>
                      <Text
                        style={{
                          fontFamily: "Poppins_500Medium",
                          fontSize: font(12.5),
                          color: colors.textSecondary,
                        }}
                      >
                        Shipping
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Poppins_600SemiBold",
                          fontSize: font(12.5),
                          color: colors.text,
                        }}
                      >
                        + {cleanPrice(cartShippingAmount)}
                      </Text>
                    </View>
                  )}

                  {/* COD Charges Row */}
                  {parseFloat(String(cartTotal?.cod_charges || 0)) > 0 && (
                    <View style={styles.summaryRow}>
                      <Text
                        style={{
                          fontFamily: "Poppins_500Medium",
                          fontSize: font(12.5),
                          color: colors.textSecondary,
                        }}
                      >
                        COD Charges
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Poppins_700Bold",
                          fontSize: font(12.5),
                          color: "#EF4444",
                        }}
                      >
                        + {cleanPrice(cartTotal?.cod_charges)}
                      </Text>
                    </View>
                  )}

                  {/* GST Row */}
                  {/* cart_app.gst_amount arrives pre-formatted ("₹ 2,646.44"), so strip symbols before comparing */}
                  {(parseFloat(
                    String(
                      (isB2BUser && orderSummary
                        ? orderSummary.gst
                        : cartTotal?.gst_amount) || 0,
                    ).replace(/[^\d.]/g, ""),
                  ) || 0) > 0 && (
                    <View style={styles.summaryRow}>
                      <Text
                        style={{
                          fontFamily: "Poppins_500Medium",
                          fontSize: font(12.5),
                          color: colors.textSecondary,
                        }}
                      >
                        GST (Govt. Taxes)
                      </Text>
                      <Text
                        style={{
                          fontFamily: "Poppins_600SemiBold",
                          fontSize: font(12.5),
                          color: colors.text,
                        }}
                      >
                        +{" "}
                        {cleanPrice(
                          isB2BUser && orderSummary
                            ? orderSummary.gst
                            : cartTotal?.gst_amount,
                        )}
                      </Text>
                    </View>
                  )}
                </View>

                <WavyDivider color={colors.border} spacing={spacing} />

                <View
                  style={[
                    styles.cardContent,
                    { marginTop: 0, marginBottom: spacing(4) },
                  ]}
                >
                  <View style={styles.summaryRow}>
                    <View>
                      <Text
                        style={{
                          fontFamily: "Poppins_600SemiBold",
                          fontSize: font(14),
                          color: colors.text,
                        }}
                      >
                        Grand Total
                      </Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        style={{
                          fontFamily: "Poppins_700Bold",
                          fontSize: font(20),
                          color: colors.text,
                        }}
                      >
                        {cleanPrice(finalPayableAmount)}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}

            {/* ── Recently Viewed Products Box (Max 6 in a grid) ── */}
            <CartRecentlyViewed />
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={[styles.content, { backgroundColor: colors.backgroundgray }]}
          contentContainerStyle={{
            paddingTop: spacing(24),
            paddingBottom: insets.bottom + 40,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.emptyContainer}>
            <LottieView
              source={require("../../assets/lottieview/Empty Cart.json")}
              autoPlay
              loop
              style={{
                width: spacing(220),
                height: spacing(220),
                marginBottom: spacing(10),
              }}
            />
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.text, fontSize: font(20) },
              ]}
            >
              Your cart is empty
            </Text>
            <Text
              style={[
                styles.emptySubtitle,
                { color: colors.textSecondary, fontSize: font(14) },
              ]}
            >
              Looks like you haven&apos;t added anything to your cart yet.
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/(tabs)")}
              style={[styles.shopNowBtn, { backgroundColor: colors.primary }]}
              activeOpacity={0.8}
            >
              <Text style={[styles.shopNowText, { fontSize: font(15) }]}>
                Shop Now
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── Recently Viewed in Empty State ── */}
          <View
            style={{ paddingHorizontal: spacing(15), marginTop: spacing(20) }}
          >
            <CartRecentlyViewed />
          </View>
        </ScrollView>
      )}

      {items && items.length > 0 && (
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            paddingBottom: Math.max(insets.bottom),
          }}
        >
          {showCartOffer && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing(12),
                width: "100%",
                backgroundColor: `${colors.primary}12`,
                borderTopWidth: 1,
                borderBottomWidth: 1,
                borderColor: `${colors.primary}25`,
                paddingHorizontal: spacing(16),
                paddingVertical: spacing(10),
              }}
            >
              <BadgePercent size={24} color={colors.primary} />

              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: font(13),
                    color: colors.primary,
                    fontFamily: "Poppins_700Bold",
                  }}
                >
                  Save ₹{cartOfferDiscount.toFixed(2)} on your first app order
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: font(11),
                    color: colors.textSecondary,
                    fontFamily: "Poppins_400Regular",
                    marginTop: 1,
                  }}
                >
                  5% off items, applied automatically at checkout
                </Text>
              </View>
            </View>
          )}

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              padding: 16,
              paddingHorizontal: 20,
            }}
          >
            {/* LEFT: PRICE SECTION */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                scrollViewRef.current?.scrollToEnd({ animated: true })
              }
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  marginBottom: 2,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    color: "#888",
                    fontFamily: "Poppins_400Regular",
                  }}
                >
                  At checkout
                </Text>
                <Info size={16} color={colors.textSecondary} />
              </View>
              <View
                style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}
              >
                <Text
                  style={{
                    fontSize: 23,
                    fontWeight: "700",
                    color: colors.text,
                    fontFamily: "Poppins_700Bold",
                  }}
                >
                  {cleanPrice(
                    showCartOffer
                      ? Math.max(0, finalPayableAmount - cartOfferDiscount)
                      : finalPayableAmount,
                  )}
                </Text>
                {showCartOffer && (
                  <Text
                    style={{
                      fontSize: 15,
                      color: "#888",
                      textDecorationLine: "line-through",
                      fontFamily: "Poppins_400Regular",
                    }}
                  >
                    {cleanPrice(finalPayableAmount)}
                  </Text>
                )}
              </View>
            </TouchableOpacity>

            {/* RIGHT: BUTTON */}
            <TouchableOpacity
              onPress={handleContinue}
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 12,
                paddingHorizontal: 20,
                borderRadius: 15,
                alignItems: "center",
                justifyContent: "space-between",
                minWidth: 180,
                flexDirection: "row",
              }}
              activeOpacity={0.8}
            >
              <Text
                style={{
                  color: "#fff",
                  fontSize: 16,
                  fontWeight: "600",
                  fontFamily: "Poppins_500Medium",
                }}
              >
                Continue
              </Text>
              <MoveRight size={26} color={colors.background} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ConfirmationModal
        visible={removeModalVisible}
        onClose={() => {
          setRemoveModalVisible(false);
          setItemToRemove(null);
        }}
        onConfirm={confirmRemove}
        title="Remove Item"
        description={`Are you sure you want to remove "${itemToRemove?.name}" from your cart?`}
        confirmText="Remove"
        isLoading={isRemoving}
      />

      {/* ── Coupon Success Celebration Modal ── */}
      <Modal
        visible={showCouponSuccessModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCouponSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.couponModalContainer,
              { backgroundColor: colors.background },
            ]}
          >
            {/* Lottie Animation Wrapper */}
            <View style={styles.lottieWrapper}>
              <LottieView
                source={require("../../Coupons.json")}
                autoPlay
                loop={true}
                style={styles.successLottie}
              />
            </View>

            {/* Keep the text area stable while the refreshed cart resolves the applied coupon. */}
            {isCouponSuccessLoading ? (
              <View style={styles.couponTextSkeleton}>
                <View
                  style={[
                    styles.skeletonLine,
                    {
                      width: "88%",
                      backgroundColor: colors.backgroundSkeleton,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.skeletonLine,
                    {
                      width: "52%",
                      backgroundColor: colors.backgroundSkeleton,
                    },
                  ]}
                />
              </View>
            ) : (
              <>
                <Text
                  style={[
                    styles.couponSuccessTitle,
                    { color: colors.text, fontSize: font(18) },
                  ]}
                >
                  {appliedPromo?.title ||
                    `Get Upto ${cleanPrice(
                      appliedPromo?.discount_amount ||
                        cartTotal?.promo_discount_amount ||
                        50,
                    )} Cashback on your order`}
                </Text>
                <Text
                  style={[
                    styles.couponAppliedText,
                    { color: colors.textSecondary, fontSize: font(12.5) },
                  ]}
                >
                  {`"${successCouponCode.toUpperCase()} APPLIED"`}
                </Text>
              </>
            )}

            {/* Got It Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowCouponSuccessModal(false)}
              style={[
                styles.gotItButton,
                { borderColor: colors.primary || "#5f16e9" },
              ]}
            >
              <Text
                style={[
                  styles.gotItButtonText,
                  { color: colors.primary || "#5f16e9", fontSize: font(14) },
                ]}
              >
                Got it
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: "Poppins_600SemiBold",
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
    opacity: 0.7,
  },
  shopNowBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  shopNowText: {
    color: "#fff",
    fontFamily: "Poppins_600SemiBold",
  },
  ticketCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 0,
  },
  cardContent: {
    gap: 10,
    paddingHorizontal: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  couponModalContainer: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingBottom: 28,
    alignItems: "center",
  },
  lottieWrapper: {
    width: 250,
    height: 250,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -115,
    marginBottom: 16,
  },
  successLottie: {
    width: 320,
    height: 300,
  },
  couponSuccessTitle: {
    fontFamily: "Poppins_700Bold",
    textAlign: "center",
    lineHeight: 24,
    marginTop: -50,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  couponAppliedText: {
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
    letterSpacing: 0.5,
    marginBottom: 24,
  },
  couponTextSkeleton: {
    alignItems: "center",
    gap: 12,
    marginTop: -42,
    marginBottom: 24,
  },
  skeletonLine: {
    height: 16,
    borderRadius: 8,
    opacity: 0.55,
  },
  gotItButton: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  gotItButtonText: {
    fontFamily: "Poppins_600SemiBold",
  },
});
