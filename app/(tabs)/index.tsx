// app/(tabs)/index.tsx

import React, {
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  View,
  StatusBar as RNStatusBar,
  Text,
  TouchableOpacity,
  FlatList,
  Platform,
  useWindowDimensions,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Vibration,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useIsFocused, useFocusEffect } from "@react-navigation/native";
import { useTheme } from "../../src/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bell, ShoppingCart } from "lucide-react-native";
import { router, useRouter } from "expo-router";
import { useResponsive } from "../../src/utils/useResponsive";
import { useCartCount } from "../../src/hooks/cartHooks";
import { useUnreadNotificationCount } from "../../src/hooks/useNotifications";
import { Feather } from "@expo/vector-icons";
import SlidingBanners from "../../src/components/home/SlidingBanners";
import HomeScreenSkeleton from "../../src/skeleton/HomeScreenSkeleton";
import HomeProduct from "../../src/components/home/HomeProduct";
import { PromoBannerModal } from "../../src/components/common/PromoBannerModal";
import CustomSections from "../../src/components/home/CustomSections";


import Animated, {
  useSharedValue,
  useAnimatedScrollHandler,
  withTiming,
  useAnimatedStyle,
  withDelay,
  interpolate,
  Extrapolation,
  runOnJS,
  Easing,
  FadeInDown,
  FadeOutUp,
} from "react-native-reanimated";

import HomeBottomCarousel from "../../src/components/home/HomeBottomCarousel";
import { useTabBarVisibility } from "../../src/context/TabBarVisibilityContext";
import Testimonial from "../../src/components/home/Testimonial";
import HomeUsp from "../../src/components/home/HomeUsp";
import Branches from "../../src/components/home/Branches";
import CategoryCardSection from "../../src/components/home/CategoryCardSection";
import AddToCartPreview from "../../src/components/cart/AddToCartPreview";
import PromoBanner, {
  getPromoBannerHeight,
  PROMO_WAVE_HEIGHT,
} from "../../src/components/home/PromoBanner";
import { triggerHaptic } from "../../src/utils/haptics";
import NoInternet from "../(stack)/nointernet";
import FeatureBanner from "../../src/components/home/FeatureBannerColumn";
import { BannerItem } from "../../src/types/home.types";
import Footer from "../../src/components/home/Footer";
import RecentlyViewProducts from "../../src/components/home/RecentlyViewProducts";
import OurServices from "../../src/components/home/OurServices";
import Diy from "../../src/components/diy/diy";
import PopUpBannerCarousel from "../../src/components/home/PopUpBannerCarousel";
import { useQueryClient } from "@tanstack/react-query";
import { useNetworkStatus } from "../../src/hooks/useNetworkHooks";
import { useAppVisitorStore } from "../../src/store/auth";
import { useDiyListing } from "../../src/hooks/diyHooks";
import {
  useCustomCategorySections,
  useCustomProductSections,
} from "../../src/hooks/customSection.hooks";

import {
  useHomeBanners,
  useHomeProduct,
  useDeals,
  useFeatured,
  useTestimonial,
  useUsp,
  useBranch,
  useRecentlyViewed,
  useCategory,
  useAppMainBanner,
  useAppHeaderBanner,
  useHomepageSectionSequence,
  useAllAppBanners,
  useAppPopUpBanner,
} from "../../src/hooks/homeHooks";
import { Image } from "expo-image";
import { SvgUri } from "react-native-svg";

const AnimatedExpoImage = Animated.createAnimatedComponent(Image);

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

type IconButtonProps = {
  icon: React.ReactNode;
  onPress?: () => void;
  badgeCount?: number;
};

