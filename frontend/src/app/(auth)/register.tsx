import { router } from "expo-router";
import {
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  LockSimpleIcon,
  UserIcon,
} from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { registerFormSchema, RegisterWithCredentials } from "@/api/auth.api";
import { ApiRequestError } from "@/api/client";
import { BrandMark } from "@/components/ui/BrandMark";
import { PrimaryButton } from "@/components/ui/Button";
import { TextField, type TextInputInstance } from "@/components/ui/TextField";
import { ThemeToggleButton } from "@/components/ui/ThemeSwitcher";
import { ToastBanner } from "@/components/ui/ToastBanner";
import { useAppTheme } from "@/hooks/use-theme";
import { useAuthStore } from "@/store/auth.store";
import { FontFamilies, Radius, Space, Typography } from "@/theme/tokens";
import {
  TriggerLightImpact,
  TriggerSuccessNotification,
  TriggerWarningNotification,
} from "@/utils/haptics";

const TOAST_DURATION_MS = 3200;

interface RegisterFieldErrors {
  readonly name: string | null;
  readonly email: string | null;
  readonly password: string | null;
}

const EMPTY_FIELD_ERRORS: RegisterFieldErrors = {
  name: null,
  email: null,
  password: null,
};

function ComputePasswordStrength(passwordValue: string): number {
  if (passwordValue.length >= 12) {
    return 3;
  }

  if (passwordValue.length >= 8) {
    return 2;
  }

  if (passwordValue.length > 0) {
    return 1;
  }

  return 0;
}

function MapRegisterError(error: ApiRequestError): {
  readonly fieldErrors: RegisterFieldErrors;
  readonly toastMessage: string | null;
} {
  if (error.code === "EMAIL_ALREADY_EXISTS" || error.statusCode === 409) {
    return {
      fieldErrors: {
        name: null,
        email: "This email is already registered. Try logging in instead.",
        password: null,
      },
      toastMessage: null,
    };
  }

  if (error.fieldErrors.length > 0) {
    let nameError: string | null = null;
    let emailError: string | null = null;
    let passwordError: string | null = null;

    for (const issue of error.fieldErrors) {
      if (issue.field === "name" && !nameError) {
        nameError = issue.message;
      }
      if (issue.field === "email" && !emailError) {
        emailError = issue.message;
      }
      if (issue.field === "password" && !passwordError) {
        passwordError = issue.message;
      }
    }

    if (nameError || emailError || passwordError) {
      return {
        fieldErrors: {
          name: nameError,
          email: emailError,
          password: passwordError,
        },
        toastMessage: null,
      };
    }
  }

  return {
    fieldErrors: EMPTY_FIELD_ERRORS,
    toastMessage: error.message,
  };
}

