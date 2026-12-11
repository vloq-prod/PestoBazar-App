import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addToCart,
  getCart,
  getCartCount,
  getQuickCart,
  removeCartItem,
} from "../api/cart.api";
import {
  AddToCartRequest,
  CartCountResponse,
  CartResponse,
  GetCartCountParams,
  GetQuickCartParams,
  QuickCartResponse,
  RemoveCartItemRequest,
} from "../types/cart.types";
import { useToast } from "../context/ToastContext";
import { getCartQuantity } from "../api/home.api";
import {
  GetCartQuantityParams,
  GetCartQuantityResponse,
} from "../types/home.types";
import { useCartStore } from "../store/cartStore";
import { useAppVisitorStore } from "../store/auth";
import { triggerHaptic } from "../utils/haptics";

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: async (payload: AddToCartRequest) => {
      triggerHaptic(35);
      const data = await addToCart(payload);
      if (data.status === 0 || (data as any).status === "0") {
        throw new Error(data.message || "Failed to update cart");
      }
      return data;
    },

    onError: async (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update cart";

      if (/invalid visitor/i.test(msg)) {
        await useAppVisitorStore.getState().resetVisitor();
        showToast("Session refreshed. Please tap add to cart again.", "info");
        return;
      }

      const isWarning =
        /stock|maximum|minimum|limit|allowed|only \d+|reach|moq/i.test(msg);
      showToast(msg, isWarning ? "warning" : "error");
    },

    onSuccess: (data, variables) => {
      if (variables.product_id !== undefined && variables.qty !== undefined) {
        useCartStore.getState().updateQuantity(variables.product_id, variables.qty);
      }

      queryClient.invalidateQueries({
        queryKey: ["cart"],
      });
      queryClient.invalidateQueries({
        queryKey: ["cart-count"],
      });
      queryClient.invalidateQueries({
        queryKey: ["quick-cart"],
      });
      queryClient.invalidateQueries({
        queryKey: ["cart-quantity"],
      });
    },
  });

  return {
    addToCart: mutation.mutate,
    addToCartAsync: mutation.mutateAsync,
    loading: mutation.isPending,
    data: mutation.data,
    error: mutation.error,
  };
};

interface UseCartParams {
  user_id?: number | string;
  visitor_id: string;
}

const cartQueryKey = (
  name: "cart" | "cart-count" | "quick-cart",
  { user_id, visitor_id }: Pick<AddToCartRequest, "user_id" | "visitor_id">,
) => [name, user_id && user_id !== "0" ? user_id : undefined, visitor_id ?? ""];

export const useCart = (params: UseCartParams) => {
  return useQuery<CartResponse>({
    queryKey: cartQueryKey("cart", params),

    queryFn: () => getCart(params),

    enabled: !!params.visitor_id || !!params.user_id,
  });
};

export const useCartCount = (params: GetCartCountParams) => {
  return useQuery<CartCountResponse>({
    queryKey: cartQueryKey("cart-count", params),

    queryFn: async () => {
      const response = await getCartCount(params);

      return response;
    },
    enabled: !!params.visitor_id || !!params.user_id,
  });
};

export const useQuickCart = (params: GetQuickCartParams) => {
  return useQuery<QuickCartResponse>({
    queryKey: cartQueryKey("quick-cart", params),
    queryFn: () => getQuickCart(params),
    enabled: !!params.visitor_id || !!params.user_id,
  });
};

