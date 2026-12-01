import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, Text, TouchableOpacity } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";

WebBrowser.maybeCompleteAuthSession();

export default function OAuth2Redirect() {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#ffffff" }}>
      <ActivityIndicator size="large" color="#5f16e9" />
      <Text style={{ marginTop: 12, fontSize: 15, color: "#171717" }}>
        {timedOut ? "Sign-in did not complete automatically." : "Completing sign-in..."}
      </Text>
      {timedOut && (
        <TouchableOpacity
          onPress={() => router.replace("/(auth)/login")}
          style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: "#5f16e9", borderRadius: 8 }}
        >
          <Text style={{ color: "#ffffff", fontWeight: "600" }}>Back to Login</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
