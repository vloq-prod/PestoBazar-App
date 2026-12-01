import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  CustomerAlsoBoughtParams,
  DeliveryParams,
  ProductDetailsParams,
  ReviewsResponse,
  SaveRecentlyViewedParams,
} from "../types/productdetails.types";
import {
  getCustomerAlsoBought,
  getEstimatedDelivery,
  getProductDetails,
  getProductReviews,
  getTaggedProducts,
  saveRecentlyViewed,
} from "../api/productdetails.api";
import { useAppVisitorStore } from "../store/auth";

export const useProductDetails = (params: ProductDetailsParams) => {
  return useQuery({
    queryKey: [
      "product-details",
      params.product_id,
      params.variation_id,
      params.product_slug,
      params.user_id,
    ],
    queryFn: () => getProductDetails(params),

    select: (res) => {
      const data = res?.data;

      const selectedVariation = data?.selected_variation;
      const selectedCombo = data?.selected_combo_variation || [];

      const pricingSource =
        selectedCombo?.length > 0
          ? selectedCombo[0]
          : selectedVariation || null;

      return {
        product: data?.product_master,
        images: data?.sorted_product_images || [],

        variation: selectedVariation,

        // 🔥 ADD THIS
        pricing: pricingSource,

        // reviews
        reviews: Object.values(data?.grouped_reviews || {}),

        variationmaster: data?.product_variation_master || [],
        selectedCombo,

        descriptions: data?.product_drop_description || [],

        importInfo: data?.import_info,
        unitPrice: data?.unit_selling_price,

        // B2B Pricing
        isB2bUser: (() => {
          const isB2b = data?.is_b2b_user === "Yes" || selectedVariation?.is_b2b_user === "Yes";
          console.log("🛍️ [PRODUCT DETAILS B2B STATUS]:", {
            isB2bUser: isB2b,
            api_is_b2b_user: data?.is_b2b_user,
            variation_is_b2b_user: selectedVariation?.is_b2b_user,
            b2bPriceInclusiveGst: data?.b2b_price_inclusive_gst ?? selectedVariation?.b2b_price_inclusive_gst ?? 0,
            b2bPriceExclusiveGst: data?.b2b_price_exclusive_gst ?? selectedVariation?.b2b_price_exclusive_gst ?? 0,
            gstPercent: data?.gst_percent ?? selectedVariation?.gst_percent ?? 0,
          });
          return isB2b;
        })(),
        b2bPriceInclusiveGst: data?.b2b_price_inclusive_gst ?? selectedVariation?.b2b_price_inclusive_gst ?? 0,
        b2bPriceExclusiveGst: data?.b2b_price_exclusive_gst ?? selectedVariation?.b2b_price_exclusive_gst ?? 0,
        gstPercent: data?.gst_percent ?? selectedVariation?.gst_percent ?? 0,
      };
    },
  });
};

type Params = {
  product_id: number;
};

export const useProductReviews = ({ product_id }: Params) => {
  const query = useInfiniteQuery<
    ReviewsResponse,
    Error,
    InfiniteData<ReviewsResponse>,
    [string, number],
    number
  >({
    queryKey: ["product-reviews", product_id],

    queryFn: ({ pageParam }) =>
      getProductReviews({
        product_id,
        page: pageParam,
      }),

    initialPageParam: 1,

    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.data?.pagination;

      return pagination?.has_more ? pagination.current_page + 1 : undefined;
    },
  });

  const reviews =
    query.data?.pages.flatMap((page) => page?.data?.grouped_reviews ?? []) ?? [];

  const mediaGallery =
    query.data?.pages[0]?.data?.media_gallery?.items ?? [];

  const ratingSummary =
    query.data?.pages[0]?.data?.rating_summary ?? null;

  return {
    reviews,
    mediaGallery,
    ratingSummary,
    loading: query.isLoading,
    fetchingMore: query.isFetchingNextPage,
    error: query.error,
    hasMore: query.hasNextPage,
    loadMore: query.fetchNextPage,
    refetch: query.refetch,
  };
};

export const useEstimatedDelivery = ({
  selected_variation_id,
  pincode,
}: DeliveryParams) => {
  const query = useQuery({
    queryKey: ["estimated-delivery", selected_variation_id, pincode],

    queryFn: () =>
      getEstimatedDelivery({
        selected_variation_id,
        pincode,
      }),

    enabled: !!selected_variation_id && !!pincode,
  });

  return {
    delivery: query.data?.data,

    loading: query.isLoading,
    error: query.data?.message,
    refetch: query.refetch,
  };
};

export const useCustomerAlsoBought = (params: CustomerAlsoBoughtParams) => {
  const { userId } = useAppVisitorStore((s) => s);
  const query = useQuery({
    queryKey: ["customer-also-bought", params.product_id, userId ?? "guest"],

    queryFn: () => getCustomerAlsoBought(params),

    enabled: !!params.product_id,

    select: (res) => res?.data?.customer_also_bought || [],
  });

  return {
    products: query.data || [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
};

// const { products, loading } = useCustomerAlsoBought({
//   product_id: productId,
// });

export const useSaveRecentlyViewed = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (payload: SaveRecentlyViewedParams) =>
      saveRecentlyViewed(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recently-viewed"] });
    },
  });

  return {
    saveRecentlyViewed: mutation.mutate,
    saveRecentlyViewedAsync: mutation.mutateAsync,

    loading: mutation.isPending,
    error: mutation.error,
    data: mutation.data,
  };
};

export const useTaggedProducts = (productId?: number) => {
  const numericId = Number(productId ?? 0);
  const { userId } = useAppVisitorStore((s) => s);
  const query = useQuery({
    queryKey: ["tagged-products", numericId, userId ?? "guest"],
    queryFn: () => getTaggedProducts(numericId),
    enabled: Number.isFinite(numericId) && numericId > 0,
    select: (res) => res?.data?.tagged_products ?? [],
  });

  return {
    products: query.data || [],
    loading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
};

