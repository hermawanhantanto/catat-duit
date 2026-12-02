import { router } from "expo-router";
import {
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  FingerprintIcon,
  LockSimpleIcon,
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
import { loginFormSchema, LoginWithCredentials } from "@/api/auth.api";
import { ApiRequestError } from "@/api/client";
import { BrandMark } from "@/components/ui/BrandMark";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Button";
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

interface LoginFieldErrors {
  readonly email: string | null;
  readonly password: string | null;
}

const EMPTY_FIELD_ERRORS: LoginFieldErrors = {
  email: null,
  password: null,
};

function MapAuthErrorMessage(error: ApiRequestError): {
  readonly fieldErrors: LoginFieldErrors;
  readonly formMessage: string | null;
} {
  if (error.code === "INVALID_CREDENTIALS" || error.statusCode === 401) {
    return {
      fieldErrors: {
        email: null,
        password: "Incorrect email or password. Try again.",
      },
      formMessage: null,
    };
  }

  if (error.fieldErrors.length > 0) {
    let emailError: string | null = null;
    let passwordError: string | null = null;

    for (const issue of error.fieldErrors) {
      if (issue.field === "email" && !emailError) {
        emailError = issue.message;
      }
      if (issue.field === "password" && !passwordError) {
        passwordError = issue.message;
      }
    }

    if (emailError || passwordError) {
      return {
        fieldErrors: {
          email: emailError,
          password: passwordError,
        },
        formMessage: null,
      };
    }
  }

  return {
    fieldErrors: EMPTY_FIELD_ERRORS,
    formMessage: error.message,
  };
}

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const SetSession = useAuthStore((state) => state.SetSession);

  const passwordInputRef = useRef<TextInputInstance | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>(EMPTY_FIELD_ERRORS);
  const [hasCredentialError, setHasCredentialError] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  function HandleEmailChange(nextValue: string): void {
    setEmail(nextValue);
    if (fieldErrors.email || hasCredentialError) {
      setFieldErrors((previous) => ({
        email: null,
        password: hasCredentialError ? null : previous.password,
      }));
      setHasCredentialError(false);
    }
  }

  function HandlePasswordChange(nextValue: string): void {
    setPassword(nextValue);
    if (fieldErrors.password || hasCredentialError) {
      setFieldErrors((previous) => ({
        ...previous,
        password: null,
      }));
      setHasCredentialError(false);
    }
  }

  function HandleTogglePasswordVisibility(): void {
    void TriggerLightImpact();
    setIsPasswordVisible((previous) => !previous);
  }

  function HandleForgotPasswordPress(): void {
    void TriggerLightImpact();
    ShowToast("Password recovery will be available soon.");
  }

  function HandleBiometricPress(): void {
    void TriggerLightImpact();
    ShowToast("Log in with email once to enable Face ID.");
  }

  function HandleNavigateToRegister(): void {
    void TriggerLightImpact();
    router.push("/register");
  }

  async function HandleSubmitLogin(): Promise<void> {
    if (isSubmitting) {
      return;
    }

    Keyboard.dismiss();

    const validation = loginFormSchema.safeParse({
      email,
      password,
    });

    if (!validation.success) {
      let emailError: string | null = null;
      let passwordError: string | null = null;

      for (const issue of validation.error.issues) {
        const fieldName = issue.path[0];
        if (fieldName === "email" && !emailError) {
          emailError = issue.message;
        }
        if (fieldName === "password" && !passwordError) {
          passwordError = issue.message;
        }
      }

      setFieldErrors({
        email: emailError,
        password: passwordError,
      });
      setHasCredentialError(false);
      void TriggerWarningNotification();
      return;
    }

    setIsSubmitting(true);
    setFieldErrors(EMPTY_FIELD_ERRORS);
    setHasCredentialError(false);

    try {
      const authSession = await LoginWithCredentials(validation.data);
      await SetSession(authSession);
      void TriggerSuccessNotification();
    } catch (error: unknown) {
      void TriggerWarningNotification();

      if (error instanceof ApiRequestError) {
        const mapped = MapAuthErrorMessage(error);
        setFieldErrors(mapped.fieldErrors);
        setHasCredentialError(error.code === "INVALID_CREDENTIALS" || error.statusCode === 401);

        if (mapped.formMessage) {
          ShowToast(mapped.formMessage);
        }
      } else {
        ShowToast("Unable to log in right now. Please try again.");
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
                  Welcome back
                </Text>

                <Text style={[styles.subtitle, { color: colors.inkSecondary }]}>
                  Log in to pick up your ledger and chat history.
                </Text>
              </View>

              <View style={styles.formStack}>
                <TextField
                  label="Email"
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
                  isHighlightedError={hasCredentialError}
                  leadingIcon={
                    <EnvelopeSimpleIcon size={17} color={colors.inkMuted} weight="regular" />
                  }
                />

                <TextField
                  label="Password"
                  inputRef={passwordInputRef}
                  value={password}
                  onChangeText={HandlePasswordChange}
                  placeholder="Enter your password"
                  secureTextEntry={!isPasswordVisible}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="done"
                  editable={!isSubmitting}
                  onSubmitEditing={() => {
                    void HandleSubmitLogin();
                  }}
                  rightActionLabel="Forgot password?"
                  onRightActionPress={HandleForgotPasswordPress}
                  helperText="Protected with encrypted token storage."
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

                <PrimaryButton
                  label="Log in"
                  loadingLabel="Logging in..."
                  isLoading={isSubmitting}
                  onPress={() => {
                    void HandleSubmitLogin();
                  }}
                  style={styles.submitButton}
                />

                <View style={styles.dividerRow} accessible={false}>
                  <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
                  <Text style={[Typography.caption, { color: colors.inkMuted }]}>or</Text>
                  <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
                </View>

                <SecondaryButton
                  label="Continue with Face ID"
                  disabled={isSubmitting}
                  onPress={HandleBiometricPress}
                  leadingIcon={
                    <FingerprintIcon size={18} color={colors.inkPrimary} weight="regular" />
                  }
                />
              </View>
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: colors.inkSecondary }]}>
                New to CatatDuit?
              </Text>
              <Pressable
                onPress={HandleNavigateToRegister}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Create account"
              >
                {({ pressed }) => (
                  <Text
                    style={[
                      styles.footerLink,
                      { color: pressed ? colors.accentDeep : colors.accent },
                    ]}
                  >
                    Create account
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
  eyeButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.control,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    marginTop: Space.xxs,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Space.sm,
    marginVertical: Space.xxs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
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
