/*
 * Every label the app shows, in English and Dutch. The profile page picks the
 * language; components read the labels with useStrings().
 * Dutch is typed against English, so a missing translation fails the build.
 */
import type { Topic } from '../types'
import type { Language } from '../utils/language'

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

const en = {
  /** For dates, e.g. "4 Nov" */
  locale: 'en-GB',
  common: {
    backToFeed: 'Back to feed',
    logIn: 'Log in',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
    checkingSession: 'Checking your session…',
    opensInNewTab: '(opens in a new tab)',
  },
  /** Messages from useAuth while signing in or out */
  auth: {
    signInFailed:
      'We could not finish signing you in. Please refresh to try again.',
    signOutFailed: 'Could not sign out. Please try again.',
  },
  nav: {
    home: 'Virtual News Anchor – home',
    searchLabel: 'Search news',
    searchPlaceholder: 'Search titles',
    main: 'Main',
    forYou: 'For You',
    explore: 'Explore',
    topics: 'Topics',
    closeTopics: 'Close topics',
    viewProfile: ', view profile',
    profile: 'Profile',
  },
  topics: {
    Technology: 'Technology',
    Sports: 'Sports',
    Politics: 'Politics',
    Entertainment: 'Entertainment',
    Science: 'Science',
    World: 'World',
    Business: 'Business',
  } as Record<Topic, string>,
  login: {
    intro: 'Welcome back. Your morning briefing is waiting.',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot password?',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    or: 'or',
    continueWithGoogle: 'Continue with Google',
    newHere: 'New to Virtual News Anchor?',
    createAccount: 'Create an account',
    errors: {
      emailMissing: 'Enter your email address.',
      emailInvalid: 'Enter an email address like name@example.com.',
      passwordMissing: 'Enter your password.',
    },
    notices: {
      openingGoogle: 'Opening Google sign-in…',
      googleFailed: 'Could not start Google sign-in. Please try again.',
      registered:
        'Check your inbox for a confirmation link, or log in using your usual method.',
      loginFailed:
        'Could not log in. Check your email and password and try again.',
      weakPassword: 'Please choose a stronger password and try again.',
      registrationFailed:
        'Could not create your account. If you already registered, try logging in.',
      connectionFailed:
        'Could not reach the sign-in service. Please try again.',
    },
  },
  register: {
    title: 'Create an account',
    intro: 'Tell Nova what you care about and get a briefing made for you.',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email',
    password: 'Password',
    passwordHint: 'At least 8 characters.',
    confirmPassword: 'Repeat password',
    language: 'Language',
    languageHint: 'Used for every label in the app and for Nova’s answers.',
    submit: 'Create account',
    haveAccount: 'Already have an account?',
    errors: {
      firstNameMissing: 'Enter your first name.',
      lastNameMissing: 'Enter your last name.',
      emailMissing: 'Enter your email address.',
      emailInvalid: 'Enter an email address like name@example.com.',
      passwordMissing: 'Choose a password.',
      passwordShort: 'Use at least 8 characters.',
      confirmPasswordMissing: 'Repeat your password.',
      passwordMismatch: 'The passwords do not match.',
    },
  },
  /** The onboarding pop-up's two slides: consentPrompt, then topicPrefs */
  onboarding: {
    /** e.g. "Step 1 of 2" */
    step: (step: number, total: number) => `Step ${step} of ${total}`,
    back: 'Back',
  },
  /** Onboarding slide 1: Accept or Deny personalisation */
  consentPrompt: {
    title: 'Personalise your news?',
    text: 'Virtual News Anchor can use your reading activity and topic preferences to pick the news in your For You feed. If you deny, you get the same news as everyone else and nothing you do is used to personalise it. You can change this any time in your profile.',
    accept: 'Accept',
    deny: 'Deny',
    saveFailed: 'Could not save your choice. Please try again.',
  },
  /**
   * Names for the database tags (GET /tags), keyed by the tag name in lower
   * case. Read with tagLabel(); a tag missing here shows its database name.
   */
  tags: {
    politics: 'Politics',
    technology: 'Technology',
    sports: 'Sports',
    climate: 'Climate',
    economy: 'Economy',
    health: 'Health',
    entertainment: 'Entertainment',
    'social issues': 'Social issues',
    culture: 'Culture',
    science: 'Science',
    domestic: 'Domestic',
    international: 'International',
  } as Record<string, string | undefined>,
  topicPrefs: {
    title: 'What news do you want?',
    intro:
      'Pick up to 3 topics you like and up to 3 you’d rather see less of. A topic can be in only one list. You can only choose these once.',
    liked: 'Liked topics',
    likedHint: 'You’ll see more of these.',
    disliked: 'Disliked topics',
    dislikedHint: 'You’ll see less of these.',
    /** Shown under each list, e.g. "2 of 3 chosen" */
    chosen: (count: number, max: number) => `${count} of ${max} chosen`,
    limitReached: '(limit reached)',
    inLiked: '(already in liked topics)',
    inDisliked: '(already in disliked topics)',
    save: 'Save topics',
    saving: 'Saving…',
    saveFailed: 'Could not save your topics. Please try again.',
    skip: 'Skip for now',
    tagsLoading: 'Loading topics…',
    tagsFailed: 'We couldn’t load the topics.',
    retry: 'Try again',
  },
  profile: {
    title: 'Profile',
    language: 'Language',
    languageHint: 'Used for every label in the app and for Nova’s answers.',
    languageSaveFailed: 'Could not save your language. Please try again.',
    accountActions: 'Account actions',
    personalisation: 'Personalisation',
    personalisationLabel: 'Personalise my For You feed',
    personalisationOn:
      'Your reading activity and topics are used to pick your news.',
    personalisationOff:
      'You see the same news as everyone else. Turning this off deletes your likes and reading activity; your topics are kept.',
    personalisationSaveFailed: 'Could not save your choice. Please try again.',
    authMethods: 'Authentication Methods',
    googleStatus: {
      checking: 'Checking Google connection…',
      connected: 'Google connected',
      disconnected: 'Google not connected',
      unavailable: 'Could not verify the Google connection.',
    },
    retryMethods: 'Check again',
    passwordHint:
      'Set or change your password here to sign in with your email address.',
    managePassword: 'Manage Password',
    connectGoogle: 'Connect Google Account',
    verificationCode: 'Enter the verification code Supabase sent you',
    linkResult: {
      linked: 'Google is connected to this account.',
      conflict:
        'That Google account is already connected to another account. Choose a different Google account.',
      disabled:
        'Connecting Google is disabled for this project. Contact the administrator.',
      failed:
        'Google could not be connected. Sign in again and retry from Profile.',
    },
    newPassword: 'New password',
    currentPassword: 'Current password',
    confirmPassword: 'Confirm new password',
    addPassword: 'Add password login',
    changePassword: 'Change password',
    passwordEnabled: 'Email and password login enabled',
    passwordUnavailable:
      'Could not verify password status. Check again to manage your password.',
    setPassword: 'Save password',
    passwordResult: {
      saved: 'Password saved successfully.',
      mismatch: 'Your new passwords do not match.',
      incorrect: 'Check your current password and try again.',
      failed:
        'Could not save the password. Check your verification code or sign in again and retry.',
    },
    notLoggedIn: {
      before: 'You’re not logged in. ',
      link: 'Log in',
      after: ' to see your profile.',
    },
  },
  feed: {
    skipToFeed: 'Skip to feed',
    label: 'For You feed',
    loading: 'Nova is gathering today’s articles for you…',
    loadFailed: 'We couldn’t load the news right now.',
    retry: 'Try again',
    caughtUp: 'You’re all caught up for this morning.',
    empty: 'There are no stories yet. Check back soon.',
    loadingMore: 'Loading more stories…',
    loadMoreFailed: 'We couldn’t load more stories.',
  },
  explore: {
    title: 'Explore',
    subtitle: 'Discover news beyond your usual topics.',
    skipToContent: 'Skip to Explore',
    filtersLabel: 'Filter articles',
    all: 'All',
    filter: 'Filter',
    filterCount: (count: number) =>
      `Filter, ${plural(count, 'tag', 'tags')} selected`,
    filterByTags: 'Filter by tags',
    filterHint: 'Shows stories with any of the selected tags.',
    removeTag: (tag: string) => `Remove filter: ${tag}`,
    clearFilters: 'Clear all',
    done: 'Done',
    tagsLoading: 'Loading tags…',
    tagsFailed: 'We couldn’t load the tags.',
    loading: 'Loading articles…',
    loadFailed: 'We couldn’t load articles right now.',
    loadingMore: 'Loading more articles…',
    loadMoreFailed: 'We couldn’t load more articles.',
    retry: 'Try again',
    empty: (filter: string) =>
      `Nothing in ${filter} right now — try another topic.`,
    emptyAll: 'Nothing to explore right now. Check back soon.',
    showAll: 'Show all',
    searchSummary: (query: string, tags: string | null) =>
      `Titles with “${query}” in ${tags ?? 'all topics'}`,
    searchEmpty: (query: string, tags: string | null) =>
      `No titles with “${query}” in ${tags ?? 'any topic'}.`,
    clearSearchShort: 'Clear search',
    searchAllTopics: 'Search all topics',
    readerLabel: 'Stories from Explore',
    backToExplore: 'Back to Explore',
    readerEnd: 'You’ve seen everything in Explore.',
    explainer: 'Explainer',
  },
  briefing: {
    label: 'Nova · your news anchor',
    greeting: (
      firstName: string | undefined,
      forYou: number,
      dontMiss: number,
    ) =>
      `Morning, ${firstName ?? 'there'}. ${plural(forYou, 'article', 'articles')} picked for you, plus ${dontMiss} you shouldn’t miss.`,
    opened: (opened: number, total: number) =>
      `${opened} of ${total} articles opened. `,
    meta: (minutes: number, updatedAt: string) =>
      `About ${minutes} min · updated ${updatedAt}`,
    dismiss: 'Dismiss Nova’s briefing',
  },
  post: {
    hiddenLabel: (title: string) => `Hidden: ${title}`,
    hidden: 'Hidden',
    hiddenText: 'You’ll see fewer articles like this.',
    undo: 'Undo',
    verifiedPublisher: 'Verified publisher',
    byAuthor: (author: string) => `By ${author} · `,
    location: 'Location: ',
    tags: 'Tags',
    scope: { domestic: 'Domestic news', international: 'International news' },
    moreOptions: 'More options',
    postOptions: 'Post options',
    notInterested: 'Not interested',
    notInterestedHint: 'Show fewer articles like this',
    translate: 'Translate',
    translateHint: 'Show this story in English',
    translating: 'Translating…',
    translateFailed: 'This story couldn’t be translated. Try again later.',
    timeAgo: {
      justNow: 'Just now',
      minutes: (n: number) => `${n}m ago`,
      hours: (n: number) => `${n}h ago`,
      days: (n: number) => `${n}d ago`,
    },
    parts: {
      whatHappened: 'What happened',
      why: 'AI Summary',
      context: 'Original Article',
      readMore: 'Read more',
    },
    carousel: {
      roleCarousel: 'carousel',
      rolePart: 'part',
      label: (title: string, count: number) =>
        `${title}, in ${count} parts. Use the left and right arrow keys to move.`,
      partLabel: (n: number, count: number, label: string) =>
        `${n} of ${count}: ${label}`,
      announce: (n: number, count: number, label: string) =>
        `Part ${n} of ${count}: ${label}`,
      previous: (label: string) => `Previous: ${label}`,
      next: (label: string) => `Next: ${label}`,
    },
    reactions: {
      group: 'Reactions',
      like: 'Like',
      dislike: 'Dislike',
      notInterested: 'Not interested – show less like this',
      share: 'Share',
      linkCopied: 'Link copied',
      save: 'Save',
      saved: 'Saved',
    },
    why: {
      notExplained: 'Nova hasn’t explained this one yet',
      readNextSlide:
        'Until then, you can read the background on the next slide.',
      readOnPublisher: (publisher: string) =>
        `The full text isn’t available here yet. Read it on ${publisher}.`,
      background: 'Background:',
      aiSummary: (sources: number) =>
        `AI summary from ${plural(sources, 'source', 'sources')}`,
      notCompared: 'Nova hasn’t compared this article with other sources yet.',
    },
    readMore: {
      fullStoryOn: (publisher: string) => `Full article on ${publisher}`,
      minRead: (minutes: number) => `${minutes} min read`,
      readArticle: 'Read the article',
      alsoCovered: (count: number) =>
        `Also covered by ${plural(count, 'other source', 'other sources')}`,
      coverageLoading: 'Loading the other sources…',
      coverageFailed: 'Couldn’t load the other sources.',
      retry: 'Try again',
      stillCurious: 'Still curious? Ask Nova',
    },
  },
  nova: {
    askNova: 'Ask Nova',
    conversation: 'Conversation with Nova',
    storyOnly:
      'Nova answers using only the original articles linked to this story, not other sources. Follow-up questions can refer to your last two questions.',
    missingText:
      'Ask Nova is unavailable because this story has no linked articles.',
    youAsked: 'You asked: ',
    novaReplied: 'Nova replied: ',
    notAnswered: 'Not answered from this story’s articles',
    sources: 'Sources:',
    notCertain: 'Not certain:',
    checking: 'Nova is checking the story’s articles…',
    inputLabel: 'Ask Nova about this story',
    placeholder: 'Ask Nova anything…',
    send: 'Send question to Nova',
    suggestions: 'Suggested questions',
    errors: {
      unreachable:
        'Cannot reach the AI service. Check that the backend is running.',
      invalidRequest:
        'The question is invalid, or this story’s articles are too long for Nova.',
      notFound: 'This story is no longer available.',
      modelUnavailable: 'The AI model is unavailable. Please try again later.',
      failed: 'Nova could not answer right now. Please try again.',
      invalidResponse: 'The AI service returned an invalid response.',
    },
  },
}

