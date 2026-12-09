// Sign in: work email, then tap "Sign in" in the email (or type its code), then your name and company.
// One account per person. Your stamps follow you to any phone you sign in on.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { FadeIn } from '../components/anim';
import { Icon } from '../components/Icons';
import { Label, TopLink } from '../components/kit';
import { Button, Screen } from '../components/ui';
import { haptic } from '../lib/feedback';
import { takeTap } from '../lib/pendingTap';
import { useStore } from '../lib/store';
import { colors, fonts, type } from '../theme';

type Step = 'email' | 'code' | 'password' | 'profile';

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Label dark>{label}</Label>
      <TextInput placeholderTextColor="rgba(105,22,65,0.45)" style={s.input} {...props} />
    </View>
  );
}

export default function SignIn() {
  const { signedIn, needsProfile, account, sendCode, verifyCode, signInWithPassword, saveProfile, linkError } = useStore();
  const [password, setPassword] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [step, setStep] = useState<Step>(signedIn ? 'profile' : 'email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState(account?.name ?? '');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All set (or came back here by accident): carry on into the app.
  useEffect(() => {
    // A touchpoint tap brought them here: finish it (check in) instead of going home.
    if (signedIn && !needsProfile) router.replace((takeTap() ?? '/') as never);
    else if (signedIn) setStep('profile');
  }, [signedIn, needsProfile]);

  const run = async (job: () => Promise<string | null>, next?: Step) => {
    setBusy(true);
    setError(null);
    const err = await job();
    setBusy(false);
    if (err) {
      haptic.warning();
      setError(err);
    } else {
      haptic.success();
      if (next) setStep(next);
    }
  };

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());
  const hasCompany = !!account?.company;

  const footer =
    step === 'email' ? (
      <Button variant="yellow" label={busy ? 'Sending…' : 'Email me a sign in link'} onPress={() => validEmail && !busy && run(() => sendCode(email), 'code')} />
    ) : step === 'password' ? (
      <Button variant="yellow" label={busy ? 'Checking…' : 'Sign in'} onPress={() => validEmail && password && !busy && run(() => signInWithPassword(email, password))} />
    ) : step === 'code' ? (
      showCode ? (
        <Button variant="yellow" label={busy ? 'Checking…' : 'Sign in'} onPress={() => code.trim().length >= 6 && !busy && run(() => verifyCode(email, code))} />
      ) : null
    ) : (
      <Button
        variant="yellow"
        label={busy ? 'Saving…' : "Let's go"}
        onPress={() => name.trim() && (hasCompany || company.trim()) && !busy && run(() => saveProfile(name, hasCompany ? undefined : company))}
      />
    );

  return (
    <Screen dark scroll footer={footer} style={{ gap: 20 }}>
      {step === 'code' || step === 'password' ? <TopLink dark label="Back" onPress={() => { setStep('email'); setCode(''); setPassword(''); setError(null); }} /> : null}
      <View style={s.sun}>
        <Icon name="sun" size={72} color={colors.yellow} stroke={1.4} />
      </View>

      {step === 'email' ? (
        <FadeIn key="email" style={s.step}>
          <Text style={s.hand}>Welcome!</Text>
          <Text style={s.title}>Sign in with your work email</Text>
          <Text style={s.body}>We email you a sign in link. No password to remember.</Text>
          <Field
            label="Work email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@company.nl"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => validEmail && run(() => sendCode(email), 'code')}
          />
          <Text style={s.link} onPress={() => { setError(null); setStep('password'); }}>Sign in with a password instead</Text>
        </FadeIn>
      ) : null}

      {step === 'password' ? (
        <FadeIn key="password" style={s.step}>
          <Text style={s.title}>Sign in with a password</Text>
          <Text style={s.body}>For test accounts made in Supabase.</Text>
          <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@company.nl" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={() => validEmail && password && run(() => signInWithPassword(email, password))}
          />
        </FadeIn>
      ) : null}

      {step === 'code' ? (
        <FadeIn key="code" style={s.step}>
          <Text style={s.title}>Check your email</Text>
          <Text style={s.body}>{`We sent an email to ${email.trim()}. Open it on this ${Platform.OS === 'web' ? 'device' : 'phone'} and tap "Sign in". You land back here, signed in.`}</Text>
          <Text style={s.link} onPress={() => run(() => sendCode(email))}>Send a new email</Text>
          {!showCode ? <Text style={s.link} onPress={() => setShowCode(true)}>Got a code instead?</Text> : null}
        </FadeIn>
      ) : null}

      {step === 'code' && showCode ? (
        <FadeIn key="codefield" style={s.step}>
          <Field
            label="Code"
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
            placeholder="123456"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={10}
            onSubmitEditing={() => run(() => verifyCode(email, code))}
          />
        </FadeIn>
      ) : null}

      {step === 'profile' ? (
        <FadeIn key="profile" style={s.step}>
          <Text style={s.title}>Nice to meet you</Text>
          <Text style={s.body}>Colleagues see your first name when you're outside.</Text>
          <Field label="First name" value={name} onChangeText={setName} placeholder="Alex" autoCapitalize="words" autoComplete="given-name" maxLength={40} />
          {hasCompany ? (
            <Text style={s.body}>{`You're in ${account!.company}.`}</Text>
          ) : (
            <Field label="CabFab code" value={company} onChangeText={setCompany} placeholder="Ask your office team" autoCapitalize="characters" autoCorrect={false} />
          )}
        </FadeIn>
      ) : null}

      {error || (linkError && !signedIn) ? <Text style={s.error}>{error ?? `That sign in link didn't work: ${linkError}. Ask for a new email.`}</Text> : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  sun: { alignItems: 'flex-end' },
  step: { gap: 14 },
  hand: { fontFamily: fonts.hand, fontSize: 40, color: colors.yellow },
  title: { ...type.title, color: colors.cream },
  body: { ...type.body, color: colors.cream, opacity: 0.85 },
  input: {
    backgroundColor: colors.cream,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontFamily: fonts.medium,
    fontSize: 18,
    color: colors.plum,
  },
  link: { ...type.small, color: colors.yellow, textDecorationLine: 'underline' },
  error: { ...type.small, color: colors.plum, backgroundColor: colors.pink, borderRadius: 14, padding: 12, overflow: 'hidden' },
});