export const useCartAction = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: async (payload: AddToCartRequest) => {
      triggerHaptic(35);
      const data = await addToCart(payload);
      if (String(data.status) === "0") {
        throw new Error(data.message || "Failed to update cart");
      }
      return data;
    },

    onMutate: async (variables) => {
      const cartKey = cartQueryKey("cart", variables);
      const cartCountKey = cartQueryKey("cart-count", variables);

      await queryClient.cancelQueries({ queryKey: cartKey });
      await queryClient.cancelQueries({ queryKey: cartCountKey });

      const previousCart = queryClient.getQueryData<CartResponse>(cartKey);
      const previousCartCount =
        queryClient.getQueryData<CartCountResponse>(cartCountKey);

      if (previousCart?.data?.cart_details) {
        const nextCartDetails = previousCart.data.cart_details
          .map((item) => {
            const matchesProduct =
              (item.variation_id || item.product_id) === variables.product_id;

            if (!matchesProduct) return item;

            return {
              ...item,
              qty: variables.qty,
              total_price: String(
                Number(item.price_per_piece || 0) * variables.qty,
              ),
            };
          })
          .filter((item) => item.qty > 0);

        const totalCartItemsCount = nextCartDetails.reduce(
          (sum, item) => sum + Number(item.qty || 0),
          0,
        );

        queryClient.setQueryData<CartResponse>(cartKey, {
          ...previousCart,
          data: {
            ...previousCart.data,
            cart: {
              ...previousCart.data.cart,
              cart_count: totalCartItemsCount,
            },
            ...(previousCart.data.cart_app
              ? {
                  cart_app: {
                    ...previousCart.data.cart_app,
                    cart_count: totalCartItemsCount,
                  },
                }
              : {}),
            cart_details: nextCartDetails,
          },
        });

        if (previousCartCount) {
          queryClient.setQueryData<CartCountResponse>(cartCountKey, {
            ...previousCartCount,
            data: totalCartItemsCount,
          });
        }
      }

      return { previousCart, previousCartCount, cartKey, cartCountKey };
    },

    onError: (error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(context.cartKey, context.previousCart);
      }

      if (context?.previousCartCount) {
        queryClient.setQueryData(
          context.cartCountKey,
          context.previousCartCount,
        );
      }

      showToast(error.message || "Failed to update cart", "error");
    },

    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: cartQueryKey("cart", variables),
        }),
        queryClient.invalidateQueries({
          queryKey: cartQueryKey("cart-count", variables),
        }),
        queryClient.invalidateQueries({
          queryKey: cartQueryKey("quick-cart", variables),
        }),
        queryClient.invalidateQueries({ queryKey: ["cart-quantity"] }),
      ]);
    },
  });

  return {
    updateCart: mutation.mutate,
    loading: mutation.isPending,
  };
};

export const useRemoveCartItem = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: RemoveCartItemRequest) => {
      const data = await removeCartItem(payload);
      if (data.status === 0) {
        throw new Error(data.message || "Failed to remove item");
      }
      return data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["cart"],
      });

      queryClient.invalidateQueries({
        queryKey: ["cart-count"],
      });

      queryClient.invalidateQueries({
        queryKey: ["quick-cart"],
      });

      queryClient.invalidateQueries({
        queryKey: ["cart-quantity"],
      });
    },

    onError: () => {
      // Toast notification removed
    },
  });
};

/**
 * Remove a product from the cart when all we know is its variation id
 * (product cards). The `/remove` endpoint needs the cart line's ids, so look
 * the line up in the cart first. Setting qty 0 through add-to-cart is rejected
 * by the API with "Minimum quantity allowed is 1".
 */
export const useRemoveProductFromCart = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { mutateAsync: removeLine, isPending } = useRemoveCartItem();

  const removeProduct = React.useCallback(
    async (variationId: number) => {
      const { userId, visitorId } = useAppVisitorStore.getState();
      const params = { user_id: userId ?? undefined, visitor_id: visitorId ?? "" };

      try {
        const cart = await queryClient.fetchQuery<CartResponse>({
          queryKey: cartQueryKey("cart", params),
          queryFn: () => getCart(params),
        });
        const line = cart?.data?.cart_details?.find(
          (it) => Number(it.variation_id) === Number(variationId),
        );
        if (!line) {
          // Already gone server-side; just clear the local count.
          useCartStore.getState().removeItem(variationId);
          return;
        }

        await removeLine({
          product_id: line.enc_product_id,
          qty: 0,
          user_id: userId ? String(userId) : "",
          visitor_id: visitorId || "",
          cart_id: String(
            cart.data.cart_app?.cart_id || cart.data.cart?.cart_id || line.cart_id || "",
          ),
          cart_detail_id: line.id,
        });
        useCartStore.getState().removeItem(variationId);
      } catch (error: any) {
        showToast(
          error?.response?.data?.message || error?.message || "Failed to remove item",
          "error",
        );
      }
    },
    [queryClient, removeLine, showToast],
  );

  return { removeProduct, removing: isPending };
};

export const useCartQuantity = ({
  visitor_id,
  user_id,
}: GetCartQuantityParams) => {
  const setCart = useCartStore((state) => state.setCart);

  return useQuery<GetCartQuantityResponse>({
    queryKey: ["cart-quantity", visitor_id, user_id],
    queryFn: async () => {
      const response = await getCartQuantity({ visitor_id, user_id });
      if (response?.status === 1 && Array.isArray(response.data)) {
        setCart(response.data);
      }
      return response;
    },
    enabled: Boolean(visitor_id || user_id),
  });
};

export const useCartQuantitySync = ({
  visitor_id,
  user_id,
}: GetCartQuantityParams) => {
  const { data } = useCartQuantity({ visitor_id, user_id });
  const setCart = useCartStore((state) => state.setCart);

  React.useEffect(() => {
    if (data?.status === 1 && Array.isArray(data.data)) {
      setCart(data.data);
    }
  }, [data, setCart]);
};

export const useProductQuantity = (productId: number | undefined) => {
  return useCartStore((state) =>
    productId ? (state.items[productId] ?? 0) : 0,
  );
};
