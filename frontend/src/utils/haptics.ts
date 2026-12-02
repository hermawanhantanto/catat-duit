import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export async function TriggerLightImpact(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    return;
  }
}

export async function TriggerMediumImpact(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    return;
  }
}

export async function TriggerSuccessNotification(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    return;
  }
}

export async function TriggerWarningNotification(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    return;
  }
}
