import { computed, Scroll, signal, Text, View, windowSize } from "nsh";
import {
  Alert,
  BrandMark,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Disclosure,
  FormField,
  Input,
  kisoFonts,
  Link,
  PasswordInput,
  Spinner,
} from "@momoi-labs/kiso-nsh";
import { SHOP_NAME, SHOP_SEAL_SVG } from "../shop-data";

export interface LoginScreenProps {
  onSignedIn: (email: string) => void;
  onResetNotice?: () => void;
}

function LoginHelp() {
  return (
    <View class="gap-2">
      <Text class="text-sm text-muted-foreground">
        <Text class="font-semibold text-foreground">Forgot your password?</Text> Use Reset password below the form.
      </Text>
      <Text class="text-sm text-muted-foreground">
        <Text class="font-semibold text-foreground">No account yet?</Text> Ask the shop owner to invite your email address.
      </Text>
      <Text class="text-sm text-muted-foreground">
        <Text class="font-semibold text-foreground">Locked out?</Text> Wait 15 minutes after repeated attempts, or ask the shop owner.
      </Text>
    </View>
  );
}

/** Tabi & Smoke split sign-in screen (matching `apps/kiso-gallery/src/templates/login.tsx`). */
export function LoginScreen(props: LoginScreenProps) {
  const email = signal("aki@best-gear.ninja");
  const password = signal("quiet-steps");
  const emailError = signal<string | undefined>(undefined);
  const passwordError = signal<string | undefined>(undefined);
  const failure = signal<string | null>(null);
  const pending = signal(false);
  const isWide = computed(() => windowSize().width >= 820);

  const submit = () => {
    if (pending()) return;
    const trimmed = email().trim();
    const nextEmailErr = !trimmed
      ? "Enter your email address."
      : !/^[^@\s]+@[^@\s]+$/.test(trimmed)
        ? "Enter an email address like name@example.com."
        : undefined;
    const nextPassErr = !password() ? "Enter your password." : undefined;
    emailError.set(nextEmailErr);
    passwordError.set(nextPassErr);
    failure.set(null);
    if (nextEmailErr || nextPassErr) return;

    pending.set(true);
    setTimeout(() => {
      pending.set(false);
      if (password() === "wrong") {
        failure.set("Check both and try again, or reset your password.");
        password.set("");
        return;
      }
      props.onSignedIn(trimmed);
    }, 350);
  };

  return (
    <Scroll class="flex-1 bg-background">
      <View class={`flex-1 min-h-full ${isWide() ? "flex-row" : "flex-col"}`}>
        {() =>
          isWide() ? (
            <View class="w-[420px] p-10 bg-surface border-r border-border justify-between gap-8">
              <View class="gap-8">
                <BrandMark svg={SHOP_SEAL_SVG} name={SHOP_NAME} subtitle="admin.best-gear.ninja" size={28} />
                <View class="gap-2">
                  <Text class="text-2xl font-semibold text-foreground" style={{ fontFamily: kisoFonts.heading }}>
                    Sign in to the back office
                  </Text>
                  <Text class="text-sm text-muted-foreground">Use the email address the shop invited.</Text>
                </View>
              </View>
              <View class="gap-3 pt-6 border-t border-border">
                <Text class="text-base font-semibold text-foreground">Trouble signing in?</Text>
                <LoginHelp />
              </View>
            </View>
          ) : null
        }

        <View class="flex-1 items-center justify-center p-6">
          <View class="w-full max-w-[400px] gap-5">
            {() =>
              !isWide() ? (
                <BrandMark svg={SHOP_SEAL_SVG} name={SHOP_NAME} subtitle="admin.best-gear.ninja" size={28} />
              ) : null
            }

            <Card>
              <CardHeader>
                <CardTitle>Sign in</CardTitle>
              </CardHeader>
              <CardContent class="gap-4">
                {() =>
                  failure() ? (
                    <Alert
                      tone="danger"
                      title="Email or password not accepted"
                      description={failure() ?? undefined}
                    />
                  ) : null
                }

                <FormField label="Email address" required error={emailError()}>
                  <Input
                    accessibilityLabel="Email address"
                    value={email()}
                    readonly={pending()}
                    invalid={Boolean(emailError())}
                    onChange={(v) => {
                      email.set(v);
                      emailError.set(undefined);
                    }}
                    onSubmit={submit}
                  />
                </FormField>

                <FormField label="Password" required error={passwordError()}>
                  <PasswordInput
                    accessibilityLabel="Password"
                    value={password()}
                    disabled={pending()}
                    invalid={Boolean(passwordError())}
                    onChange={(v) => {
                      password.set(v);
                      passwordError.set(undefined);
                    }}
                  />
                </FormField>

                <View class="flex-row items-center gap-3 pt-1">
                  <Button
                    label={pending() ? "Signing in..." : "Sign in"}
                    variant="primary"
                    busy={pending()}
                    disabled={pending()}
                    onPress={submit}
                    class="flex-1"
                  />
                  {() => (pending() ? <Spinner size={16} /> : null)}
                </View>

                <View class="pt-1">
                  <Link label="Reset password" onPress={() => props.onResetNotice?.()} />
                </View>

                {() =>
                  !isWide() ? (
                    <Disclosure title="Trouble signing in?">
                      <LoginHelp />
                    </Disclosure>
                  ) : null
                }
              </CardContent>
            </Card>
          </View>
        </View>
      </View>
    </Scroll>
  );
}
