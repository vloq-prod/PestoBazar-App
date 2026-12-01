import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useTheme } from "../../src/theme";
import { useResponsive } from "../../src/utils/useResponsive";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useState, useCallback, useRef, useEffect } from "react";
import { useVerifyOtp, useSendOtp } from "../../src/hooks/useAuthHooks";

import { ArrowLeft } from "lucide-react-native";
import { useAppVisitorStore } from "../../src/store/auth";
import { StorageUtil } from "../../src/utils/storage";
import AppNavbar from "../../src/components/comman/AppNavbar";
import ResendOtpModal, { OtpChannel } from "../../src/modals/auth/ResendOtpModal";
import { OtpInput, OtpInputRef } from "react-native-otp-entry";
import {
  logSmsRetrieverHash,
  primeSmsRetriever,
  stopSmsOtpListener,
  subscribeSmsOtp,
} from "../../src/utils/smsOtpAutofill";
import {
  trackLogin,
  trackSignUp,
  setAnalyticsUserId,
} from "../../src/lib/analytics";

const OTP_LENGTH = 4;

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { mobile, isNewUser, fullName, redirectTo } = useLocalSearchParams<{
    mobile: string;
    isNewUser: "0" | "1";
    fullName?: string;
    redirectTo?: string;
  }>();

  const { colors } = useTheme();
  const { font, spacing } = useResponsive();
  const insets = useSafeAreaInsets();

  const { mutate: verifyOtpMutate, isPending: isVerifying } = useVerifyOtp();
  const { mutate: resendOtpMutate, isPending: isResending } = useSendOtp();

  const setUser = useAppVisitorStore((s) => s.setUser);
  const visitorId = useAppVisitorStore((state) => state.visitorId);

  const [showModal, setShowModal] = useState(false);

  // ── OTP State ──
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const otpInputRef = useRef<OtpInputRef>(null);
  const isVerifyingRef = useRef(false);
  const otpCodeRef = useRef(otpCode);
  otpCodeRef.current = otpCode;
  const handleVerifyRef = useRef<(codeToVerify?: string) => Promise<void>>(
    async () => {},
  );



  // ── Countdown Timer (timestamp-based so backgrounding doesn't freeze it) ──
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const endTimeRef = useRef<number>(Date.now() + 30_000);

  useEffect(() => {
    if (canResend) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setTimer(remaining);
      if (remaining <= 0) {
        setCanResend(true);
        clearInterval(interval);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [canResend]);

  const formattedTimer = `${String(Math.floor(timer / 60)).padStart(2, "0")}:${String(timer % 60).padStart(2, "0")}`;

  // Removed manual handlers as OtpInput handles them natively

  // ── Verify ──
  const handleVerify = useCallback(async (codeToVerify?: string) => {
    if (isVerifyingRef.current) return;

    const otpString = codeToVerify || otpCodeRef.current;
    if (otpString.length < OTP_LENGTH) {
      setError(`Please enter the complete ${OTP_LENGTH}-digit OTP`);
      return;
    }

    isVerifyingRef.current = true;

    const payload: any = {
      mobile,
      visitor_id: visitorId,
      otp: otpString,
    };

    if (isNewUser === "1" && fullName) {
      payload.full_name = fullName;
    }

    verifyOtpMutate(payload, {
      onSuccess: async (data) => {
        if (data.status === 0) {
          setError(data.message || "Invalid OTP");
          isVerifyingRef.current = false;
          return;
        }
        isVerifyingRef.current = false;

        await setUser(data.data.user_id, data.data.user_name);
        if (mobile) {
          await StorageUtil.setUserMobile(mobile);
        }
        setAnalyticsUserId(data.data.user_id);
        if (isNewUser === "1") {
          trackSignUp("phone");
        } else {
          trackLogin("phone");
        }

        if (redirectTo) {
          // Clear auth stack and go to the intended destination
          router.replace("/(tabs)");
          setTimeout(() => {
            router.push(redirectTo as any);
          }, 100);
        } else {
          router.replace("/(tabs)");
        }
      },

      onError: () => {
        setError("Invalid OTP. Please try again.");
        isVerifyingRef.current = false;
      },
    });
  }, [mobile, visitorId, isNewUser, fullName, redirectTo, verifyOtpMutate, setUser, router]);

  handleVerifyRef.current = handleVerify;

  // ── Android SMS Auto-Detection via react-native-otp-verify ──
  useEffect(() => {
    if (Platform.OS !== "android") return;

    logSmsRetrieverHash();

    return subscribeSmsOtp({
      length: OTP_LENGTH,
      onOtp: (detectedOtp) => {
        setOtpCode(detectedOtp);
        setError("");
        if (otpInputRef.current) {
          otpInputRef.current.setValue(detectedOtp);
        } else {
          handleVerifyRef.current(detectedOtp);
        }
      },
    });
  }, []);

  // ── Resend ──
  const handleResend = useCallback(() => {
    if (!canResend) return;
    setShowModal(true);
  }, [canResend]);

  const otpFilled = otpCode.length === OTP_LENGTH;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + spacing(24),
        },
      ]}
    >
      <StatusBar style="auto" />

      <AppNavbar showBack title="Verify Otp" />
      <View style={{ flex: 1, paddingHorizontal: 16 }}>
        {/* ── Heading ── */}
        <Text
          style={{
            fontSize: font(28),
            fontFamily: "Poppins_700Bold",
            color: colors.text,
            marginTop: spacing(16),
          }}
        >
          Almost Done!
        </Text>

        <Text
          style={{
            fontSize: font(13),
            fontFamily: "Poppins_400Regular",
            color: colors.textSecondary,
            marginTop: spacing(8),
            lineHeight: font(20),
          }}
        >
          OTP sent via SMS to{" "}
          <Text
            style={{ fontFamily: "Poppins_600SemiBold", color: colors.text }}
          >
            +91 {mobile}
          </Text>{" "}
          to verify your mobile number
        </Text>

        {/* ── OTP Input ── */}
        <View style={{ marginTop: spacing(36) }}>
          <OtpInput
            ref={otpInputRef}
            numberOfDigits={OTP_LENGTH}
            focusColor={error ? "#EF4444" : colors.primary}
            onTextChange={(code) => {
              setOtpCode(code);
              if (error) setError("");
            }}
            onFilled={handleVerify}
            textInputProps={{
              textContentType: "oneTimeCode",
              autoComplete: Platform.OS === "android" ? "sms-otp" : "one-time-code",
            }}
            theme={{
              containerStyle: { ...styles.otpContainer, gap: spacing(12) },
              pinCodeContainerStyle: {
                ...styles.otpBox,
                width: spacing(68),
                height: spacing(72),
                borderRadius: spacing(14),
                backgroundColor: colors.inputBackground ?? colors.surface,
                borderColor: colors.border,
              },
              pinCodeTextStyle: {
                fontSize: font(24),
                fontFamily: "Poppins_600SemiBold",
                color: colors.text,
              },
              focusedPinCodeContainerStyle: {
                borderColor: colors.primary,
                borderWidth: 1.8,
              },
            }}
          />
        </View>

        {/* ── Error ── */}
        {!!error && (
          <Text
            style={{
              color: "#EF4444",
              fontSize: font(12),
              fontFamily: "Poppins_400Regular",
              marginTop: spacing(12),
            }}
          >
            {error}
          </Text>
        )}

        {/* ── Resend / Timer ── */}
        <View style={[styles.resendRow, { marginTop: spacing(20) }]}>
          <Text
            style={{
              fontSize: font(13),
              fontFamily: "Poppins_400Regular",
              color: colors.textSecondary,
            }}
          >
            Didn&apos;t receive the OTP?{" "}
          </Text>
          {canResend ? (
            <TouchableOpacity onPress={handleResend} disabled={isResending}>
              <Text
                style={{
                  fontSize: font(13),
                  fontFamily: "Poppins_600SemiBold",
                  color: colors.primary,
                }}
              >
                {isResending ? "Sending..." : "Resend OTP"}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text
              style={{
                fontSize: font(13),
                fontFamily: "Poppins_600SemiBold",
                color: colors.primary,
              }}
            >
              {formattedTimer}
            </Text>
          )}
        </View>

        {/* ── Verify Button (login.tsx style) ── */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => handleVerify()}
          disabled={isVerifying || !otpFilled}
          style={[
            styles.continueBtn,
            { backgroundColor: colors.primary },
            (!otpFilled || isVerifying) && { opacity: 0.75 },
          ]}
        >
          {isVerifying ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.continueBtnText}>Verify OTP</Text>
          )}
        </TouchableOpacity>

        {/* ── Go Back ── */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.goBackBtn, { marginTop: spacing(20) }]}
        >
          <ArrowLeft size={15} color={colors.primary} strokeWidth={2} />
          <Text
            style={{
              fontSize: font(14),
              fontFamily: "Poppins_600SemiBold",
              color: colors.primary,
            }}
          >
            Go Back
          </Text>
        </TouchableOpacity>
      </View>

      <ResendOtpModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSelect={(type: OtpChannel) => {
          setShowModal(false);
          setOtpCode("");
          otpInputRef.current?.clear();
          setError("");
          if (type === "sms" || type === "both") {
            primeSmsRetriever(OTP_LENGTH);
          }
          resendOtpMutate(
            { mobile_no: mobile, otp_channel: type },
            {
              onSuccess: () => {
                setError("");
                endTimeRef.current = Date.now() + 30_000;
                setTimer(30);
                setCanResend(false);
              },
              onError: () => {
                stopSmsOtpListener();
                setError("Failed to resend OTP. Please try again.");
              },
            },
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12, // Default gap, can use spacing(12) if needed
  },
  otpBox: {
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  resendRow: { flexDirection: "row", alignItems: "center" },
  continueBtn: {
    marginTop: 32,
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  continueBtnText: {
    color: "#ffffff",
    fontSize: 15.5,
    fontFamily: "Poppins_600SemiBold",
  },
  goBackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});
