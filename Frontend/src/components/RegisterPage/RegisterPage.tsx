import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Logo } from '../Navigation/Logo'
import { GoogleIcon } from '../LoginPage/GoogleIcon'
import { startGoogleSignIn } from '../../utils/googleSignIn'
import styles from './RegisterPage.module.css'
import type { LoginNotice, RegisterError } from '../../data/strings'
import type { useAuth } from '../../hooks/useAuth'
import { useStrings } from '../../hooks/useStrings'
import { setLanguage } from '../../utils/language'
import type { Language } from '../../utils/language'
import { rememberRegisteredEmail } from '../../utils/registration'
import { registerWithPassword } from '../../utils/accountAuth'

type TextField =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'password'
  | 'confirmPassword'
type Field = TextField | 'language'
type Errors = Partial<Record<Field, RegisterError>>
/* Personalisation consent isn't asked here: onboarding asks every new user, the same as Google sign-ups. */
type Form = Record<TextField, string>
// Starts empty so the user has to pick a language themselves
type LanguageChoice = Language | ''

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8
// Focus order for the first error, matching the order on screen
const FIELD_ORDER: Field[] = [
  'firstName',
  'lastName',
  'email',
  'password',
  'confirmPassword',
  'language',
]

function validate(form: Form, language: LanguageChoice): Errors {
  const errors: Errors = {}
  if (!form.firstName.trim()) errors.firstName = 'firstNameMissing'
  if (!form.lastName.trim()) errors.lastName = 'lastNameMissing'
  if (!form.email.trim()) errors.email = 'emailMissing'
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'emailInvalid'
  if (!form.password) errors.password = 'passwordMissing'
  else if (form.password.length < MIN_PASSWORD)
    errors.password = 'passwordShort'
  if (!form.confirmPassword) errors.confirmPassword = 'confirmPasswordMissing'
  else if (form.confirmPassword !== form.password)
    errors.confirmPassword = 'passwordMismatch'
  if (!language) errors.language = 'languageMissing'
  return errors
}

