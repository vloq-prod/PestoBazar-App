import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight } from "lucide-react-native";
import { useTheme } from "../../theme";
import { useResponsive } from "../../utils/useResponsive";

interface CongratulationsModalProps {
  visible: boolean;
  buttonText?: string;
  onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export const CongratulationsModal: React.FC<CongratulationsModalProps> = ({
  visible,
  buttonText = "Let's Explore",
  onClose,
}) => {
  const { colors } = useTheme();
  const { font, spacing } = useResponsive();
  const insets = useSafeAreaInsets();

  return null;

  /*
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background || "#FFFFFF",
              paddingBottom: Math.max(insets.bottom + 16, 24),
            },
          ]}
        >
          <View style={styles.handle} />

          {/* 70% Banner Image * /}
          <Image
            source={require("../../../assets/deal2.png")}
            style={styles.bannerImage}
            contentFit="cover"
          />

          {/* Bottom Button * /}
          <View style={{ paddingHorizontal: spacing(20), paddingTop: spacing(16) }}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={onClose}
              style={[
                styles.exploreBtn,
                {
                  backgroundColor: colors.primary,
                  paddingVertical: spacing(15),
                  borderRadius: spacing(14),
                },
              ]}
            >
              <Text style={[styles.exploreBtnText, { fontSize: font(16) }]}>
                {buttonText}
              </Text>
              <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.4} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
  */
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(17, 24, 39, 0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    width: "100%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 14,
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    marginTop: 10,
    marginBottom: 10,
  },
  bannerImage: {
    width: "100%",
    height: SCREEN_HEIGHT * 0.52,
  },
  exploreBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  exploreBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