export type Strings = typeof en
export type AuthStatus = keyof Strings['auth']
export type LoginError = keyof Strings['login']['errors']
export type LoginNotice = keyof Strings['login']['notices']
export type RegisterError = keyof Strings['register']['errors']
export type NovaErrorCode = keyof Strings['nova']['errors']

const nl: Strings = {
  locale: 'nl-NL',
  common: {
    backToFeed: 'Terug naar de feed',
    logIn: 'Inloggen',
    signOut: 'Uitloggen',
    signingOut: 'Bezig met uitloggen…',
    checkingSession: 'Je sessie wordt gecontroleerd…',
    opensInNewTab: '(opent in een nieuw tabblad)',
  },
  auth: {
    signInFailed:
      'We konden het inloggen niet afronden. Vernieuw de pagina om het opnieuw te proberen.',
    signOutFailed: 'Uitloggen is niet gelukt. Probeer het opnieuw.',
  },
  nav: {
    home: 'Virtual News Anchor – startpagina',
    searchLabel: 'Zoeken in het nieuws',
    searchPlaceholder: 'Zoek in titels',
    main: 'Hoofdmenu',
    forYou: 'Voor jou',
    explore: 'Ontdekken',
    topics: 'Onderwerpen',
    closeTopics: 'Onderwerpen sluiten',
    viewProfile: ', profiel bekijken',
    profile: 'Profiel',
  },
  topics: {
    Technology: 'Technologie',
    Sports: 'Sport',
    Politics: 'Politiek',
    Entertainment: 'Entertainment',
    Science: 'Wetenschap',
    World: 'Wereld',
    Business: 'Economie',
  },
  login: {
    intro: 'Welkom terug. Je ochtendbriefing staat klaar.',
    email: 'E-mailadres',
    password: 'Wachtwoord',
    forgotPassword: 'Wachtwoord vergeten?',
    showPassword: 'Wachtwoord tonen',
    hidePassword: 'Wachtwoord verbergen',
    or: 'of',
    continueWithGoogle: 'Doorgaan met Google',
    newHere: 'Nieuw bij Virtual News Anchor?',
    createAccount: 'Account aanmaken',
    errors: {
      emailMissing: 'Vul je e-mailadres in.',
      emailInvalid: 'Vul een e-mailadres in zoals naam@voorbeeld.nl.',
      passwordMissing: 'Vul je wachtwoord in.',
    },
    notices: {
      openingGoogle: 'Inloggen met Google wordt geopend…',
      googleFailed:
        'Inloggen met Google kon niet worden gestart. Probeer het opnieuw.',
      registered:
        'Controleer je inbox voor een bevestigingslink of log in op de gebruikelijke manier.',
      loginFailed:
        'Inloggen is mislukt. Controleer je e-mailadres en wachtwoord en probeer het opnieuw.',
      weakPassword: 'Kies een sterker wachtwoord en probeer het opnieuw.',
      registrationFailed:
        'Je account aanmaken is mislukt. Probeer in te loggen als je al geregistreerd bent.',
      connectionFailed:
        'De inlogservice is niet bereikbaar. Probeer het opnieuw.',
    },
  },
  register: {
    title: 'Account aanmaken',
    intro: 'Vertel Nova wat je interesseert en krijg een briefing op maat.',
    firstName: 'Voornaam',
    lastName: 'Achternaam',
    email: 'E-mailadres',
    password: 'Wachtwoord',
    passwordHint: 'Minstens 8 tekens.',
    confirmPassword: 'Herhaal wachtwoord',
    language: 'Taal',
    languageHint:
      'Geldt voor alle teksten in de app en voor de antwoorden van Nova.',
    submit: 'Account aanmaken',
    haveAccount: 'Heb je al een account?',
    errors: {
      firstNameMissing: 'Vul je voornaam in.',
      lastNameMissing: 'Vul je achternaam in.',
      emailMissing: 'Vul je e-mailadres in.',
      emailInvalid: 'Vul een e-mailadres in zoals naam@voorbeeld.nl.',
      passwordMissing: 'Kies een wachtwoord.',
      passwordShort: 'Gebruik minstens 8 tekens.',
      confirmPasswordMissing: 'Herhaal je wachtwoord.',
      passwordMismatch: 'De wachtwoorden komen niet overeen.',
    },
  },
  onboarding: {
    step: (step, total) => `Stap ${step} van ${total}`,
    back: 'Terug',
  },
  consentPrompt: {
    title: 'Je nieuws personaliseren?',
    text: 'Virtual News Anchor kan je leesgedrag en voorkeuren voor onderwerpen gebruiken om het nieuws in je Voor jou-feed te kiezen. Als je weigert, krijg je hetzelfde nieuws als iedereen en wordt niets wat je doet gebruikt om het te personaliseren. Je kunt dit altijd wijzigen in je profiel.',
    accept: 'Accepteren',
    deny: 'Weigeren',
    saveFailed: 'Je keuze kon niet worden opgeslagen. Probeer het opnieuw.',
  },
  tags: {
    politics: 'Politiek',
    technology: 'Technologie',
    sports: 'Sport',
    climate: 'Klimaat',
    economy: 'Economie',
    health: 'Gezondheid',
    entertainment: 'Entertainment',
    'social issues': 'Maatschappij',
    culture: 'Cultuur',
    science: 'Wetenschap',
    domestic: 'Binnenland',
    international: 'Buitenland',
  },
  topicPrefs: {
    title: 'Welk nieuws wil je zien?',
    intro:
      'Kies maximaal 3 onderwerpen die je leuk vindt en maximaal 3 waar je minder van wilt zien. Een onderwerp kan maar in één lijst staan. Je kunt dit maar één keer kiezen.',
    liked: 'Leuke onderwerpen',
    likedHint: 'Hier zie je meer van.',
    disliked: 'Minder leuke onderwerpen',
    dislikedHint: 'Hier zie je minder van.',
    chosen: (count, max) => `${count} van ${max} gekozen`,
    limitReached: '(maximum bereikt)',
    inLiked: '(staat al bij leuke onderwerpen)',
    inDisliked: '(staat al bij minder leuke onderwerpen)',
    save: 'Onderwerpen opslaan',
    saving: 'Opslaan…',
    saveFailed:
      'Je onderwerpen konden niet worden opgeslagen. Probeer het opnieuw.',
    skip: 'Nu overslaan',
    tagsLoading: 'Onderwerpen worden geladen…',
    tagsFailed: 'We konden de onderwerpen niet laden.',
    retry: 'Opnieuw proberen',
  },
  profile: {
    title: 'Profiel',
    language: 'Taal',
    languageHint:
      'Geldt voor alle teksten in de app en voor de antwoorden van Nova.',
    languageSaveFailed:
      'Je taal kon niet worden opgeslagen. Probeer het opnieuw.',
    accountActions: 'Accountacties',
    personalisation: 'Personalisatie',
    personalisationLabel: 'Mijn Voor jou-feed personaliseren',
    personalisationOn:
      'Je leesgedrag en onderwerpen worden gebruikt om je nieuws te kiezen.',
    personalisationOff:
      'Je ziet hetzelfde nieuws als iedereen. Als je dit uitzet, worden je likes en leesgedrag verwijderd; je onderwerpen blijven bewaard.',
    personalisationSaveFailed:
      'Je keuze kon niet worden opgeslagen. Probeer het opnieuw.',
    authMethods: 'Inlogmethoden',
    googleStatus: {
      checking: 'Google-koppeling controleren…',
      connected: 'Google gekoppeld',
      disconnected: 'Google niet gekoppeld',
      unavailable: 'De Google-koppeling kon niet worden gecontroleerd.',
    },
    retryMethods: 'Opnieuw controleren',
    passwordHint:
      'Stel hier je wachtwoord in of wijzig het om met je e-mailadres in te loggen.',
    managePassword: 'Wachtwoord beheren',
    connectGoogle: 'Google-account koppelen',
    verificationCode:
      'Voer de verificatiecode in die Supabase je heeft gestuurd',
    linkResult: {
      linked: 'Google is gekoppeld aan dit account.',
      conflict:
        'Dit Google-account is al gekoppeld aan een ander account. Kies een ander Google-account.',
      disabled:
        'Google koppelen is uitgeschakeld voor dit project. Neem contact op met de beheerder.',
      failed:
        'Google koppelen is mislukt. Log opnieuw in en probeer het via Profiel.',
    },
    newPassword: 'Nieuw wachtwoord',
    currentPassword: 'Huidig wachtwoord',
    confirmPassword: 'Bevestig het nieuwe wachtwoord',
    addPassword: 'Inloggen met wachtwoord instellen',
    changePassword: 'Wachtwoord wijzigen',
    passwordEnabled: 'Inloggen met e-mail en wachtwoord ingeschakeld',
    passwordUnavailable:
      'De wachtwoordstatus kon niet worden gecontroleerd. Probeer het opnieuw.',
    setPassword: 'Wachtwoord opslaan',
    passwordResult: {
      saved: 'Je wachtwoord is opgeslagen.',
      mismatch: 'Je nieuwe wachtwoorden komen niet overeen.',
      incorrect: 'Controleer je huidige wachtwoord en probeer het opnieuw.',
      failed:
        'Opslaan is mislukt. Controleer je verificatiecode of log opnieuw in.',
    },
    notLoggedIn: {
      before: 'Je bent niet ingelogd. ',
      link: 'Log in',
      after: ' om je profiel te zien.',
    },
  },
  feed: {
    skipToFeed: 'Naar de feed',
    label: 'Voor jou-feed',
    loading: 'Nova verzamelt de verhalen van vandaag…',
    loadFailed: 'We konden het nieuws nu niet laden.',
    retry: 'Opnieuw proberen',
    caughtUp: 'Je bent helemaal bij voor vanochtend.',
    empty: 'Er zijn nog geen verhalen. Kom straks terug.',
    loadingMore: 'Meer verhalen laden…',
    loadMoreFailed: 'We konden niet meer verhalen laden.',
  },
  explore: {
    title: 'Ontdekken',
    subtitle: 'Ontdek nieuws buiten je vaste onderwerpen.',
    skipToContent: 'Naar Ontdekken',
    filtersLabel: 'Artikelen filteren',
    all: 'Alles',
    filter: 'Filter',
    filterCount: (count) =>
      `Filter, ${plural(count, 'tag', 'tags')} geselecteerd`,
    filterByTags: 'Filteren op tags',
    filterHint: 'Toont verhalen met minstens één van de gekozen tags.',
    removeTag: (tag) => `Filter verwijderen: ${tag}`,
    clearFilters: 'Alles wissen',
    done: 'Klaar',
    tagsLoading: 'Tags worden geladen…',
    tagsFailed: 'We konden de tags niet laden.',
    loading: 'Artikelen worden geladen…',
    loadFailed: 'We konden de artikelen nu niet laden.',
    loadingMore: 'Meer artikelen laden…',
    loadMoreFailed: 'We konden niet meer artikelen laden.',
    retry: 'Opnieuw proberen',
    empty: (filter) => `Nu niets in ${filter} — probeer een ander onderwerp.`,
    emptyAll: 'Er is nu niets te ontdekken. Kom straks terug.',
    showAll: 'Alles tonen',
    searchSummary: (query, tags) =>
      `Titels met ‘${query}’ in ${tags ?? 'alle onderwerpen'}`,
    searchEmpty: (query, tags) =>
      `Geen titels met ‘${query}’ in ${tags ?? 'welk onderwerp dan ook'}.`,
    clearSearchShort: 'Zoekopdracht wissen',
    searchAllTopics: 'Zoek in alle onderwerpen',
    readerLabel: 'Verhalen uit Ontdekken',
    backToExplore: 'Terug naar Ontdekken',
    readerEnd: 'Je hebt alles in Ontdekken gezien.',
    explainer: 'Uitleg',
  },
  briefing: {
    label: 'Nova · je nieuwslezer',
    greeting: (firstName, forYou, dontMiss) =>
      `Goedemorgen${firstName ? `, ${firstName}` : ''}. ${plural(forYou, 'verhaal', 'verhalen')} voor je uitgekozen, plus ${dontMiss} die je niet mag missen.`,
    opened: (opened, total) => `${opened} van ${total} verhalen geopend. `,
    meta: (minutes, updatedAt) =>
      `Ongeveer ${minutes} min · bijgewerkt om ${updatedAt}`,
    dismiss: 'Briefing van Nova sluiten',
  },
  post: {
    hiddenLabel: (title) => `Verborgen: ${title}`,
    hidden: 'Verborgen',
    hiddenText: 'Je ziet minder verhalen zoals dit.',
    undo: 'Ongedaan maken',
    verifiedPublisher: 'Geverifieerde uitgever',
    byAuthor: (author) => `Door ${author} · `,
    location: 'Locatie: ',
    tags: 'Tags',
    scope: {
      domestic: 'Binnenlands nieuws',
      international: 'Buitenlands nieuws',
    },
    moreOptions: 'Meer opties',
    postOptions: 'Berichtopties',
    notInterested: 'Niet geïnteresseerd',
    notInterestedHint: 'Toon minder verhalen zoals dit',
    translate: 'Vertalen',
    translateHint: 'Toon dit verhaal in het Engels',
    translating: 'Bezig met vertalen…',
    translateFailed:
      'Dit verhaal kon niet worden vertaald. Probeer het later opnieuw.',
    timeAgo: {
      justNow: 'Zojuist',
      minutes: (n) => `${n} min geleden`,
      hours: (n) => `${n} uur geleden`,
      days: (n) => `${plural(n, 'dag', 'dagen')} geleden`,
    },
    parts: {
      whatHappened: 'Wat er gebeurde',
      why: 'Waarom het ertoe doet',
      context: 'Achtergrond',
      readMore: 'Lees meer',
    },
    carousel: {
      roleCarousel: 'carrousel',
      rolePart: 'deel',
      label: (title, count) =>
        `${title}, in ${count} delen. Gebruik de pijltjestoetsen links en rechts om te bladeren.`,
      partLabel: (n, count, label) => `${n} van ${count}: ${label}`,
      announce: (n, count, label) => `Deel ${n} van ${count}: ${label}`,
      previous: (label) => `Vorige: ${label}`,
      next: (label) => `Volgende: ${label}`,
    },
    reactions: {
      group: 'Reacties',
      like: 'Vind ik leuk',
      dislike: 'Vind ik niet leuk',
      notInterested: 'Niet geïnteresseerd – toon minder zoals dit',
      share: 'Delen',
      linkCopied: 'Link gekopieerd',
      save: 'Opslaan',
      saved: 'Opgeslagen',
    },
    why: {
      notExplained: 'Nova heeft dit verhaal nog niet uitgelegd',
      readNextSlide:
        'Tot die tijd kun je de achtergrond op de volgende dia lezen.',
      readOnPublisher: (publisher) =>
        `De volledige tekst is hier nog niet beschikbaar. Lees het op ${publisher}.`,
      background: 'Achtergrond:',
      aiSummary: (sources) =>
        `AI-samenvatting uit ${plural(sources, 'bron', 'bronnen')}`,
      notCompared:
        'Nova heeft dit artikel nog niet met andere bronnen vergeleken.',
    },
    readMore: {
      fullStoryOn: (publisher) => `Volledig verhaal op ${publisher}`,
      minRead: (minutes) => `${minutes} min lezen`,
      readArticle: 'Lees het artikel',
      alsoCovered: (count) =>
        `Ook gemeld door ${plural(count, 'andere bron', 'andere bronnen')}`,
      coverageLoading: 'De andere bronnen laden…',
      coverageFailed: 'De andere bronnen konden niet worden geladen.',
      retry: 'Opnieuw proberen',
      stillCurious: 'Nog nieuwsgierig? Vraag het Nova',
    },
  },
  nova: {
    askNova: 'Vraag het Nova',
    conversation: 'Gesprek met Nova',
    storyOnly:
      'Nova antwoordt alleen op basis van de originele artikelen bij dit verhaal, niet op basis van andere bronnen. Vervolgvragen kunnen verwijzen naar je laatste twee vragen.',
    missingText:
      'Vraag het Nova is niet beschikbaar omdat dit verhaal geen gekoppelde artikelen heeft.',
    youAsked: 'Jij vroeg: ',
    novaReplied: 'Nova antwoordde: ',
    notAnswered: 'Niet beantwoord op basis van de artikelen bij dit verhaal',
    sources: 'Bronnen:',
    notCertain: 'Niet zeker:',
    checking: 'Nova controleert de artikelen bij dit verhaal…',
    inputLabel: 'Vraag Nova iets over dit verhaal',
    placeholder: 'Vraag Nova wat je wilt…',
    send: 'Vraag naar Nova sturen',
    suggestions: 'Voorgestelde vragen',
    errors: {
      unreachable:
        'De AI-service is niet bereikbaar. Controleer of de backend draait.',
      invalidRequest:
        'De vraag is ongeldig, of de artikelen bij dit verhaal zijn te lang voor Nova.',
      notFound: 'Dit verhaal is niet meer beschikbaar.',
      modelUnavailable:
        'Het AI-model is niet beschikbaar. Probeer het later opnieuw.',
      failed: 'Nova kon nu geen antwoord geven. Probeer het opnieuw.',
      invalidResponse: 'De AI-service gaf een ongeldig antwoord.',
    },
  },
}

export const STRINGS: Record<Language, Strings> = { en, nl }