const IconButton = ({ icon, onPress, badgeCount }: IconButtonProps) => {
  const { spacing } = useResponsive();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        width: spacing(38),
        height: spacing(38),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View>
        {icon}
        {badgeCount !== undefined && badgeCount > 0 && (
          <View
            style={{
              position: "absolute",
              right: -spacing(4),
              top: -spacing(4),
              backgroundColor: "#FF3B30",
              borderRadius: 8,
              minWidth: spacing(14),
              height: spacing(14),
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 2,
            }}
          >
            <Text
              style={{
                color: "#FFFFFF",
                fontSize: 8,
                fontWeight: "700",
                textAlign: "center",
              }}
            >
              {badgeCount}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const HomeNavbar: React.FC<{ name?: string; isLight?: boolean }> = React.memo(
  ({ name = "Guest", isLight = false }) => {
    const router = useRouter();
    const { font, spacing } = useResponsive();
    const { colors } = useTheme();

    const { userName, userId, visitorId, userAvatar } = useAppVisitorStore(
      (state) => state,
    );

    const { data: cartCountData } = useCartCount({
      user_id: userId ?? 0,
      visitor_id: visitorId || "",
    });

    const { data: unreadCountData } = useUnreadNotificationCount({
      user_id: userId || undefined,
      visitor_id: visitorId || undefined,
    });

    const cartCount = cartCountData?.data || 0;
    const unreadCount = unreadCountData?.data?.unread_count ?? 0;

    const ICON_SIZE = spacing(24);
    const textColor = isLight ? colors.text : colors.textInverse;
    const subtitleColor = isLight ? colors.textSecondary : colors.textInverse;

   ``

    return (
      <View className="flex-row justify-between items-center px-4 ">
        {/* LEFT */}
        <View className="flex-row items-center gap-3">
          <View>
            {!userId ? (
              <View>
                <Text
                  style={{
                    fontSize: font(15),
                    color: textColor,
                    fontFamily: "Poppins_700Bold",
                  }}
                >
                  Hii Guest 👋
                </Text>
                <View className="flex-row items-center gap-1">
                  <Text
                    style={{
                      fontSize: font(11),
                      color: subtitleColor,
                      fontFamily: "Poppins_400Regular",
                    }}
                  >
                    Welcome to Pestobazaar
                  </Text>
                </View>
              </View>
            ) : (
              <>
                <Text
                  style={{
                    fontSize: font(12),
                    color: subtitleColor,
                    fontFamily: "Poppins_400Regular",
                  }}
                >
                  Welcome back 👋
                </Text>

                <Text
                  style={{
                    fontSize: font(18),
                    color: textColor,
                    fontWeight: "700",
                    lineHeight: font(22),
                    fontFamily: "Poppins_700Bold",
                  }}
                >
                  {userName}
                </Text>
              </>
            )}
          </View>
        </View>

        {/* RIGHT */}
        <View className="flex-row items-center">
          <IconButton
            onPress={() => router.push("/(stack)/notifications")}
            icon={<Bell size={ICON_SIZE} color={textColor} />}
            badgeCount={unreadCount}
          />
          {/* <TouchableOpacity
            onPress={handleMoveToCart}
            style={{
              width: spacing(40),
              height: spacing(40),
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View>
              <ShoppingCart size={ICON_SIZE} color={textColor} />
              {cartCount > 0 && (
                <View
                  style={{
                    position: "absolute",
                    right: -spacing(6),
                    top: -spacing(5),
                    backgroundColor: "#FF3B30", // Bright red
                    borderRadius: 10,
                    minWidth: spacing(16),
                    height: spacing(16),
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 2,
                  }}
                >
                  <Text
                    style={{
                      color: "white",
                      fontSize: font(9),
                      fontWeight: "700",
                    }}
                  >
                    {cartCount}
                  </Text>
                </View>
              )}


            </View>
          </TouchableOpacity> */}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/(tabs)/profile")}
          >
            {userAvatar ? (
              <Image
                source={{ uri: userAvatar }}
                style={{
                  width: spacing(45),
                  height: spacing(45),
                  borderRadius: spacing(22),
                }}
              />
            ) : (
              <View
                style={{
                  width: spacing(45),
                  height: spacing(45),
                  borderRadius: spacing(22),
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="user" size={spacing(24)} color={textColor} />
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  },
);

// ─────────────────────────────────────────────
// SEARCH BAR COMPONENTS
// ─────────────────────────────────────────────

const SEARCH_HINTS = [
  "Rat Control",
  "Mosquito Control",
  "Termite Control",
  "Fly Control",
  "Ant Control",
  "Cockroach Control",
  "Lizard Control",
  "Bed Bugs Control",
  "Snake Control",
];

const CHAR_DELAY = 60;
const ERASE_DELAY = 40;
const PAUSE = 1200;

const FadeChar = ({ char, index, totalLength, phase }: any) => {
  const { font } = useResponsive();
  const { colors } = useTheme();
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (phase === "typing") {
      opacity.value = withDelay(
        index * CHAR_DELAY,
        withTiming(1, { duration: 200 }),
      );
    } else {
      const reverseIndex = totalLength - index - 1;
      opacity.value = withDelay(
        reverseIndex * ERASE_DELAY,
        withTiming(0, { duration: 150 }),
      );
    }
  }, [index, opacity, phase, totalLength]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text
      style={[
        {
          fontSize: font(12),
          color: colors.primary,
          fontWeight: "700",
        },
        animatedStyle,
      ]}
    >
      {char}
    </Animated.Text>
  );
};

const AppSearchBar = React.memo(({ onPress }: any) => {
  const { colors } = useTheme();
  const { font, spacing } = useResponsive();
  const router = useRouter();

  const [hintIndex, setHintIndex] = useState(0);
  const [phase, setPhase] = useState<"typing" | "erasing">("typing");

  const text = SEARCH_HINTS[hintIndex];
  const characters = text.split("");

  useEffect(() => {
    setPhase("typing");
  }, [hintIndex]);

  useEffect(() => {
    let t: any;
    if (phase === "typing") {
      t = setTimeout(
        () => {
          setPhase("erasing");
        },
        text.length * CHAR_DELAY + PAUSE,
      );
    } else {
      t = setTimeout(
        () => {
          setHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
        },
        text.length * ERASE_DELAY + 200,
      );
    }
    return () => clearTimeout(t);
  }, [phase, text]);

  const HEIGHT = spacing(42);

  return (
    <View
      className="flex-row items-center gap-3 "
      style={{ paddingHorizontal: 16 }}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => (onPress ? onPress() : router.push("/(stack)/shop"))}
        className="flex-1 flex-row items-center border"
        style={{
          height: HEIGHT,
          borderRadius: spacing(12),
          backgroundColor: colors.surface,
          borderColor: colors.border,
          paddingHorizontal: spacing(12),
        }}
      >
        <View
          style={{
            width: spacing(30),
            height: spacing(30),
            overflow: "hidden",
            justifyContent: "center",
          }}
        >
          <Image
            source={require("../../assets/pestoicon.png")}
            style={{
              width: "78%",
              height: "78%",
            }}
            contentFit="contain"
          />
        </View>

        <View className="flex-row items-center  py-3 flex-1 ml-2">
          <Text
            style={{
              fontSize: font(12),
              color: colors.textTertiary,
            }}
          >
            Search by{" "}
          </Text>

          <View className="flex-row">
            {characters.map((char, index) => (
              <FadeChar
                key={`${char}-${index}`}
                char={char}
                index={index}
                totalLength={characters.length}
                phase={phase}
              />
            ))}
          </View>
        </View>

        <Feather name="search" size={spacing(18)} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );
});

// ─────────────────────────────────────────────
// CATEGORY LIST COMPONENTS
// ─────────────────────────────────────────────

const formatCategoryName = (name: string) => {
  if (!name) return "";
  return name;
};

const formatCategoryDisplayName = (name: string) => {
  const formatted = formatCategoryName(name);
  if (/^agrochemicals$/i.test(formatted)) {
    return "Agro\nChemicals";
  }
  return formatted;
};

const SkeletonRow = () => {
  const { colors } = useTheme();
  const { spacing } = useResponsive();
  const { width } = useWindowDimensions();
  const H_PAD = spacing(10);
  const itemWidth = (width - H_PAD * 2) / 5;
  const IMAGE_SIZE = spacing(52);

  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        paddingHorizontal: H_PAD,
        marginTop: spacing(8),
      }}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <View
          key={index}
          style={{
            width: itemWidth,
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: IMAGE_SIZE,
              height: IMAGE_SIZE,
              borderRadius: spacing(12),
              backgroundColor: colors.backgroundSkeleton,
            }}
          />
          <View
            style={{
              width: itemWidth * 0.75,
              height: spacing(8),
              borderRadius: spacing(4),
              backgroundColor: colors.backgroundSkeleton,
              marginTop: spacing(6),
            }}
          />
        </View>
      ))}
    </View>
  );
};

