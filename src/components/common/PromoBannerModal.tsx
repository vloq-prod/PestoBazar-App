import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "../../lib/apiClient";
import { useAppVisitorStore } from "../../store/auth";

const DISMISS_STORAGE_KEY = "promo_banner_dismissed_at";
const COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12 hours

interface AppPromotionResponse {
  message: string;
  status: number;
  data?: {
    show: boolean;
    image_url?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    promo_coupon_used?: boolean;
  };
}

const isWithinSchedule = (
  startDate?: string | null,
  endDate?: string | null
): boolean => {
  const now = Date.now();
  if (startDate) {
    const start = new Date(startDate.replace(" ", "T")).getTime();
    if (!Number.isNaN(start) && now < start) return false;
  }
  if (endDate) {
    const end = new Date(endDate.replace(" ", "T")).getTime();
    if (!Number.isNaN(end) && now > end) return false;
  }
  return true;
};

interface PromoBannerModalProps {
  visible: boolean;
  onClose: () => void;
  onPressCta?: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export const PromoBannerModal: React.FC<PromoBannerModalProps> = ({
  visible,
  onClose,
  onPressCta,
}) => {
  const [imageReady, setImageReady] = useState(false);
  const [cooldownChecked, setCooldownChecked] = useState(false);
  const [isDismissedRecently, setIsDismissedRecently] = useState(false);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const hasAnimatedRef = useRef(false);
  const userId = useAppVisitorStore((state) => state.userId);
  const visitorId = useAppVisitorStore((state) => state.visitorId);

  const { data: b2bStatusData } = useQuery({
    queryKey: ["b2b-application-status", userId],
    queryFn: async () => {
      const res = await apiClient.get("/app-api/v1/app-b2b/application/status");
      return res.data;
    },
    enabled: Boolean(userId),
    staleTime: 1000 * 60 * 5,
  });

  const isB2BUser =
    b2bStatusData?.data?.status === "approved" ||
    b2bStatusData?.data?.is_b2b_user === "Yes" ||
    b2bStatusData?.data?.is_b2b === true;

  useEffect(() => {
    AsyncStorage.getItem(DISMISS_STORAGE_KEY)
      .then((val) => {
        if (val) {
          const elapsed = Date.now() - Number(val);
          if (!Number.isNaN(elapsed) && elapsed < COOLDOWN_MS) {
            setIsDismissedRecently(true);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setCooldownChecked(true);
      });
  }, []);

  const handleClose = () => {
    AsyncStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now())).catch(
      () => {}
    );
    Animated.timing(slideAnim, {
      toValue: SCREEN_HEIGHT,
      duration: 300,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setIsDismissedRecently(true);
      onClose();
    });
  };

  const handleBannerPress = () => {
    handleClose();
  };

  const { data } = useQuery({
    queryKey: ["app-promotion-banner", userId, visitorId],
    queryFn: async () => {
      const response = await apiClient.get<AppPromotionResponse>(
        "/app-api/v1/app-promotion-banner",
        {
          params: {
            ...(userId ? { user_id: userId } : {}),
            ...(visitorId ? { visitor_id: visitorId } : {}),
          },
        }
      );
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
  });

  const imageUrl = data?.data?.image_url;
  const apiShouldShow =
    visible &&
    cooldownChecked &&
    !isDismissedRecently &&
    !isB2BUser &&
    Number(data?.status) === 1 &&
    Boolean(data?.data?.show) &&
    data?.data?.promo_coupon_used !== true &&
    Boolean(imageUrl) &&
    isWithinSchedule(data?.data?.start_date, data?.data?.end_date);

  useEffect(() => {
    let cancelled = false;
    if (!apiShouldShow || !imageUrl) {
      setImageReady(false);
      return;
    }

    Image.prefetch(imageUrl)
      .then(() => {
        if (!cancelled) setImageReady(true);
      })
      .catch(() => {
        if (!cancelled) setImageReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apiShouldShow, imageUrl]);

  const shouldShow = apiShouldShow && imageReady;

  useEffect(() => {
    if (shouldShow && !hasAnimatedRef.current) {
      hasAnimatedRef.current = true;
      slideAnim.setValue(SCREEN_HEIGHT);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (!shouldShow) {
      hasAnimatedRef.current = false;
    }
  }, [shouldShow, slideAnim]);

  if (!shouldShow) {
    return null;
  }

  return (
    <Modal
      visible={shouldShow}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.backdropTouch} />

        <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>
          {/* Floating X close button centered above the bottom sheet */}
          <TouchableOpacity
            onPress={handleClose}
            activeOpacity={0.8}
            style={styles.closeButton}
            accessibilityLabel="Close promo banner"
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Bottom-sheet rounded card */}
          <View style={styles.sheetContainer}>
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={handleBannerPress}
              style={styles.imageWrapper}
            >
              <Image
                source={{ uri: data!.data!.image_url! }}
                style={styles.bannerImage}
                contentFit="cover"
              />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    justifyContent: "flex-end",
  },
  backdropTouch: {
    flex: 1,
  },
  closeButton: {
    alignSelf: "center",
    marginBottom: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetContainer: {
    width: "100%",
    aspectRatio: 2 / 3,
    maxHeight: SCREEN_HEIGHT * 0.85,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  imageWrapper: {
    flex: 1,
  },
  bannerImage: {
    width: "100%",
    height: "100%",
  },
  ctaOverlay: {
    position: "absolute",
    bottom: 22,
    left: 20,
    right: 20,
  },
  ctaButton: {
    height: 50,
    borderRadius: 25,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111111",
  },
});