export function RegisterPage({ auth }: { auth: ReturnType<typeof useAuth> }) {
  const { checkingSession } = auth
  const { t } = useStrings()
  const [chosenLanguage, setChosenLanguage] = useState<LanguageChoice>('')
  const [form, setForm] = useState<Form>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [notice, setNotice] = useState<LoginNotice | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const fieldRefs = useRef<
    Partial<Record<Field, HTMLInputElement | HTMLSelectElement | null>>
  >({})

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const update = (field: TextField, value: string) =>
    setForm((current) => ({ ...current, [field]: value }))

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting || checkingSession || auth.session) return
    const found = validate(form, chosenLanguage)
    setErrors(found)
    const first = FIELD_ORDER.find((field) => found[field])
    if (first || !chosenLanguage) {
      if (first) fieldRefs.current[first]?.focus()
      return
    }
    setSubmitting(true)
    setNotice(null)
    const email = form.email.trim()
    try {
      const { data, error } = await registerWithPassword({
        ...form,
        language: chosenLanguage,
      })
      if (error) {
        if (
          error.code === 'user_already_exists' ||
          error.code === 'email_exists'
        ) {
          rememberRegisteredEmail(email)
          window.location.hash = '#login'
          return
        }
        setNotice(
          error.code === 'weak_password'
            ? 'weakPassword'
            : 'registrationFailed',
        )
        return
      }
      if (!data.session) rememberRegisteredEmail(email)
      // With an immediate session, useAuth opens the feed after profile bootstrap.
      window.location.hash = '#login'
    } catch {
      setNotice('connectionFailed')
    } finally {
      setSubmitting(false)
    }
  }

  // Google skips this form; onboarding after sign-in asks for consent and topics, as for email sign-ups.
  const onGoogle = async () => {
    setNotice('openingGoogle')
    if (!(await startGoogleSignIn())) setNotice('googleFailed')
  }

  const setRef =
    (field: Field) => (element: HTMLInputElement | HTMLSelectElement | null) => {
      fieldRefs.current[field] = element
    }

  const describedBy = (field: Field, hint?: string) =>
    [hint, errors[field] && `register-${field}-error`]
      .filter(Boolean)
      .join(' ') || undefined

  const errorText = (field: Field) => {
    const error = errors[field]
    return (
      error && (
        <p id={`register-${field}-error`} className={styles.error}>
          {t.register.errors[error]}
        </p>
      )
    )
  }

  // Eye toggle inside a password field; each field reveals on its own
  const revealButton = (
    shown: boolean,
    setShown: (update: (value: boolean) => boolean) => void,
  ) => (
    <button
      type="button"
      className={styles.reveal}
      onClick={() => setShown((value) => !value)}
      aria-label={shown ? t.login.hidePassword : t.login.showPassword}
      aria-pressed={shown}
    >
      {shown ? (
        <Eye size={20} aria-hidden="true" />
      ) : (
        <EyeOff size={20} aria-hidden="true" />
      )}
    </button>
  )

  const textField = (
    field: Exclude<TextField, 'password' | 'confirmPassword'>,
    label: string,
    autoComplete: string,
    type = 'text',
  ) => (
    <div className={styles.field}>
      <label htmlFor={`register-${field}`} className={styles.label}>
        {label}
      </label>
      <input
        ref={setRef(field)}
        id={`register-${field}`}
        className={styles.input}
        type={type}
        autoComplete={autoComplete}
        inputMode={type === 'email' ? 'email' : undefined}
        value={form[field]}
        onChange={(event) => update(field, event.target.value)}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={describedBy(field)}
      />
      {errorText(field)}
    </div>
  )

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Logo />
        <a href="#" className={styles.back}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t.common.backToFeed}
        </a>
      </header>

      <main className={styles.main}>
        <div className={styles.card}>
          <h1 ref={headingRef} className={styles.title} tabIndex={-1}>
            {t.register.title}
          </h1>
          <p className={styles.intro}>{t.register.intro}</p>
          {auth.session && <a href="#profile">{t.profile.managePassword}</a>}

          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <div className={styles.nameRow}>
              {textField('firstName', t.register.firstName, 'given-name')}
              {textField('lastName', t.register.lastName, 'family-name')}
            </div>

            {textField('email', t.register.email, 'email', 'email')}

            <div className={styles.field}>
              <label htmlFor="register-password" className={styles.label}>
                {t.register.password}
              </label>
              <div className={styles.passwordWrap}>
                <input
                  ref={setRef('password')}
                  id="register-password"
                  className={styles.input}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD}
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={describedBy(
                    'password',
                    'register-password-hint',
                  )}
                />
                {revealButton(showPassword, setShowPassword)}
              </div>
              <p id="register-password-hint" className={styles.hint}>
                {t.register.passwordHint}
              </p>
              {errorText('password')}
            </div>

            <div className={styles.field}>
              <label
                htmlFor="register-confirmPassword"
                className={styles.label}
              >
                {t.register.confirmPassword}
              </label>
              <div className={styles.passwordWrap}>
                <input
                  ref={setRef('confirmPassword')}
                  id="register-confirmPassword"
                  className={styles.input}
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(event) =>
                    update('confirmPassword', event.target.value)
                  }
                  aria-invalid={errors.confirmPassword ? true : undefined}
                  aria-describedby={describedBy('confirmPassword')}
                />
                {revealButton(showConfirmPassword, setShowConfirmPassword)}
              </div>
              {errorText('confirmPassword')}
            </div>

            <div className={styles.field}>
              <label htmlFor="register-language" className={styles.label}>
                {t.register.language}
              </label>
              <select
                ref={setRef('language')}
                id="register-language"
                className={styles.select}
                value={chosenLanguage}
                onChange={(event) => {
                  const next = event.target.value as Language
                  setChosenLanguage(next)
                  setErrors((current) => ({ ...current, language: undefined }))
                  void setLanguage(next)
                }}
                required
                aria-invalid={errors.language ? true : undefined}
                aria-describedby={describedBy(
                  'language',
                  'register-language-hint',
                )}
              >
                <option value="" disabled>
                  {t.register.languagePlaceholder}
                </option>
                {/* Each language is named in itself, so it can be found whatever is selected */}
                <option value="en" lang="en">
                  English
                </option>
                <option value="nl" lang="nl">
                  Nederlands
                </option>
              </select>
              <p id="register-language-hint" className={styles.hint}>
                {t.register.languageHint}
              </p>
              {errorText('language')}
            </div>

            <button
              type="submit"
              className={styles.submit}
              disabled={submitting || checkingSession || !!auth.session}
            >
              {t.register.submit}
            </button>
          </form>

          <p className={styles.divider}>
            <span>{t.login.or}</span>
          </p>

          <button
            type="button"
            className={styles.google}
            onClick={onGoogle}
            disabled={checkingSession || submitting || !!auth.session}
          >
            <GoogleIcon />
            {t.login.continueWithGoogle}
          </button>

          <p className={styles.notice} role="status">
            {notice && t.login.notices[notice]}
          </p>

          <p className={styles.signUp}>
            {t.register.haveAccount}{' '}
            <a href="#login" className={styles.smallLink}>
              {t.common.logIn}
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}