const CategoryList: React.FC = React.memo(() => {
  const { categories, loading, error } = useCategory(0);
  const { colors } = useTheme();
  const { font, spacing } = useResponsive();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();

  const displayCategories = useMemo(
    () => (categories ? categories.slice(0, 5) : []),
    [categories],
  );

  const H_PAD = spacing(10);
  const itemWidth = (screenWidth - H_PAD * 2) / 5;
  const IMAGE_SIZE = spacing(52);

  if (error) {
    return (
      <View className="px-4 py-3">
        <Text style={{ color: colors.textTertiary, fontSize: font(12) }}>
          Unable to load categories.
        </Text>
      </View>
    );
  }

  if (loading) {
    return <SkeletonRow />;
  }

  if (!displayCategories.length) return null;

  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        paddingHorizontal: H_PAD,
        marginTop: spacing(8),
      }}
    >
      {displayCategories.map((item) => (
        <TouchableOpacity
          key={item.id.toString()}
          activeOpacity={0.75}
          style={{
            width: itemWidth,
            alignItems: "center",
          }}
          onPress={() =>
            router.push({
              pathname: "/(stack)/category/[slug]",
              params: {
                slug: item.id,
                name: item.category_name,
                image: item.category_image ?? "",
              },
            })
          }
        >
          <View
            style={{
              width: IMAGE_SIZE,
              height: IMAGE_SIZE,
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            {item.category_image ? (
              <>
                {/* Soft Spread Black Silhouette Layer */}
                <Image
                  source={{ uri: item.category_image }}
                  style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                    top: 3,
                    left: 0,
                    transform: [{ scale: 1.05 }],
                    opacity: 0.22,
                    tintColor: "#000000",
                  }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
                {/* Core Black Silhouette Drop Shadow Layer */}
                <Image
                  source={{ uri: item.category_image }}
                  style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                    top: 2,
                    left: 0,
                    opacity: 0.35,
                    tintColor: "#000000",
                  }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
                {/* Foreground Image */}
                <Image
                  source={{ uri: item.category_image }}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </>
            ) : (
              <Text
                style={{
                  fontSize: font(16),
                  fontFamily: "Poppins_600SemiBold",
                  color: colors.textInverse,
                  textShadowColor: "rgba(0, 0, 0, 0.6)",
                  textShadowOffset: { width: 0, height: 2 },
                  textShadowRadius: 4,
                }}
              >
                {item.category_name?.[0]?.toUpperCase() ?? "?"}
              </Text>
            )}
          </View>
          <Text
            numberOfLines={2}
            style={{
              fontSize: font(10),
              color: colors.textInverse,
              textAlign: "center",
              width: itemWidth,
              marginTop: spacing(4),
              lineHeight: font(14),
              fontFamily: "Poppins_500Medium",
            }}
          >
            {formatCategoryDisplayName(item.category_name)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
});

// ─────────────────────────────────────────────
// MEMOIZED COMPONENTS
// ────────────────────────────────────────c─────

const MemoSlidingBanners = React.memo(SlidingBanners);
const MemoPopUpBannerCarousel = React.memo(PopUpBannerCarousel);
const MemoCategoryCardSection = React.memo(CategoryCardSection);
const MemoHomeProduct = React.memo(HomeProduct);
const MemoCustomSections = React.memo(CustomSections);
const MemoFeatureBanner = React.memo(FeatureBanner);
const MemoRecentlyViewProducts = React.memo(RecentlyViewProducts);
const MemoHomeBottomCarousel = React.memo(HomeBottomCarousel);
const MemoTestimonial = React.memo(Testimonial);
const MemoHomeUsp = React.memo(HomeUsp);
const MemoOurServices = React.memo(OurServices);
const MemoDiy = React.memo(Diy);
const MemoBranches = React.memo(Branches);
const MemoFooter = React.memo(Footer);

const sectionKeyExtractor = (item: any) => item.id;
const SectionSeparator = () => <View style={{ height: 15 }} />;

const parseBannerRedirect = (redirect?: string | null) => {
  if (!redirect) return { app_redirect_key: "", app_redirect_value: "" };
  const clean = redirect.trim();
  if (clean.includes("/products/")) {
    const slug = clean.split("/products/").pop()?.split(/[?#\s]/)[0] ?? "";
    return { app_redirect_key: "products", app_redirect_value: slug };
  }
  if (clean.includes("/categories/")) {
    const slug = clean.split("/categories/").pop()?.split(/[?#\s]/)[0] ?? "";
    return { app_redirect_key: "categories", app_redirect_value: slug };
  }
  if (clean.includes("/brands/")) {
    const slug = clean.split("/brands/").pop()?.split(/[?#\s]/)[0] ?? "";
    return { app_redirect_key: "brands", app_redirect_value: slug };
  }
  if (clean.includes("/deals")) {
    return { app_redirect_key: "deals", app_redirect_value: "deals" };
  }
  if (clean.includes("/diy")) {
    return { app_redirect_key: "diy", app_redirect_value: "diy" };
  }
  if (clean.includes("/shop")) {
    return { app_redirect_key: "shop", app_redirect_value: "shop" };
  }
  return { app_redirect_key: "", app_redirect_value: clean };
};

const normalizeBanner = (b: any): BannerItem => {
  const cleanRedirect = (b.redirect || "").replace(/^Home-Bottom[\t\s]*/i, "").trim();
  const { app_redirect_key, app_redirect_value } = parseBannerRedirect(cleanRedirect);
  return {
    ...b,
    id: b.id,
    app_redirect_key,
    app_redirect_value,
    mobile_banner_url: b.mobile_banner_url || b.s3_image_url || b.s3_image_path || "",
    s3_image_url: b.s3_image_url || b.s3_image_path || b.mobile_banner_url || "",
    s3_image_path: b.s3_image_path || b.s3_image_url || b.mobile_banner_url || "",
    desktop_banner_url: b.desktop_banner_url || "",
  };
};

const getBannerKey = (banner: any, fallbackIndex?: number): string => {
  if (!banner) return fallbackIndex != null ? `idx:${fallbackIndex}` : "";
  if (banner.id != null) return `id:${banner.id}`;
  if (banner.banner_id != null) return `bid:${banner.banner_id}`;
  const img =
    banner.s3_image_url ||
    banner.mobile_banner_url ||
    banner.s3_image_path ||
    banner.desktop_banner_url ||
    "";
  if (img) return `img:${String(img).trim().toLowerCase()}`;
  return fallbackIndex != null ? `idx:${fallbackIndex}` : "";
};

const dedupeBanners = <T,>(list: T[]): T[] => {
  if (!Array.isArray(list) || list.length <= 1) return list || [];
  const seen = new Set<string>();
  return list.filter((item, idx) => {
    const key = getBannerKey(item, idx);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export default function HomeScreen() {
  const [promoVisible, setPromoVisible] = useState(true);
  const queryClient = useQueryClient();
  const isConnected = useNetworkStatus();
  const insets = useSafeAreaInsets();
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const userId = useAppVisitorStore((state) => state.userId);
  const visitorId = useAppVisitorStore((state) => state.visitorId);

  const HEADER_BANNER_HEIGHT = Math.round(SCREEN_WIDTH * (375 / 1253));

  useEffect(() => {
    console.log("user_id:", userId, "visitor_id:", visitorId);
    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: ["custom-product-sections"] });
      queryClient.invalidateQueries({ queryKey: ["custom-category-sections"] });
      queryClient.invalidateQueries({ queryKey: ["home-products"] });
      queryClient.invalidateQueries({ queryKey: ["deals-of-the-day"] });
      queryClient.invalidateQueries({ queryKey: ["featured-products"] });
      queryClient.invalidateQueries({ queryKey: ["diy-listing"] });
      queryClient.invalidateQueries({ queryKey: ["recently-viewed"] });
      queryClient.invalidateQueries({
        queryKey: ["homepage-section-sequence"],
      });
      queryClient.invalidateQueries({ queryKey: ["all-app-banners"] });
    }
  }, [userId, visitorId, queryClient]);
  const { colors } = useTheme();
  const { spacing } = useResponsive();

  const scrollY = useSharedValue(0);

  const headerStyle = useAnimatedStyle(() => {
    const shadowOpacity = interpolate(
      scrollY.value,
      [0, 40],
      [0, 0.25],
      Extrapolation.CLAMP,
    );
    const elevation = interpolate(
      scrollY.value,
      [0, 40],
      [0, 8],
      Extrapolation.CLAMP,
    );

    const translateY =
      scrollY.value < 0
        ? -scrollY.value
        : interpolate(
            scrollY.value,
            [0, 80],
            [0, -62],
            Extrapolation.CLAMP,
          );

    return {
      transform: [
        {
          translateY,
        },
      ],
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity,
      shadowRadius: 8,
      elevation,
    };
  });

  const navbarOpacityStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(scrollY.value, [0, 40], [1, 0], Extrapolation.CLAMP),
    };
  });

  const { slidingbanners, featureBanners, homeBottomBanners, loading: isHomeBannersLoading } =
    useHomeBanners();
  console.log("slidingbanners", slidingbanners);
  const { banners: mainBanners } = useAppMainBanner();
  const { banners: headerBanners, loading: isHeaderBannersLoading } = useAppHeaderBanner();
  const { sections: homeProducts, loading: isHomeProductsLoading } = useHomeProduct(userId);
  useDeals(userId);
  useFeatured(userId);
  const { testimonials } = useTestimonial();
  const { uspList } = useUsp();
  const { branches } = useBranch();
  const { recentlyViewed } = useRecentlyViewed(visitorId || "", userId || "");
  const { products: diyProducts } = useDiyListing({}, userId);
  const { sequence: sectionSequence, loading: isSequenceLoading } = useHomepageSectionSequence();
  const {
    data: customCategorySectionsRes,
    isLoading: isCustomCategoryLoading,
  } = useCustomCategorySections(userId);
  const {
    data: customProductSectionsRes,
    isLoading: isCustomProductLoading,
  } = useCustomProductSections(userId);
  const {
    banners: allAppBanners,
    slidingBanners: rawSliding,
    featuredBanners: rawFeatured,
    homeBottomBanners: rawBottom,
    loading: isAllBannersLoading,
  } = useAllAppBanners();
  const { activeBanners, popupImages } = useAppPopUpBanner();

  // 1. Sliding Banners (Home-Sliding), sorted by sequence from /app-api/v1/app-banners
  const slidingBannersFromApp = useMemo(() => {
    if (rawSliding?.length) return dedupeBanners(rawSliding.map(normalizeBanner));
    if (!allAppBanners?.length) return dedupeBanners(slidingbanners || []);
    const filtered = allAppBanners
      .filter((b: any) => {
        const type = (b.banner_type || "").trim().toLowerCase();
        return type === "home-sliding" || type === "home_sliding";
      })
      .sort((a: any, b: any) => (a.sequence ?? 0) - (b.sequence ?? 0));
    return filtered.length > 0
      ? dedupeBanners(filtered.map(normalizeBanner))
      : dedupeBanners(slidingbanners || []);
  }, [rawSliding, allAppBanners, slidingbanners]);

  // 2. Featured Banners (Featured-Banner), sorted by sequence from /app-api/v1/app-banners
  const featureBannersFromApp = useMemo(() => {
    if (rawFeatured?.length) return dedupeBanners(rawFeatured.map(normalizeBanner));
    if (!allAppBanners?.length) return dedupeBanners(featureBanners || []);
    const filtered = allAppBanners
      .filter((b: any) => {
        const type = (b.banner_type || "").trim().toLowerCase();
        return type === "featured-banner" || type === "featured_banner";
      })
      .sort((a: any, b: any) => (a.sequence ?? 0) - (b.sequence ?? 0));
    return filtered.length > 0
      ? dedupeBanners(filtered.map(normalizeBanner))
      : dedupeBanners(featureBanners || []);
  }, [rawFeatured, allAppBanners, featureBanners]);

  // 3. Home Bottom Banners (Home-Bottom), sorted by sequence from /app-api/v1/app-banners
  const homeBottomBannersFromApp = useMemo(() => {
    if (rawBottom?.length) return dedupeBanners(rawBottom.map(normalizeBanner));
    if (allAppBanners && allAppBanners.length > 0) {
      const filtered = allAppBanners
        .filter((b: any) => {
          const type = (b.banner_type || "").trim().toLowerCase();
          const redirect = (b.redirect || "").trim().toLowerCase();
          return (
            type === "home-bottom" ||
            type === "home_bottom" ||
            redirect.includes("home-bottom")
          );
        })
        .sort((a: any, b: any) => (a.sequence ?? 0) - (b.sequence ?? 0));
      if (filtered.length > 0) {
        return dedupeBanners(filtered.map(normalizeBanner));
      }
    }
    const fallback = Array.isArray(homeBottomBanners)
      ? homeBottomBanners
      : homeBottomBanners
        ? [homeBottomBanners]
        : [];
    return dedupeBanners(fallback);
  }, [rawBottom, allAppBanners, homeBottomBanners]);

  const promoHeight = useSharedValue(0);
  const [isPromoVisible, setIsPromoVisible] = useState(false);

  const statusBarHeight =
    Platform.OS === "android"
      ? (RNStatusBar.currentHeight ?? insets.top ?? 24)
      : insets.top;
  const promoTotalHeight = getPromoBannerHeight(statusBarHeight);

  const isFocused = useIsFocused();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["recently-viewed"] });
      queryClient.invalidateQueries({ queryKey: ["homepage-section-sequence"] });
      queryClient.invalidateQueries({ queryKey: ["all-app-banners"] });
      queryClient.invalidateQueries({ queryKey: ["app-pop-up-banner"] });
      RNStatusBar.setBarStyle(isPromoVisible ? "dark-content" : "light-content", true);
      if (Platform.OS === "android") {
        RNStatusBar.setBackgroundColor("transparent", true);
        RNStatusBar.setTranslucent(true);
      }
    }, [isPromoVisible, queryClient]),
  );

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    try {
      if (Platform.OS === "android") {
        Vibration.vibrate(40);
      }
    } catch {
      // Ignore vibration error on unsupported platforms
    }
    setRefreshing(true);
    try {
      // Phase 1: Critical above-the-fold data first
      await Promise.allSettled([
        queryClient.refetchQueries({ queryKey: ["homepage-section-sequence"] }),
        queryClient.refetchQueries({ queryKey: ["all-app-banners"] }),
        queryClient.refetchQueries({ queryKey: ["custom-category-sections"] }),
        queryClient.refetchQueries({ queryKey: ["custom-product-sections"] }),
        queryClient.refetchQueries({ queryKey: ["cart-count"] }),
      ]);

      // Phase 2: Staggered below-the-fold sections so server isn't hit with 20+ parallel DB connections
      setTimeout(() => {
        Promise.allSettled([
          queryClient.refetchQueries({ queryKey: ["diy-listing"] }),
          queryClient.refetchQueries({ queryKey: ["deals-of-the-day"] }),
          queryClient.refetchQueries({ queryKey: ["featured-products"] }),
          queryClient.refetchQueries({ queryKey: ["recently-viewed"] }),
        ]);
      }, 600);
    } catch (error) {
      console.warn("Home screen refresh error:", error);
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);

  const rawMainBannerUri =
    mainBanners?.[0]?.s3_image_url ||
    mainBanners?.[0]?.mobile_banner_url ||
    mainBanners?.[0]?.desktop_banner_url ||
    mainBanners?.[0]?.s3_image_path ||
    "";

  const rawHeaderBannerUri =
    headerBanners?.[0]?.s3_image_url ||
    headerBanners?.[0]?.mobile_banner_url ||
    headerBanners?.[0]?.desktop_banner_url ||
    headerBanners?.[0]?.s3_image_path ||
    "";

  // Retain last known valid URLs so returning to screen or re-rendering never loses images
  const [persistedMainBannerUri, setPersistedMainBannerUri] = useState("");
  const [persistedHeaderBannerUri, setPersistedHeaderBannerUri] = useState("");

  useEffect(() => {
    if (rawMainBannerUri && rawMainBannerUri !== persistedMainBannerUri) {
      setPersistedMainBannerUri(rawMainBannerUri);
      Image.prefetch(rawMainBannerUri);
    }
  }, [rawMainBannerUri, persistedMainBannerUri]);

  useEffect(() => {
    if (rawHeaderBannerUri && rawHeaderBannerUri !== persistedHeaderBannerUri) {
      setPersistedHeaderBannerUri(rawHeaderBannerUri);
      Image.prefetch(rawHeaderBannerUri);
    }
  }, [rawHeaderBannerUri, persistedHeaderBannerUri]);

  const mainBannerImageUri = rawMainBannerUri || persistedMainBannerUri;
  const headerBannerImageUri = rawHeaderBannerUri || persistedHeaderBannerUri;

  const mainBannerSource = useMemo(
    () => (mainBannerImageUri ? { uri: mainBannerImageUri } : null),
    [mainBannerImageUri],
  );

  const headerBannerSource = useMemo(
    () => (headerBannerImageUri ? { uri: headerBannerImageUri } : null),
    [headerBannerImageUri],
  );

  // Show promo banner smoothly after 1 second
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPromoVisible(true);
      promoHeight.value = withTiming(promoTotalHeight, { duration: 800 });
    }, 1000);
    return () => clearTimeout(timer);
  }, [promoTotalHeight]);

  // Smoothly hide promo banner after 6 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (promoHeight.value > 0) {
        setIsPromoVisible(false);
        promoHeight.value = withTiming(0, { duration: 1000 });
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, []);

  const lastScrollY = useSharedValue(0);
  const fabVisible = useSharedValue(1);
  const tabBarVisibility = useTabBarVisibility();

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      scrollY.value = currentY;

      // Hide promo banner as soon as user scrolls
      if (currentY > 5 && promoHeight.value > 0) {
        promoHeight.value = withTiming(0, { duration: 300 });
        runOnJS(setIsPromoVisible)(false);
      }

      const diff = currentY - lastScrollY.value;

      // Up scroll (scrolling down the list): smoothly hide TabBar & FAB
      if (diff > 6 && currentY > 60) {
        if (tabBarVisibility?.tabBarVisible && tabBarVisibility.tabBarVisible.value !== 0) {
          tabBarVisibility.tabBarVisible.value = withTiming(0, {
            duration: 250,
            easing: Easing.out(Easing.quad),
          });
        }
        fabVisible.value = withTiming(0, { duration: 200 });
      }
      // Down scroll (scrolling up towards top) or near top: smoothly show TabBar & FAB
      else if (diff < -6 || currentY <= 20) {
        if (tabBarVisibility?.tabBarVisible && tabBarVisibility.tabBarVisible.value !== 1) {
          tabBarVisibility.tabBarVisible.value = withTiming(1, {
            duration: 250,
            easing: Easing.out(Easing.quad),
          });
        }
        fabVisible.value = withTiming(1, { duration: 200 });
      }
      lastScrollY.value = currentY;
    },
  });

  // ─────────────────────────────────────────────
  // HEADER HEIGHTS
  // ─────────────────────────────────────────────

  const NAVBAR_HEIGHT = spacing(44);
  const SEARCH_HEIGHT = spacing(42);
  const CATEGORY_HEIGHT = spacing(88);
  const CATEGORY_MARGIN_TOP = spacing(8);
  const TOP_PADDING = Platform.OS === "android" ? spacing(10) : 0;
  const BOTTOM_PADDING = spacing(5);
  const GAP = spacing(10);

  const HEADER_HEIGHT_BASE = Math.round(
    insets.top +
      TOP_PADDING +
      NAVBAR_HEIGHT +
      GAP +
      SEARCH_HEIGHT +
      GAP +
      CATEGORY_MARGIN_TOP +
      CATEGORY_HEIGHT +
      BOTTOM_PADDING,
  );

  const animatedHeaderContainerStyle = useAnimatedStyle(() => {
    return {
      height: HEADER_HEIGHT_BASE + promoHeight.value,
    };
  });

  const promoAnimatedStyle = useAnimatedStyle(() => {
    return {
      position: "relative", // Now sits inside header naturally at top
      height: promoHeight.value,
      overflow: "hidden",
      justifyContent: "flex-end", // Aligns content to bottom so the wave slides down first
      zIndex: 10, // above heroImage
    };
  });

  // ─────────────────────────────────────────────
  // SECTIONS
  // ─────────────────────────────────────────────

  const sections = useMemo(() => {
    const customCategorySections = customCategorySectionsRes?.data || [];
    const customProductSections = customProductSectionsRes?.data || [];
    const isCustomSectionsLoading =
      isCustomCategoryLoading || isCustomProductLoading;

    const hasRenderableCustomSection = (targetId?: number | null) => {
      if (targetId !== undefined && targetId !== null) {
        const hasMatch =
          customCategorySections.some(
            (s) =>
              s.section_id === targetId &&
              Array.isArray(s.categories) &&
              s.categories.length > 0,
          ) ||
          customProductSections.some(
            (s) =>
              s.section_id === targetId &&
              Array.isArray(s.products) &&
              s.products.length > 0,
          );
        return hasMatch || isCustomSectionsLoading;
      }

      return (
        isCustomSectionsLoading ||
        customCategorySections.some(
          (s) => Array.isArray(s.categories) && s.categories.length > 0,
        ) ||
        customProductSections.some(
          (s) => Array.isArray(s.products) && s.products.length > 0,
        )
      );
    };

    const hasHomeProducts =
      isHomeProductsLoading ||
      (Array.isArray(homeProducts) &&
        homeProducts.some((s: any) => s.products && s.products.length > 0));

    // Default fallback sections (used if sequence API hasn't loaded or is offline)
    const defaultSections = [
      { id: "sliding_banners", type: "sliding_banners", data: slidingBannersFromApp },
      ...(activeBanners && activeBanners.length > 0
        ? activeBanners.map((banner) => ({
            id: `popup_banner_carousel_${banner.id}`,
            type: "popup_banner_carousel",
            data: banner.popup_images,
          }))
        : []),
      ...(hasRenderableCustomSection()
        ? [{ id: "custom_sections", type: "custom_section" }]
        : []),
      ...(featureBannersFromApp?.[0]
        ? [
            {
              id: "feature_banner_0",
              type: "featured_banner",
              data: featureBannersFromApp[0],
            },
          ]
        : []),
      ...(diyProducts && diyProducts.length > 0
        ? [{ id: "diy", type: "diy", data: diyProducts }]
        : []),
      ...(featureBannersFromApp?.[1]
        ? [
            {
              id: "feature_banner_1",
              type: "featured_banner",
              data: featureBannersFromApp[1],
            },
          ]
        : []),
      ...(recentlyViewed && recentlyViewed.length > 0
        ? [{ id: "recently_viewed", type: "recently_viewed", data: recentlyViewed }]
        : []),
      ...(homeBottomBannersFromApp && homeBottomBannersFromApp.length > 0
        ? homeBottomBannersFromApp.map((banner: any, idx: number) => ({
            id: `home_bottom_banner_${banner.id ?? idx}`,
            type: "home_bottom_carousel",
            data: banner,
          }))
        : []),
      ...(testimonials && testimonials.length > 0
        ? [{ id: "testimonial", type: "testimonial", data: testimonials }]
        : []),
      ...(uspList && uspList.length > 0
        ? [{ id: "home_usp", type: "home_usp", data: uspList }]
        : []),
      { id: "our_services", type: "our_services" },
      ...(branches && branches.length > 0
        ? [{ id: "branches", type: "branches", data: branches }]
        : []),
      { id: "footer", type: "footer" },
    ];

    if (!sectionSequence || sectionSequence.length === 0) {
      return defaultSections;
    }

    // Filter enabled items with non-empty tags and sort ascending by sequence
    const activeItems = sectionSequence
      .filter(
        (item) =>
          (Number(item.is_enabled) === 1 || (item.is_enabled as any) === true) &&
          item.section_tag?.trim(),
      )
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));

    if (activeItems.length === 0) {
      return defaultSections;
    }

    const dynamicSections: Array<{
      id: string;
      type: string;
      data?: any;
      customSectionId?: number | null;
    }> = [];

    const findBannerById = (bannerId: number | null) => {
      if (!bannerId) return null;
      const raw = allAppBanners?.find((b: any) => b.id === bannerId || b.banner_id === bannerId);
      if (!raw) return null;
      return normalizeBanner(raw);
    };

    const collectReservedBannerIds = (tags: string[]) =>
      new Set<number>(
        activeItems
          .filter(
            (it) =>
              tags.includes(it.section_tag?.trim().toLowerCase() ?? "") &&
              it.banner_id != null,
          )
          .map((it) => Number(it.banner_id)),
      );

    const reservedFeaturedBannerIds = collectReservedBannerIds([
      "featured_banner",
      "featured_banners",
      "feature_banner",
      "feature_banners",
      "featured-banner",
    ]);
    const reservedHomeBottomBannerIds = collectReservedBannerIds([
      "home_bottom_banner",
      "home_bottom_carousel",
    ]);
    const reservedPopupBannerIds = collectReservedBannerIds([
      "popup_banner",
      "popup_banners",
      "pop_up_banner",
      "pop_up_banners",
      "app_popup_banner",
      "app_popup_banners",
      "app_pop_up_banner",
      "app_pop_up_banners",
    ]);

    const usedFeaturedKeys = new Set<string>();
    const usedHomeBottomKeys = new Set<string>();
    const usedPopupKeys = new Set<string>();
    let hasRenderedMainBanner = false;

    const pickUnusedBanner = <T extends { id?: any; banner_id?: any }>(
      list: T[],
      targetBannerId: number | null | undefined,
      usedKeys: Set<string>,
      reservedIds: Set<number>,
      alsoLookupAllAppBanners = true,
    ): { banner: T; key: string } | null => {
      if (targetBannerId != null) {
        const targetIdStr = String(targetBannerId);
        const candidate =
          list.find(
            (b) =>
              (b.id != null && String(b.id) === targetIdStr) ||
              (b.banner_id != null && String(b.banner_id) === targetIdStr),
          ) ||
          (alsoLookupAllAppBanners
            ? (findBannerById(targetBannerId) as unknown as T | null)
            : null);

        if (candidate) {
          const candidateKey = getBannerKey(candidate);
          if (!candidateKey || usedKeys.has(candidateKey)) {
            return null;
          }
          return { banner: candidate, key: candidateKey };
        }
      }

      const hasIds = list.some((b) => b.id != null || b.banner_id != null);

      for (let i = 0; i < list.length; i++) {
        const banner = list[i];
        const bId = banner.id ?? banner.banner_id;
        if (
          hasIds &&
          bId != null &&
          reservedIds.has(Number(bId)) &&
          Number(bId) !== Number(targetBannerId)
        ) {
          continue;
        }
        const key = getBannerKey(banner, i);
        if (key && !usedKeys.has(key)) {
          return { banner, key };
        }
      }

      return null;
    };

    for (const item of activeItems) {
      const tag = item.section_tag.trim().toLowerCase();

      switch (tag) {
        case "main_banner":
        case "sliding_banners":
          if (!hasRenderedMainBanner) {
            hasRenderedMainBanner = true;
            dynamicSections.push({
              id: `main_banner_${item.id}`,
              type: "sliding_banners",
              data: slidingBannersFromApp,
            });
          }
          break;

        case "popup_banner":
        case "popup_banners":
        case "pop_up_banner":
        case "pop_up_banners":
        case "app_popup_banner":
        case "app_popup_banners":
        case "app_pop_up_banner":
        case "app_pop_up_banners": {
          const picked = pickUnusedBanner(
            activeBanners || [],
            item.banner_id,
            usedPopupKeys,
            reservedPopupBannerIds,
            false,
          );

          if (picked && picked.banner.popup_images?.length > 0) {
            usedPopupKeys.add(picked.key);
            dynamicSections.push({
              id: `popup_banner_${item.id}_${picked.key}`,
              type: "popup_banner_carousel",
              data: picked.banner.popup_images,
            });
          }
          break;
        }

        case "diy_products":
        case "diy":
          if (diyProducts && diyProducts.length > 0) {
            dynamicSections.push({
              id: `diy_${item.id}`,
              type: "diy",
              data: diyProducts,
            });
          }
          break;

        case "testimonials":
        case "testimonial":
          if (testimonials && testimonials.length > 0) {
            dynamicSections.push({
              id: `testimonial_${item.id}`,
              type: "testimonial",
              data: testimonials,
            });
          }
          break;

        case "featured_banner":
        case "featured_banners":
        case "feature_banner":
        case "feature_banners":
        case "featured-banner": {
          const picked = pickUnusedBanner(
            featureBannersFromApp || [],
            item.banner_id,
            usedFeaturedKeys,
            reservedFeaturedBannerIds,
          );

          if (picked) {
            usedFeaturedKeys.add(picked.key);
            dynamicSections.push({
              id: `featured_banner_${item.id}_${picked.key}`,
              type: "featured_banner",
              data: picked.banner,
            });
          }
          break;
        }

        case "home_bottom_banner":
        case "home_bottom_carousel": {
          const picked = pickUnusedBanner(
            homeBottomBannersFromApp || [],
            item.banner_id,
            usedHomeBottomKeys,
            reservedHomeBottomBannerIds,
          );

          if (picked) {
            usedHomeBottomKeys.add(picked.key);
            dynamicSections.push({
              id: `home_bottom_${item.id}_${picked.key}`,
              type: "home_bottom_carousel",
              data: picked.banner,
            });
          }

          // If this is the last home_bottom slot in sequence, also append any remaining unused bottom banners
          const currentIndex = activeItems.indexOf(item);
          const remainingTags = activeItems
            .slice(currentIndex + 1)
            .filter((it) => {
              const t = it.section_tag?.trim().toLowerCase();
              return t === "home_bottom_banner" || t === "home_bottom_carousel";
            }).length;

          if (remainingTags === 0) {
            while (true) {
              const extra = pickUnusedBanner(
                homeBottomBannersFromApp || [],
                null,
                usedHomeBottomKeys,
                reservedHomeBottomBannerIds,
                false,
              );
              if (!extra) break;
              usedHomeBottomKeys.add(extra.key);
              dynamicSections.push({
                id: `home_bottom_${item.id}_${extra.key}`,
                type: "home_bottom_carousel",
                data: extra.banner,
              });
            }
          }
          break;
        }

        case "custom_section":
        case "custom_sections":
          if (hasRenderableCustomSection(item.custom_section_id)) {
            dynamicSections.push({
              id: `custom_sec_${item.id}_${item.custom_section_id ?? "all"}`,
              type: "custom_section",
              customSectionId: item.custom_section_id,
            });
          }
          break;

        case "home_usp":
        case "usp":
          if (uspList && uspList.length > 0) {
            dynamicSections.push({
              id: `home_usp_${item.id}`,
              type: "home_usp",
              data: uspList,
            });
          }
          break;

        case "recently_view":
        case "recently_viewed":
          if (recentlyViewed && recentlyViewed.length > 0) {
            dynamicSections.push({
              id: `recently_view_${item.id}`,
              type: "recently_viewed",
              data: recentlyViewed,
            });
          }
          break;

        case "our_services":
        case "services":
          dynamicSections.push({
            id: `our_services_${item.id}`,
            type: "our_services",
          });
          break;

        case "branches":
        case "branch":
          if (branches && branches.length > 0) {
            dynamicSections.push({
              id: `branches_${item.id}`,
              type: "branches",
              data: branches,
            });
          }
          break;

        case "footer":
          dynamicSections.push({
            id: `footer_${item.id}`,
            type: "footer",
          });
          break;

        case "home_product":
        case "home_products":
          if (hasHomeProducts) {
            dynamicSections.push({
              id: `home_products_${item.id}`,
              type: "home_product",
              data: homeProducts,
            });
          }
          break;

        case "category_card_section":
          if (
            isCustomCategoryLoading ||
            customCategorySections.some(
              (s) => Array.isArray(s.categories) && s.categories.length > 0,
            )
          ) {
            dynamicSections.push({
              id: `category_card_section_${item.id}`,
              type: "category_card_section",
            });
          }
          break;
      }
    }

    // Safety fallback: Ensure any remaining unused featured banners are shown unless explicitly disabled
    const isFeaturedExplicitlyDisabled = sectionSequence.some((it) => {
      const t = it.section_tag?.trim().toLowerCase() ?? "";
      return (
        (t === "featured_banner" ||
          t === "featured_banners" ||
          t === "feature_banner" ||
          t === "feature_banners" ||
          t === "featured-banner") &&
        Number(it.is_enabled) === 0
      );
    });
    if (!isFeaturedExplicitlyDisabled) {
      for (let i = 0; i < featureBannersFromApp.length; i++) {
        const banner = featureBannersFromApp[i];
        const bKey = getBannerKey(banner, i);
        if (!bKey || usedFeaturedKeys.has(bKey)) continue;
        usedFeaturedKeys.add(bKey);
        const footerIndex = dynamicSections.findIndex((s) => s.type === "footer");
        const sectionObj = {
          id: `featured_banner_remaining_${bKey}`,
          type: "featured_banner",
          data: banner,
        };
        if (footerIndex !== -1) {
          dynamicSections.splice(footerIndex, 0, sectionObj);
        } else {
          dynamicSections.push(sectionObj);
        }
      }
    }

    // Safety fallback: Ensure any remaining unused home bottom banners are shown before footer
    for (let i = 0; i < homeBottomBannersFromApp.length; i++) {
      const banner = homeBottomBannersFromApp[i];
      const bKey = getBannerKey(banner, i);
      if (!bKey || usedHomeBottomKeys.has(bKey)) continue;
      usedHomeBottomKeys.add(bKey);
      const footerIndex = dynamicSections.findIndex((s) => s.type === "footer");
      const sectionObj = {
        id: `home_bottom_remaining_${bKey}`,
        type: "home_bottom_carousel",
        data: banner,
      };
      if (footerIndex !== -1) {
        dynamicSections.splice(footerIndex, 0, sectionObj);
      } else {
        dynamicSections.push(sectionObj);
      }
    }

    // Ensure footer is always the absolute last section
    const footerIdx = dynamicSections.findIndex((s) => s.type === "footer");
    if (footerIdx !== -1 && footerIdx !== dynamicSections.length - 1) {
      const [footerItem] = dynamicSections.splice(footerIdx, 1);
      dynamicSections.push(footerItem);
    }

    return dynamicSections.length > 0 ? dynamicSections : defaultSections;
  }, [
    sectionSequence,
    slidingBannersFromApp,
    featureBannersFromApp,
    diyProducts,
    homeBottomBannersFromApp,
    testimonials,
    uspList,
    recentlyViewed,
    branches,
    homeProducts,
    isHomeProductsLoading,
    customCategorySectionsRes?.data,
    customProductSectionsRes?.data,
    isCustomCategoryLoading,
    isCustomProductLoading,
    allAppBanners,
    activeBanners,
  ]);

  const renderItem = useCallback(
    ({ item }: any) => {
      const sectionType = item.type || item.id;

      switch (sectionType) {
        case "sliding_banners":
        case "main_banner":
          return (
            <View>
              {!!headerBannerSource && (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => {
                    triggerHaptic(35);
                    const headerBanner = headerBanners?.[0];
                    if (!headerBanner) return;
                    const parsed = parseBannerRedirect(headerBanner.redirect);
                    const key =
                      parsed.app_redirect_key ||
                      (headerBanner.banner_type !== "App-Header-Banner"
                        ? headerBanner.banner_type
                        : "");
                    const val = (parsed.app_redirect_value || headerBanner.redirect || "").trim();
                    if (!val) return;
                    if (key === "products") {
                      const isNumeric = val !== "" && !isNaN(Number(val));
                      router.push({
                        pathname: "/(stack)/products/[slug]",
                        params: isNumeric
                          ? { id: val, slug: "product" }
                          : { slug: val, id: "slug" },
                      });
                    } else if (key === "categories" || key === "category") {
                      router.push({
                        pathname: "/(stack)/shop",
                        params: { category_slug: val },
                      });
                    } else if (key === "brands" || key === "brand") {
                      router.push({
                        pathname: "/(stack)/shop",
                        params: { brand_slug: val },
                      });
                    } else if (key === "deals") {
                      router.push("/(stack)/deals");
                    } else if (key === "diy") {
                      router.push("/(stack)/diy");
                    } else if (key === "shop") {
                      router.push("/(stack)/shop");
                    }
                  }}
                >
                  {headerBannerImageUri.toLowerCase().split("?")[0].endsWith(".svg") ? (
                    <SvgUri
                      key={`header-banner-svg-${headerBannerImageUri}`}
                      uri={headerBannerImageUri}
                      width="100%"
                      height={HEADER_BANNER_HEIGHT}
                      preserveAspectRatio="xMidYMin slice"
                    />
                  ) : (
                    <Image
                      key={`header-banner-${headerBannerImageUri}`}
                      source={headerBannerSource}
                      style={{
                        width: "100%",
                        height: HEADER_BANNER_HEIGHT,
                      }}
                      contentFit="cover"
                      contentPosition="top"
                      cachePolicy="memory-disk"
                      priority="high"
                    />
                  )}
                </TouchableOpacity>
              )}
              <View style={{ marginTop: 6 }}>
                <MemoSlidingBanners data={item.data} />
              </View>
            </View>
          );
        case "popup_banner_carousel":
        case "popup_banner":
        case "app_pop_up_banner":
          return <MemoPopUpBannerCarousel data={item.data} />;
        case "category_card_section":
          return <MemoCategoryCardSection />;
        case "home_product":
        case "home_products":
          return <MemoHomeProduct />;
        case "custom_section":
        case "custom_sections":
          return <MemoCustomSections targetSectionId={item.customSectionId} />;
        case "featured_banner":
        case "feature_banner_0":
        case "feature_banner_1":
          return <MemoFeatureBanner item={item.data} />;
        case "diy":
        case "diy_products":
          return <MemoDiy products={item.data} />;
        case "recently_viewed":
        case "recently_view":
          return <MemoRecentlyViewProducts initialData={item.data} />;
        case "home_bottom_carousel":
        case "home_bottom_banner":
          return <MemoHomeBottomCarousel item={item.data} />;
        case "testimonial":
        case "testimonials":
          return <MemoTestimonial />;
        case "home_usp":
          return <MemoHomeUsp />;
        case "our_services":
          return <MemoOurServices />;
        case "branches":
          return <MemoBranches />;
        case "footer":
          return <MemoFooter />;
        default:
          return null;
      }
    },
    [headerBannerSource, headerBannerImageUri, isFocused, headerBanners],
  );

  const renderListHeader = useCallback(() => {
    return <Animated.View style={{ height: promoHeight }} />;
  }, [promoHeight]);

  if (!isConnected) {
    return (
      <NoInternet
        onRetry={async () => {
          await queryClient.refetchQueries();
        }}
      />
    );
  }

  const isHomeScreenLoading =
    (isHomeProductsLoading ||
      isAllBannersLoading ||
      isHomeBannersLoading ||
      isHeaderBannersLoading ||
      isSequenceLoading) &&
    (!homeProducts || homeProducts.length === 0) &&
    (!allAppBanners || allAppBanners.length === 0) &&
    (!slidingbanners || slidingbanners.length === 0);
  if (isHomeScreenLoading) {
    return <HomeScreenSkeleton />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* ANIMATED HEADER (Unified with Promo) */}
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 100,
            backgroundColor: colors.primary,
            overflow: "hidden",
          },
          headerStyle,
          animatedHeaderContainerStyle,
        ]}
      >
        {/* Full Header Background Image from API */}
        {!!mainBannerSource && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: HEADER_HEIGHT_BASE + PROMO_WAVE_HEIGHT,
            }}
          >
            {mainBannerImageUri.toLowerCase().split("?")[0].endsWith(".svg") ? (
              <SvgUri
                key={`main-banner-svg-${mainBannerImageUri}`}
                uri={mainBannerImageUri}
                width="100%"
                height="100%"
                preserveAspectRatio="none"
              />
            ) : (
              <Image
                key={`main-banner-${mainBannerImageUri}`}
                source={mainBannerSource}
                style={{
                  width: "100%",
                  height: "100%",
                }}
                contentFit="fill"
                cachePolicy="memory-disk"
                priority="high"
              />
            )}
          </View>
        )}

        {/* Seamless Promo Banner Top Section */}
        <Animated.View style={promoAnimatedStyle}>
          <PromoBanner />
        </Animated.View>

        <View
          style={{
            paddingTop: insets.top + TOP_PADDING,
            paddingBottom: BOTTOM_PADDING,
            gap: GAP,
            flex: 1,
          }}
        >
          {isFocused && (
            <>
              <RNStatusBar
                barStyle={isPromoVisible ? "dark-content" : "light-content"}
                backgroundColor="transparent"
                translucent
              />
              <StatusBar
                style={isPromoVisible ? "dark" : "light"}
                backgroundColor="transparent"
                translucent
              />
            </>
          )}

          {/* Only Animate Navbar Opacity */}
          <Animated.View style={navbarOpacityStyle}>
            <HomeNavbar name="Guest" isLight={false} />
          </Animated.View>

          <AppSearchBar />

          <CategoryList />
        </View>
      </Animated.View>

      {/* CONTENT */}
      <Animated.FlatList
        data={sections}
        keyExtractor={sectionKeyExtractor}
        renderItem={renderItem}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={Platform.OS === "android" ? refreshing : false}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor="transparent"
            progressViewOffset={Platform.OS === "android" ? insets.top + 8 : 0}
          />
        }
        contentContainerStyle={{
          paddingTop: Math.max(0, HEADER_HEIGHT_BASE - 1),
          paddingBottom: 110,
        }}
        ListHeaderComponent={renderListHeader}
        ItemSeparatorComponent={SectionSeparator}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={false}
      />

      {/* BLINKIT-STYLE TOP REFRESH SPINNER */}
      {refreshing && (
        <Animated.View
          entering={FadeInDown.duration(200)}
          exiting={FadeOutUp.duration(200)}
          style={{
            position: "absolute",
            top: insets.top + (Platform.OS === "android" ? 10 : 8),
            alignSelf: "center",
            zIndex: 9999,
            backgroundColor: "#ffffff",
            width: 38,
            height: 38,
            borderRadius: 19,
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.25,
            shadowRadius: 5,
            elevation: 12,
          }}
        >
          <ActivityIndicator size="small" color={colors.primary} />
        </Animated.View>
      )}

      {/* FLOATING ELEMENTS (Animations Preserved) */}
      <AddToCartPreview horizontalPosition="center" />

      <PromoBannerModal
        visible={promoVisible}
        onClose={() => setPromoVisible(false)}
        onPressCta={() => {
          setPromoVisible(false);
          router.push("/(stack)/deals");
        }}
      />
    </View>
  );
}
