import React from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

interface PromoBannerModalProps {
  visible: boolean;
  onClose: () => void;
  onPressCta?: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const BANNER_SOURCE = require("../../../assets/images/promo-5off-banner.gif");

export const PromoBannerModal: React.FC<PromoBannerModalProps> = ({
  visible,
  onClose,
  onPressCta,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={onClose}
        />

        {/* Floating X close button centered above the bottom sheet */}
        <TouchableOpacity
          onPress={onClose}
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
            onPress={onPressCta ?? onClose}
            style={styles.imageWrapper}
          >
            <Image
              source={BANNER_SOURCE}
              style={styles.bannerImage}
              contentFit="cover"
            />
          </TouchableOpacity>
        </View>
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
