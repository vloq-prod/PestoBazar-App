import React from "react";
import { View, TouchableOpacity, useWindowDimensions } from "react-native";
import Carousel from "react-native-reanimated-carousel";
import { useTheme } from "../../theme";
import { BannerItem } from "../../types/home.types";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { triggerHaptic } from "../../utils/haptics";

const SIDE_PADDING = 16;
const ASPECT_RATIO = 0.5;

interface Props {
  data: BannerItem[];
  onBannerPress?: (banner: BannerItem) => void;
}

// ─── Skeleton ────────────────────────────────────────────────
const SkeletonCarousel = () => {
  const { colors } = useTheme();
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const IMAGE_WIDTH = SCREEN_WIDTH - SIDE_PADDING * 2;
  const IMAGE_HEIGHT = IMAGE_WIDTH * ASPECT_RATIO;

  return (
    <View style={{ paddingHorizontal: SIDE_PADDING }}>
      <View
        style={{
          width: IMAGE_WIDTH,
          height: IMAGE_HEIGHT,
          borderRadius: 14,
          backgroundColor: colors.backgroundSkeleton,
        }}
      />
    </View>
  );
};

// ─── Main ────────────────────────────────────────────────────
export default function SlidingBanners({ data, onBannerPress }: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const { width: SCREEN_WIDTH } = useWindowDimensions();

  const IMAGE_WIDTH = SCREEN_WIDTH - SIDE_PADDING * 2;
  const IMAGE_HEIGHT = IMAGE_WIDTH * ASPECT_RATIO;

  if (!data?.length) {
    return <SkeletonCarousel />;
  }

  const handleBannerPress = (banner: BannerItem) => {
    const { app_redirect_key, app_redirect_value } = banner;
    const cleanVal = (app_redirect_value || "").trim();
    if (!app_redirect_key || !cleanVal) return;

    if (app_redirect_key === "products") {
      const isNumeric = cleanVal !== "" && !isNaN(Number(cleanVal));
      router.push({
        pathname: "/(stack)/products/[slug]",
        params: isNumeric
          ? { id: cleanVal, slug: "product" }
          : { slug: cleanVal, id: "slug" },
      });
    } else if (
      app_redirect_key === "categories" ||
      app_redirect_key === "category"
    ) {
      router.push({
        pathname: "/(stack)/shop",
        params: {
          category_slug: cleanVal,
        },
      });
    } else if (app_redirect_key === "brands" || app_redirect_key === "brand") {
      router.push({
        pathname: "/(stack)/shop",
        params: {
          brand_slug: cleanVal,
        },
      });
    } else if (app_redirect_key === "deals") {
      router.push("/(stack)/deals");
    } else if (app_redirect_key === "diy") {
      router.push("/(stack)/diy");
    } else if (app_redirect_key === "shop") {
      router.push("/(stack)/shop");
    }
  };

  const hasMultipleSlides = data.length > 1;

  return (
    <Carousel
      width={SCREEN_WIDTH} // ← full width scroll unit
      height={IMAGE_HEIGHT}
      data={data}
      loop={hasMultipleSlides}
      autoPlay={hasMultipleSlides}
      autoPlayInterval={3500}
      scrollAnimationDuration={500}
      onConfigurePanGesture={(gesture) => {
        gesture.activeOffsetX([-10, 10]).failOffsetY([-5, 5]);
      }}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: SIDE_PADDING }}>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => {
              triggerHaptic(35);
              onBannerPress?.(item);
              handleBannerPress(item);
            }}
            style={{
              borderRadius: 14,
              overflow: "hidden",
              width: IMAGE_WIDTH,
              height: IMAGE_HEIGHT,
              backgroundColor: colors.backgroundSkeleton,
            }}
          >
            <Image
              source={{
                uri:
                  item.mobile_banner_url ||
                  item.s3_image_url ||
                  item.s3_image_path ||
                  item.desktop_banner_url ||
                  "",
              }}
              style={{ width: "100%", height: "100%" }}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
            />
          </TouchableOpacity>
        </View>
      )}
    />
  );
}