export default function RegisterScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const SetSession = useAuthStore((state) => state.SetSession);

  const emailInputRef = useRef<TextInputInstance | null>(null);
  const passwordInputRef = useRef<TextInputInstance | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>(EMPTY_FIELD_ERRORS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const passwordStrength = ComputePasswordStrength(password);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function ShowToast(message: string): void {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, TOAST_DURATION_MS);
  }

  function HandleNameChange(nextValue: string): void {
    setName(nextValue);
    if (fieldErrors.name) {
      setFieldErrors((previous) => ({ ...previous, name: null }));
    }
  }

  function HandleEmailChange(nextValue: string): void {
    setEmail(nextValue);
    if (fieldErrors.email) {
      setFieldErrors((previous) => ({ ...previous, email: null }));
    }
  }

  function HandlePasswordChange(nextValue: string): void {
    setPassword(nextValue);
    if (fieldErrors.password) {
      setFieldErrors((previous) => ({ ...previous, password: null }));
    }
  }

  function HandleTogglePasswordVisibility(): void {
    void TriggerLightImpact();
    setIsPasswordVisible((previous) => !previous);
  }

  function HandleNavigateToLogin(): void {
    void TriggerLightImpact();
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/login");
  }

  async function HandleSubmitRegister(): Promise<void> {
    if (isSubmitting) {
      return;
    }

    Keyboard.dismiss();

    const validation = registerFormSchema.safeParse({
      name,
      email,
      password,
    });

    if (!validation.success) {
      let nameError: string | null = null;
      let emailError: string | null = null;
      let passwordError: string | null = null;

      for (const issue of validation.error.issues) {
        const fieldName = issue.path[0];
        if (fieldName === "name" && !nameError) {
          nameError = issue.message;
        }
        if (fieldName === "email" && !emailError) {
          emailError = issue.message;
        }
        if (fieldName === "password" && !passwordError) {
          passwordError = issue.message;
        }
      }

      setFieldErrors({
        name: nameError,
        email: emailError,
        password: passwordError,
      });
      void TriggerWarningNotification();
      return;
    }

    setIsSubmitting(true);
    setFieldErrors(EMPTY_FIELD_ERRORS);

    try {
      const authSession = await RegisterWithCredentials(validation.data);
      await SetSession(authSession);
      void TriggerSuccessNotification();
    } catch (error: unknown) {
      void TriggerWarningNotification();

      if (error instanceof ApiRequestError) {
        const mapped = MapRegisterError(error);
        setFieldErrors(mapped.fieldErrors);
        if (mapped.toastMessage) {
          ShowToast(mapped.toastMessage);
        }
      } else {
        ShowToast("Unable to create account right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.canvas }]}
    >
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.contentColumn}>
            <View style={styles.topSection}>
              <View style={styles.headerBlock}>
                <View style={styles.brandRow}>
                  <View style={styles.brandIdentity}>
                    <BrandMark size={28} />
                    <Text style={[styles.brandLabel, { color: colors.inkPrimary }]}>CatatDuit</Text>
                  </View>
                  <ThemeToggleButton />
                </View>

                <Text style={[Typography.screenTitle, { color: colors.inkPrimary }]}>
                  Create account
                </Text>

                <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
                  Track expenses in Indonesian or English through natural chat.
                </Text>
              </View>

              <View style={styles.formStack}>
                <TextField
                  label="Full name"
                  value={name}
                  onChangeText={HandleNameChange}
                  placeholder="Your full name"
                  autoCapitalize="words"
                  autoCorrect={false}
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  submitBehavior="submit"
                  editable={!isSubmitting}
                  onSubmitEditing={() => {
                    emailInputRef.current?.focus();
                  }}
                  errorMessage={fieldErrors.name}
                  leadingIcon={<UserIcon size={17} color={colors.inkMuted} weight="regular" />}
                />

                <TextField
                  label="Email"
                  inputRef={emailInputRef}
                  value={email}
                  onChangeText={HandleEmailChange}
                  placeholder="name@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  submitBehavior="submit"
                  editable={!isSubmitting}
                  onSubmitEditing={() => {
                    passwordInputRef.current?.focus();
                  }}
                  errorMessage={fieldErrors.email}
                  leadingIcon={
                    <EnvelopeSimpleIcon size={17} color={colors.inkMuted} weight="regular" />
                  }
                />

                <View style={styles.passwordBlock}>
                  <TextField
                    label="Password"
                    inputRef={passwordInputRef}
                    value={password}
                    onChangeText={HandlePasswordChange}
                    placeholder="At least 8 characters"
                    secureTextEntry={!isPasswordVisible}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="new-password"
                    textContentType="newPassword"
                    returnKeyType="done"
                    editable={!isSubmitting}
                    onSubmitEditing={() => {
                      void HandleSubmitRegister();
                    }}
                    errorMessage={fieldErrors.password}
                    leadingIcon={
                      <LockSimpleIcon size={17} color={colors.inkMuted} weight="regular" />
                    }
                    trailingAccessory={
                      <Pressable
                        onPress={HandleTogglePasswordVisibility}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={isPasswordVisible ? "Hide password" : "Show password"}
                        style={styles.eyeButton}
                      >
                        {isPasswordVisible ? (
                          <EyeSlashIcon size={18} color={colors.inkMuted} weight="regular" />
                        ) : (
                          <EyeIcon size={18} color={colors.inkMuted} weight="regular" />
                        )}
                      </Pressable>
                    }
                  />

                  <View style={styles.strengthRow} accessible={false}>
                    <View
                      style={[
                        styles.strengthSegment,
                        {
                          backgroundColor:
                            passwordStrength >= 1 ? colors.accent : colors.borderSubtle,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthSegment,
                        {
                          backgroundColor:
                            passwordStrength >= 2 ? colors.accent : colors.borderSubtle,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthSegment,
                        {
                          backgroundColor:
                            passwordStrength >= 3 ? colors.accent : colors.borderSubtle,
                        },
                      ]}
                    />
                  </View>

                  {!fieldErrors.password ? (
                    <Text style={[Typography.caption, { color: colors.inkMuted }]}>
                      Minimum 8 characters. No credit card needed.
                    </Text>
                  ) : null}
                </View>

                <PrimaryButton
                  label="Create account"
                  loadingLabel="Creating account..."
                  isLoading={isSubmitting}
                  onPress={() => {
                    void HandleSubmitRegister();
                  }}
                  style={styles.submitButton}
                />
              </View>
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: colors.inkSecondary }]}>
                Already have an account?
              </Text>
              <Pressable
                onPress={HandleNavigateToLogin}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Log in"
              >
                {({ pressed }) => (
                  <Text
                    style={[
                      styles.footerLink,
                      { color: pressed ? colors.accentDeep : colors.accent },
                    ]}
                  >
                    Log in
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ToastBanner
        message={toastMessage}
        bottomOffset={Math.max(insets.bottom, Space.md) + Space.sm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Space.xl,
    paddingTop: Space.xl,
    paddingBottom: Space.xl,
    alignItems: "center",
  },
  contentColumn: {
    flex: 1,
    width: "100%",
    maxWidth: 440,
    justifyContent: "space-between",
    gap: Space.xl,
  },
  topSection: {
    gap: Space.xl,
    paddingTop: Space.sm,
  },
  headerBlock: {
    gap: Space.xs,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Space.sm,
  },
  brandIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandLabel: {
    fontFamily: FontFamilies.semiBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.28,
  },
  subtitle: {
    fontFamily: FontFamilies.regular,
    fontSize: 14.5,
    lineHeight: 21,
  },
  formStack: {
    gap: Space.md,
  },
  passwordBlock: {
    gap: 6,
  },
  eyeButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  strengthRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },
  strengthSegment: {
    flex: 1,
    height: 3,
    borderRadius: Radius.pill,
  },
  submitButton: {
    marginTop: Space.xxs,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingBottom: Space.xs,
  },
  footerText: {
    fontFamily: FontFamilies.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  footerLink: {
    fontFamily: FontFamilies.medium,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
