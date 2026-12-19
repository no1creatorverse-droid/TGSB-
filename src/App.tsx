import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Globe2,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { supabase, supabaseConfigured } from './lib/supabase';

const districts = [
  'Adilabad',
  'Bhadradri Kothagudem',
  'Hanumakonda',
  'Hyderabad',
  'Jagtial',
  'Jangaon',
  'Jayashankar Bhupalpally',
  'Jogulamba Gadwal',
  'Kamareddy',
  'Karimnagar',
  'Khammam',
  'Kumuram Bheem Asifabad',
  'Mahabubabad',
  'Mahabubnagar',
  'Mancherial',
  'Medak',
  'Medchal-Malkajgiri',
  'Mulugu',
  'Nagarkurnool',
  'Nalgonda',
  'Narayanpet',
  'Nirmal',
  'Nizamabad',
  'Peddapalli',
  'Rajanna Sircilla',
  'Rangareddy',
  'Sangareddy',
  'Siddipet',
  'Suryapet',
  'Vikarabad',
  'Wanaparthy',
  'Warangal',
  'Yadadri Bhuvanagiri',
];

const coursesByCategory: Record<string, string[]> = {
  School: ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10 (SSC)'],
  Intermediate: ['MPC', 'BiPC', 'CEC', 'MEC', 'HEC'],
  ITI: [
    'Mechanic Diesel',
    'Electrician',
    'Fitter',
    'Electronics Mechanic',
    'Motor Vehicle Mechanic',
    'Welder',
    'COPA',
    'Other recognized trade',
  ],
  Polytechnic: ['Computer Engineering', 'Electronics and Communication', 'Civil', 'Mechanical', 'Electrical'],
  Diploma: ['Computer Engineering', 'Electronics and Communication', 'Civil', 'Mechanical', 'Other diploma'],
  Degree: ['B.Sc', 'B.Com', 'B.A', 'Other degree'],
  'B.Tech': ['CSE', 'ECE', 'EEE', 'Civil', 'Mechanical', 'Other branch'],
  'NEET preparation': ['NEET UG'],
  'JEE preparation': ['JEE Main', 'JEE Advanced'],
  'Other competitive examinations': ['TSPSC', 'TET/DSC', 'Police recruitment', 'Other examination'],
};

const categories = Object.keys(coursesByCategory);
const studentCategories = ['General', 'BC', 'SC', 'ST', 'EWS', 'Minority', 'Prefer not to say'];
const institutionTypes = ['School', 'Junior college', 'ITI', 'Polytechnic', 'Degree college', 'Engineering college', 'Other'];
const languages = ['Telugu', 'English', 'Urdu'];

type Profile = {
  id: string;
  student_id: string;
  full_name: string;
  guardian_name: string;
  mobile_number: string;
  mobile_verified: string;
  date_of_birth: string;
  education_level: string;
  category: string;
  course_class_trade: string;
  year_semester: string;
  district: string;
  mandal: string;
  institution_name: string;
  institution_type: string;
  medium: string;
  photo_reference_id: string | null;
  guardian_consent: boolean;
  account_status: string;
  google_sheets_sync_status: 'pending' | 'synced' | 'failed';
};

type Registration = {
  fullName: string;
  guardianName: string;
  mobile: string;
  dateOfBirth: string;
  educationLevel: string;
  category: string;
  course: string;
  yearSemester: string;
  district: string;
  mandal: string;
  institutionName: string;
  institutionType: string;
  medium: string;
  guardianConsent: boolean;
  termsAccepted: boolean;
  password: string;
  confirmPassword: string;
};

type EditableProfile = Pick<
  Profile,
  | 'full_name'
  | 'guardian_name'
  | 'education_level'
  | 'category'
  | 'course_class_trade'
  | 'year_semester'
  | 'district'
  | 'mandal'
  | 'institution_name'
  | 'institution_type'
  | 'medium'
>;

const initialForm: Registration = {
  fullName: '',
  guardianName: '',
  mobile: '',
  dateOfBirth: '',
  educationLevel: 'School',
  category: 'General',
  course: 'Class 6',
  yearSemester: '',
  district: 'Hyderabad',
  mandal: '',
  institutionName: '',
  institutionType: 'School',
  medium: 'Telugu',
  guardianConsent: false,
  termsAccepted: false,
  password: '',
  confirmPassword: '',
};

const text = {
  en: {
    tagline: 'A learning bridge for every student in Telangana',
    register: 'Create student account',
    login: 'Student login',
    continue: 'Continue',
    back: 'Back',
    review: 'Review registration',
    personalStep: 'Personal details',
    educationStep: 'Education',
    institutionStep: 'Institution',
    accountStep: 'Account setup',
    studentName: 'Student full name',
    guardianName: 'Parent / guardian name',
    mobileNumber: 'Mobile number',
    dob: 'Date of birth',
    photo: 'Student photo',
    mobileHelp: '10-digit Indian mobile number; it will remain unverified.',
    photoHelp: 'Optional · JPG, PNG or WebP · up to 1.5 MB',
    educationCategory: 'Education category',
    course: 'Course / class / trade',
    studentCategory: 'Student category',
    yearSemester: 'Year / semester',
    district: 'Telangana district',
    mandal: 'Mandal',
    institutionName: 'School / college / institute',
    institutionType: 'Institution type',
    medium: 'Preferred learning medium',
    password: 'Create password',
    passwordHelp: 'At least 8 characters, with a letter and a number.',
    confirmPassword: 'Confirm password',
    showPassword: 'Show password',
    termsConsent: 'I accept the',
    terms: 'Terms',
    and: 'and',
    privacy: 'Privacy Policy',
    editProfile: 'Edit profile',
    closeEditor: 'Close editor',
    saveChanges: 'Save changes',
    cancel: 'Cancel',
    signOut: 'Sign out',
    educationDetails: 'Education details',
    accountIntegrations: 'Account and integrations',
    learningWorkspace: 'Learning workspace',
    retrySync: 'Retry Sheets sync',
    studentProfileUnavailable: 'Student profile unavailable',
    dataProtected: 'Student ID, mobile verification, account status, and Sheets status are controlled by the platform and cannot be changed here.',
    passwordSecurity: 'Passwords are handled by Supabase Auth and are never saved in student profiles or Google Sheets.',
    submit: 'Create account',
    studentDashboard: 'Student dashboard',
    notConfigured: 'Supabase is not configured. Add the public project URL and anon key to enable account access.',
    mobileRecovery: 'Password recovery is unavailable for unverified mobile-only accounts. A verified email or mobile recovery method is required; no OTP service is configured.',
    pending: 'Google Sheets connection pending',
    synced: 'Google Sheets registration confirmed',
    failed: 'Google Sheets sync failed; the Supabase registration is saved.',
    loading: 'Connecting to your account…',
  },
  te: {
    tagline: 'తెలంగాణలో ప్రతి విద్యార్థికి విద్యా వారధి',
    register: 'విద్యార్థి ఖాతా సృష్టించండి',
    login: 'విద్యార్థి లాగిన్',
    continue: 'కొనసాగించండి',
    back: 'వెనుకకు',
    review: 'నమోదు వివరాలు పరిశీలించండి',
    personalStep: 'వ్యక్తిగత వివరాలు',
    educationStep: 'విద్య',
    institutionStep: 'విద్యాసంస్థ',
    accountStep: 'ఖాతా సెటప్',
    studentName: 'విద్యార్థి పూర్తి పేరు',
    guardianName: 'తల్లిదండ్రులు / సంరక్షకుల పేరు',
    mobileNumber: 'మొబైల్ నంబర్',
    dob: 'పుట్టిన తేదీ',
    photo: 'విద్యార్థి ఫోటో',
    mobileHelp: '10 అంకెల భారతీయ మొబైల్ నంబర్; ఇది ధృవీకరించబడదు.',
    photoHelp: 'ఐచ్ఛికం · JPG, PNG లేదా WebP · గరిష్ఠం 1.5 MB',
    educationCategory: 'విద్యా విభాగం',
    course: 'కోర్సు / తరగతి / ట్రేడ్',
    studentCategory: 'విద్యార్థి వర్గం',
    yearSemester: 'సంవత్సరం / సెమిస్టర్',
    district: 'తెలంగాణ జిల్లా',
    mandal: 'మండలం',
    institutionName: 'పాఠశాల / కళాశాల / సంస్థ',
    institutionType: 'సంస్థ రకం',
    medium: 'అభ్యాస మాధ్యమం',
    password: 'పాస్‌వర్డ్ సృష్టించండి',
    passwordHelp: 'కనీసం 8 అక్షరాలు; ఒక అక్షరం, ఒక సంఖ్య ఉండాలి.',
    confirmPassword: 'పాస్‌వర్డ్‌ను నిర్ధారించండి',
    showPassword: 'పాస్‌వర్డ్ చూపించు',
    termsConsent: 'నేను అంగీకరిస్తున్నాను:',
    terms: 'నిబంధనలు',
    and: 'మరియు',
    privacy: 'గోప్యతా విధానం',
    editProfile: 'ప్రొఫైల్ సవరించండి',
    closeEditor: 'సవరణ మూసివేయండి',
    saveChanges: 'మార్పులను సేవ్ చేయండి',
    cancel: 'రద్దు చేయండి',
    signOut: 'లాగ్అవుట్',
    educationDetails: 'విద్యా వివరాలు',
    accountIntegrations: 'ఖాతా మరియు అనుసంధానాలు',
    learningWorkspace: 'అభ్యాస కార్యస్థలం',
    retrySync: 'Sheets సింక్ మళ్లీ ప్రయత్నించండి',
    studentProfileUnavailable: 'విద్యార్థి ప్రొఫైల్ అందుబాటులో లేదు',
    dataProtected: 'విద్యార్థి ID, మొబైల్ ధృవీకరణ, ఖాతా స్థితి మరియు Sheets స్థితిని ప్లాట్‌ఫారమ్ మాత్రమే మార్చగలదు.',
    passwordSecurity: 'పాస్‌వర్డ్‌లను Supabase Auth నిర్వహిస్తుంది; విద్యార్థి ప్రొఫైల్ లేదా Google Sheets‌లో సేవ్ చేయదు.',
    submit: 'ఖాతా సృష్టించండి',
    studentDashboard: 'విద్యార్థి డ్యాష్‌బోర్డ్',
    notConfigured: 'Supabase కాన్ఫిగర్ కాలేదు. ఖాతా కోసం పబ్లిక్ ప్రాజెక్ట్ URL మరియు anon key జోడించండి.',
    mobileRecovery: 'ధృవీకరించని మొబైల్ ఖాతాలకు పాస్‌వర్డ్ రికవరీ అందుబాటులో లేదు. ధృవీకరించిన ఈమెయిల్ లేదా మొబైల్ రికవరీ అవసరం; OTP సేవ కాన్ఫిగర్ కాలేదు.',
    pending: 'Google Sheets కనెక్షన్ పెండింగ్‌లో ఉంది',
    synced: 'Google Sheets నమోదు ధృవీకరించబడింది',
    failed: 'Google Sheets సింక్ విఫలమైంది; Supabase నమోదు సేవ్ అయింది.',
    loading: 'మీ ఖాతాకు కనెక్ట్ అవుతోంది…',
  },
};

function normalizedMobile(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

function mobileLoginEmail(mobile: string) {
  return `91${normalizedMobile(mobile)}@students.edubridge.invalid`;
}

function isMinor(dateOfBirth: string) {
  if (!dateOfBirth) return false;
  const birthDate = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const beforeBirthday =
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());
  if (beforeBirthday) age -= 1;
  return age < 18;
}

function friendlyError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return 'We could not complete that request. Please try again.';
}

export default function App() {
  const [language, setLanguage] = useState<'en' | 'te'>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [page, setPage] = useState<'home' | 'register' | 'login'>('home');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState<EditableProfile | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const copy = text[language];
  const minor = useMemo(() => isMinor(form.dateOfBirth), [form.dateOfBirth]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setUser(data.session?.user ?? null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setUser(nextSession?.user ?? null);
      if (!nextSession) setProfile(null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;
    setLoadingProfile(true);
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
      .then(({ data, error: profileError }) => {
        if (!active) return;
        if (profileError) {
          setError('Your account is signed in, but the student profile could not be loaded. Contact support.');
        } else {
          setProfile(data as Profile);
          setPage('home');
        }
        setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  function update<K extends keyof Registration>(key: K, value: Registration[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function beginRegistration() {
    setError('');
    setNotice('');
    setForm(initialForm);
    setPhoto(null);
    setStep(0);
    setPage('register');
  }

  function validateStep(currentStep: number) {
    if (currentStep === 0) {
      if (!form.fullName.trim() || !form.guardianName.trim() || !/^[6-9]\d{9}$/.test(normalizedMobile(form.mobile)) || !form.dateOfBirth) {
        return 'Enter the student and guardian names, a valid 10-digit Indian mobile number, and date of birth.';
      }
      if (minor && !form.guardianConsent) return 'Guardian consent is required for students under 18.';
    }
    if (currentStep === 1 && (!form.educationLevel || !form.course || !form.yearSemester.trim())) {
      return 'Select an education level, course, and year or semester.';
    }
    if (currentStep === 2 && (!form.district || !form.mandal.trim() || !form.institutionName.trim() || !form.institutionType || !form.medium)) {
      return 'Complete the district, mandal, institution, institution type, and learning medium.';
    }
    if (currentStep === 3) {
      if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
        return 'Use a password with at least 8 characters, including a letter and a number.';
      }
      if (form.password !== form.confirmPassword) return 'The passwords do not match.';
      if (!form.termsAccepted) return 'Accept the Terms and Privacy Policy to continue.';
    }
    return '';
  }

  function nextStep() {
    const validation = validateStep(step);
    if (validation) {
      setError(validation);
      return;
    }
    setError('');
    setStep((current) => Math.min(current + 1, 4));
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateStep(3);
    if (validation) {
      setError(validation);
      setStep(3);
      return;
    }
    if (!supabase) {
      setError(copy.notConfigured);
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    let photoPath: string | null = null;
    let newUserId: string | null = null;
    try {
      const mobile = normalizedMobile(form.mobile);
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: mobileLoginEmail(mobile),
        password: form.password,
      });
      if (authError) throw new Error('Unable to create this account. Check your details or sign in.');
      if (!authData.user) throw new Error('The authentication provider did not return an account.');
      newUserId = authData.user.id;

      if (!authData.session) {
        throw new Error(
          'Supabase email confirmation is enabled. Mobile/password accounts need email confirmation disabled, or a verified email/mobile sign-in method configured before registration can finish.',
        );
      }

      if (photo) {
        const extension = photo.type === 'image/png' ? 'png' : photo.type === 'image/webp' ? 'webp' : 'jpg';
        photoPath = `${authData.user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from('student-photos')
          .upload(photoPath, photo, { contentType: photo.type, upsert: false });
        if (uploadError) throw new Error(`Account created, but the private photo upload failed: ${uploadError.message}`);
      }

      const { data: savedProfile, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          full_name: form.fullName.trim(),
          guardian_name: form.guardianName.trim(),
          mobile_number: mobile,
          date_of_birth: form.dateOfBirth,
          education_level: form.educationLevel,
          category: form.category,
          course_class_trade: form.course,
          year_semester: form.yearSemester.trim(),
          district: form.district,
          mandal: form.mandal.trim(),
          institution_name: form.institutionName.trim(),
          institution_type: form.institutionType,
          medium: form.medium,
          guardian_consent: minor ? form.guardianConsent : false,
          photo_reference_id: photoPath,
        })
        .select('*')
        .single();

      if (insertError) {
        if (photoPath) {
          const { error: cleanupError } = await supabase.storage.from('student-photos').remove([photoPath]);
          if (cleanupError) console.error('Unable to remove the unlinked student photo.', cleanupError.message);
        }
        if (insertError.code === '23505') {
          throw new Error('This mobile number is already registered. Sign in or contact support if you need help.');
        }
        throw new Error(insertError.message);
      }

      const createdProfile = savedProfile as Profile;
      setProfile(createdProfile);
      setNotice(`Registration saved. Your Student ID is ${createdProfile.student_id}.`);
      setPage('home');
      setForm(initialForm);

      try {
        const syncResponse = await fetch('/.netlify/functions/sync-registration', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authData.session.access_token}`,
            'Content-Type': 'application/json',
          },
        });
        const syncResult = (await syncResponse.json()) as { status?: Profile['google_sheets_sync_status']; message?: string };
        if (syncResult.status) {
          setProfile((current) => current ? { ...current, google_sheets_sync_status: syncResult.status! } : current);
        }
        setNotice(
          syncResult.status === 'synced'
            ? `Registration saved. Your Student ID is ${createdProfile.student_id}. Google Sheets sync confirmed.`
            : `Registration saved. Your Student ID is ${createdProfile.student_id}. ${syncResult.message || copy.pending}.`,
        );
      } catch {
        setNotice(`Registration saved. Your Student ID is ${createdProfile.student_id}. ${copy.pending}.`);
      }
    } catch (registrationError) {
      if (newUserId && !profile) {
        console.error('Registration did not complete for authenticated user.', newUserId);
      }
      setError(friendlyError(registrationError));
    } finally {
      setBusy(false);
    }
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError(copy.notConfigured);
      return;
    }
    const mobile = normalizedMobile(loginMobile);
    if (!/^[6-9]\d{9}$/.test(mobile) || !loginPassword) {
      setError('Enter your 10-digit mobile number and password.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: mobileLoginEmail(mobile),
        password: loginPassword,
      });
      if (loginError) {
        setError('Unable to sign in with those details. Check your mobile number and password.');
      } else {
        setLoginPassword('');
      }
    } catch {
      setError('We could not reach the authentication service. Try again when you are online.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (!supabase) return;
    setBusy(true);
    const { error: logoutError } = await supabase.auth.signOut();
    setBusy(false);
    if (logoutError) {
      setError('We could not end the session. Please try again.');
      return;
    }
    setProfile(null);
    setPage('home');
    setNotice('You have been signed out.');
  }

  async function retrySheetSync() {
    if (!supabase || !profile) return;
    setBusy(true);
    setError('');
    try {
      const { data: authData } = await supabase.auth.getSession();
      if (!authData.session) throw new Error('Sign in again to retry synchronization.');
      const response = await fetch('/.netlify/functions/sync-registration', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authData.session.access_token}` },
      });
      const result = (await response.json()) as { status?: Profile['google_sheets_sync_status']; message?: string };
      if (result.status) {
        setProfile((current) => current ? { ...current, google_sheets_sync_status: result.status! } : current);
      }
      setNotice(result.message || copy.pending);
    } catch (syncError) {
      setError(friendlyError(syncError));
    } finally {
      setBusy(false);
    }
  }

  async function handlePhotoChange(file: File | undefined) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('The photo must be 1.5 MB or smaller.');
      return;
    }
    setError('');
    setPhoto(file);
  }

  const syncMessage = profile?.google_sheets_sync_status === 'synced'
    ? copy.synced
    : profile?.google_sheets_sync_status === 'failed'
      ? copy.failed
      : copy.pending;

  if (user && loadingProfile) {
    return (
      <div className={`app-shell ${darkMode ? 'theme-dark' : ''}`}>
        <Header language={language} setLanguage={setLanguage} darkMode={darkMode} setDarkMode={setDarkMode} />
        <main className="loading-screen" aria-live="polite">
          <LoaderCircle className="spin" size={28} />
          <p>{copy.loading}</p>
        </main>
      </div>
    );
  }

  if (user && !profile) {
    return (
      <div className={`app-shell ${darkMode ? 'theme-dark' : ''}`}>
        <Header language={language} setLanguage={setLanguage} darkMode={darkMode} setDarkMode={setDarkMode} />
        <main className="login-page page-width">
          <section className="login-card">
            <div className="login-icon"><UserRound size={23} /></div>
            <h1>{copy.studentProfileUnavailable}</h1>
            <p className="muted">{error || 'This signed-in account does not have a student profile yet.'}</p>
            <button className="button button-secondary full-width" onClick={logout} disabled={busy}>{copy.signOut}</button>
          </section>
        </main>
      </div>
    );
  }

  if (user && profile) {
    return (
      <div className={`app-shell ${darkMode ? 'theme-dark' : ''}`}>
        <Header language={language} setLanguage={setLanguage} darkMode={darkMode} setDarkMode={setDarkMode} />
        <main className="dashboard page-width">
          <div className="dashboard-top">
            <div className="brand-mark"><GraduationCap size={23} /></div>
            <div>
              <p className="eyebrow">{copy.studentDashboard}</p>
              <h1>{profile.full_name}</h1>
              <p className="muted">{profile.education_level} · {profile.course_class_trade} · {profile.district}</p>
            </div>
            <button
              className="button button-quiet edit-profile-button"
              onClick={() => {
                setError('');
                setEditForm({
                  full_name: profile.full_name,
                  guardian_name: profile.guardian_name,
                  education_level: profile.education_level,
                  category: profile.category,
                  course_class_trade: profile.course_class_trade,
                  year_semester: profile.year_semester,
                  district: profile.district,
                  mandal: profile.mandal,
                  institution_name: profile.institution_name,
                  institution_type: profile.institution_type,
                  medium: profile.medium,
                });
                setEditingProfile((current) => !current);
              }}
            >
              {editingProfile ? copy.closeEditor : copy.editProfile}
            </button>
            <button className="button button-quiet logout-button" onClick={logout} disabled={busy}>
              <LogOut size={17} /> {copy.signOut}
            </button>
          </div>
          {notice && <div className="notice" role="status"><CheckCircle2 size={18} />{notice}</div>}
          {error && <div className="error-box" role="alert">{error}</div>}
          {editingProfile && editForm && (
            <form
              className="form-card profile-editor"
              onSubmit={async (event) => {
                event.preventDefault();
                if (!supabase) return;
                setBusy(true);
                setError('');
                const { data, error: updateError } = await supabase
                  .from('profiles')
                  .update(editForm)
                  .eq('id', user.id)
                  .select('*')
                  .single();
                setBusy(false);
                if (updateError) {
                  setError('Your profile was not updated. Please check the details and try again.');
                  return;
                }
                let updatedProfile = data as Profile;
                setEditingProfile(false);
                try {
                  const { data: authData } = await supabase.auth.getSession();
                  if (authData.session) {
                    const syncResponse = await fetch('/.netlify/functions/sync-registration', {
                      method: 'POST',
                      headers: { Authorization: `Bearer ${authData.session.access_token}` },
                    });
                    const syncResult = (await syncResponse.json()) as { status?: Profile['google_sheets_sync_status']; message?: string };
                    if (syncResult.status) updatedProfile = { ...updatedProfile, google_sheets_sync_status: syncResult.status };
                    setNotice(syncResult.message || 'Your profile has been updated.');
                  } else {
                    setNotice('Your profile has been updated. Google Sheets sync is pending.');
                  }
                } catch {
                  setNotice('Your profile has been updated. Google Sheets sync is pending.');
                }
                setProfile(updatedProfile);
              }}
            >
              <h2>Update your permitted profile details</h2>
              <div className="fields-grid">
                <Field label={copy.studentName} required><input required value={editForm.full_name} onChange={(event) => setEditForm({ ...editForm, full_name: event.target.value })} /></Field>
                <Field label={copy.guardianName} required><input required value={editForm.guardian_name} onChange={(event) => setEditForm({ ...editForm, guardian_name: event.target.value })} /></Field>
                <Field label={copy.educationCategory} required>
                  <select value={editForm.education_level} onChange={(event) => setEditForm({ ...editForm, education_level: event.target.value, course_class_trade: coursesByCategory[event.target.value][0] })}>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </Field>
                <Field label={copy.course} required>
                  <select value={editForm.course_class_trade} onChange={(event) => setEditForm({ ...editForm, course_class_trade: event.target.value })}>
                    {(coursesByCategory[editForm.education_level] || [editForm.course_class_trade]).map((course) => <option key={course}>{course}</option>)}
                  </select>
                </Field>
                <Field label={copy.studentCategory} required>
                  <select value={editForm.category} onChange={(event) => setEditForm({ ...editForm, category: event.target.value })}>
                    {studentCategories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </Field>
                <Field label={copy.yearSemester} required><input required value={editForm.year_semester} onChange={(event) => setEditForm({ ...editForm, year_semester: event.target.value })} /></Field>
                <Field label={copy.district} required>
                  <select value={editForm.district} onChange={(event) => setEditForm({ ...editForm, district: event.target.value })}>
                    {districts.map((district) => <option key={district}>{district}</option>)}
                  </select>
                </Field>
                <Field label={copy.mandal} required><input required value={editForm.mandal} onChange={(event) => setEditForm({ ...editForm, mandal: event.target.value })} /></Field>
                <Field label={copy.institutionName} required><input required value={editForm.institution_name} onChange={(event) => setEditForm({ ...editForm, institution_name: event.target.value })} /></Field>
                <Field label={copy.institutionType} required>
                  <select value={editForm.institution_type} onChange={(event) => setEditForm({ ...editForm, institution_type: event.target.value })}>
                    {institutionTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </Field>
                <Field label={copy.medium} required>
                  <select value={editForm.medium} onChange={(event) => setEditForm({ ...editForm, medium: event.target.value })}>
                    {languages.map((medium) => <option key={medium}>{medium}</option>)}
                  </select>
                </Field>
              </div>
              <div className="form-actions">
                <button className="button button-secondary" type="button" onClick={() => setEditingProfile(false)}>{copy.cancel}</button>
                <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : copy.saveChanges}</button>
              </div>
              <p className="field-note">{copy.dataProtected}</p>
            </form>
          )}
          <section className="student-card">
            <div className="id-icon"><UserRound size={22} /></div>
            <div>
              <p className="eyebrow">Student ID</p>
              <strong className="student-id">{profile.student_id}</strong>
            </div>
            <span className="status-pill">{profile.account_status}</span>
          </section>
          <div className="dashboard-grid">
            <section className="panel">
              <h2>{copy.educationDetails}</h2>
              <Detail label={copy.course} value={profile.course_class_trade} />
              <Detail label={copy.yearSemester} value={profile.year_semester} />
              <Detail label="Preferred medium" value={profile.medium} />
              <Detail label="Institution" value={profile.institution_name} />
              <Detail label="District / mandal" value={`${profile.district} · ${profile.mandal}`} />
            </section>
            <section className="panel">
              <h2>{copy.accountIntegrations}</h2>
              <Detail label={copy.mobileNumber} value={language === 'te' ? 'ధృవీకరించబడలేదు' : profile.mobile_verified} />
              <Detail label="Google Sheets" value={syncMessage} />
              {profile.google_sheets_sync_status !== 'synced' && (
                <button className="text-button" onClick={retrySheetSync} disabled={busy}>
                  {busy ? 'Retrying…' : copy.retrySync}
                </button>
              )}
              <p className="panel-note">Your registration is stored in Supabase. Learning activity will appear here when the learning modules are connected.</p>
            </section>
          </div>
          <section className="empty-learning">
            <BookOpen size={24} />
            <div>
              <h2>{copy.learningWorkspace}</h2>
              <p>Your student account is connected. Lessons, progress, and exams are not yet configured for this new repository.</p>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className={`app-shell ${darkMode ? 'theme-dark' : ''}`}>
      <Header language={language} setLanguage={setLanguage} darkMode={darkMode} setDarkMode={setDarkMode} />
      {page === 'home' && (
        <main className="page-width home">
          <section className="hero">
            <div className="hero-copy">
              <div className="pill"><span className="live-dot" /> TELANGANA · LEARNING FOR EVERYONE</div>
              <h1>Learning that moves <span>with you.</span></h1>
              <p>{text[language].tagline}. A secure place to start your learning journey in Telugu or English.</p>
              <div className="hero-actions">
                <button className="button button-primary" onClick={beginRegistration}>{copy.register}<ArrowRight size={17} /></button>
                <button className="button button-secondary" onClick={() => { setError(''); setNotice(''); setPage('login'); }}>{copy.login}</button>
              </div>
              <div className="trust-note"><LockKeyhole size={15} /> Student records stay private to the signed-in account.</div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-book"><BookOpen size={54} strokeWidth={1.4} /></div>
              <div className="art-tag tag-top"><CheckCircle2 size={17} /> Your own learning path</div>
              <div className="art-tag tag-bottom"><span>తెలుగు</span><span className="tag-divider" /><span>English</span></div>
              <div className="art-star star-one">✦</div>
              <div className="art-star star-two">✳</div>
            </div>
          </section>
          <section className="feature-row">
            <Feature title="A secure start" detail="Real account authentication, not a local demo." />
            <Feature title="Your details, your account" detail="Private student profile and photo storage." />
            <Feature title="Telugu + English" detail="Choose a comfortable language at any time." />
          </section>
          {!supabaseConfigured && <div className="config-banner" role="status">{copy.notConfigured}</div>}
          {notice && <div className="notice" role="status"><CheckCircle2 size={18} />{notice}</div>}
        </main>
      )}

      {page === 'register' && (
        <main className="page-width form-page">
          <div className="form-heading">
            <button className="text-button" onClick={() => setPage('home')}><ArrowLeft size={16} /> Back</button>
            <p className="eyebrow">STUDENT ENROLLMENT</p>
            <h1>{copy.register}</h1>
            <p className="muted">Set up your profile in a few steps. Your Student ID is generated by the database.</p>
          </div>
          <div className="form-layout">
            <aside className="steps" aria-label="Registration steps">
              {[copy.personalStep, copy.educationStep, copy.institutionStep, copy.accountStep, copy.review].map((label, index) => (
                <div className={`step-item ${step === index ? 'current' : ''} ${step > index ? 'complete' : ''}`} key={label}>
                  <span className="step-number">{step > index ? <Check size={14} /> : index + 1}</span>
                  <span>{label}</span>
                </div>
              ))}
            </aside>
            <form className="form-card" onSubmit={submitRegistration}>
              {error && <div className="error-box" role="alert">{error}</div>}
              {step === 0 && (
                <div className="fields-grid">
                  <Field label={copy.studentName} required><input autoComplete="name" value={form.fullName} onChange={(event) => update('fullName', event.target.value)} /></Field>
                  <Field label={copy.guardianName} required><input value={form.guardianName} onChange={(event) => update('guardianName', event.target.value)} /></Field>
                  <Field label={copy.mobileNumber} required help={copy.mobileHelp}>
                    <input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} value={form.mobile} onChange={(event) => update('mobile', event.target.value.replace(/[^\d+ ]/g, ''))} placeholder="9876543210" />
                  </Field>
                  <Field label={copy.dob} required><input type="date" max={new Date().toISOString().slice(0, 10)} value={form.dateOfBirth} onChange={(event) => update('dateOfBirth', event.target.value)} /></Field>
                  <Field label={copy.photo} help={copy.photoHelp}>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void handlePhotoChange(event.target.files?.[0])} />
                    {photo && <span className="file-selected">{photo.name}</span>}
                  </Field>
                  {minor && (
                    <label className="check-row wide">
                      <input type="checkbox" checked={form.guardianConsent} onChange={(event) => update('guardianConsent', event.target.checked)} />
                      <span>A parent or guardian has consented to this student account.</span>
                    </label>
                  )}
                  <p className="field-note wide">Mobile verification is not performed. The account will show “Not verified”.</p>
                </div>
              )}
              {step === 1 && (
                <div className="fields-grid">
                  <Field label={copy.educationCategory} required>
                    <select value={form.educationLevel} onChange={(event) => {
                      const next = event.target.value;
                      setForm((current) => ({ ...current, educationLevel: next, course: coursesByCategory[next][0] }));
                    }}>
                      {categories.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </Field>
                  <Field label={copy.course} required>
                    <select value={form.course} onChange={(event) => update('course', event.target.value)}>
                      {coursesByCategory[form.educationLevel].map((course) => <option key={course}>{course}</option>)}
                    </select>
                  </Field>
                  <Field label={copy.studentCategory}>
                    <select value={form.category} onChange={(event) => update('category', event.target.value)}>
                      {studentCategories.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </Field>
                  <Field label={copy.yearSemester} required>
                    <input value={form.yearSemester} onChange={(event) => update('yearSemester', event.target.value)} placeholder="e.g. 1st year or Semester 2" />
                  </Field>
                  <div className="field-note wide">Official syllabus data is pending verification until a verified authority and source are configured.</div>
                </div>
              )}
              {step === 2 && (
                <div className="fields-grid">
                  <Field label={copy.district} required>
                    <select value={form.district} onChange={(event) => update('district', event.target.value)}>
                      {districts.map((district) => <option key={district}>{district}</option>)}
                    </select>
                  </Field>
                  <Field label={copy.mandal} required><input value={form.mandal} onChange={(event) => update('mandal', event.target.value)} /></Field>
                  <Field label={copy.institutionName} required help="Directory verification is pending; no unverified institution is represented as official.">
                    <input value={form.institutionName} onChange={(event) => update('institutionName', event.target.value)} />
                  </Field>
                  <Field label={copy.institutionType} required>
                    <select value={form.institutionType} onChange={(event) => update('institutionType', event.target.value)}>
                      {institutionTypes.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </Field>
                  <Field label={copy.medium} required>
                    <select value={form.medium} onChange={(event) => update('medium', event.target.value)}>
                      {languages.map((languageOption) => <option key={languageOption}>{languageOption}</option>)}
                    </select>
                  </Field>
                </div>
              )}
              {step === 3 && (
                <div className="fields-grid">
                  <Field label={copy.password} required help={copy.passwordHelp}>
                    <input type="password" autoComplete="new-password" value={form.password} onChange={(event) => update('password', event.target.value)} />
                  </Field>
                  <Field label={copy.confirmPassword} required>
                    <input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} />
                  </Field>
                  <label className="check-row wide">
                    <input type="checkbox" checked={form.termsAccepted} onChange={(event) => update('termsAccepted', event.target.checked)} />
                    <span>{copy.termsConsent} <a href="/terms.html" target="_blank" rel="noreferrer">{copy.terms}</a> {copy.and} <a href="/privacy.html" target="_blank" rel="noreferrer">{copy.privacy}</a>.</span>
                  </label>
                  <div className="security-note wide">
                    <KeyRound size={18} />
                    <span>{copy.passwordSecurity}</span>
                  </div>
                  <div className="field-note wide">
                    Mobile and password sign-in uses a non-routable internal username with Supabase Auth. This does not verify ownership of the mobile number. Password recovery requires a verified email or mobile recovery method, neither of which is configured yet.
                  </div>
                </div>
              )}
              {step === 4 && (
                <div className="review">
                  <h2>{copy.review}</h2>
                  <p className="muted">Confirm your details before creating your account.</p>
                  <div className="review-grid">
                    <Detail label="Student name" value={form.fullName} />
                    <Detail label="Guardian name" value={form.guardianName} />
                    <Detail label="Mobile" value={normalizedMobile(form.mobile)} />
                    <Detail label="Education" value={`${form.educationLevel} · ${form.course}`} />
                    <Detail label="Year / semester" value={form.yearSemester} />
                    <Detail label="Location" value={`${form.mandal}, ${form.district}`} />
                    <Detail label="Institution" value={form.institutionName} />
                    <Detail label="Medium" value={form.medium} />
                    <Detail label="Photo" value={photo ? photo.name : 'Not provided'} />
                  </div>
                  <div className="warning-note">Your mobile will be stored as “Not verified”. Account creation depends on Supabase Auth and the database being configured.</div>
                </div>
              )}
              <div className="form-actions">
                {step > 0 && <button className="button button-secondary" type="button" onClick={() => { setError(''); setStep((current) => current - 1); }}><ArrowLeft size={16} /> {copy.back}</button>}
                {step < 4 ? (
                  <button className="button button-primary" type="button" onClick={nextStep}>{copy.continue}<ChevronRight size={17} /></button>
                ) : (
                  <button className="button button-primary" type="submit" disabled={busy || !supabaseConfigured}>
                    {busy ? <LoaderCircle className="spin" size={17} /> : <CheckCircle2 size={17} />}
                    {busy ? 'Creating account…' : copy.submit}
                  </button>
                )}
              </div>
              {!supabaseConfigured && <div className="config-banner">{copy.notConfigured}</div>}
            </form>
          </div>
        </main>
      )}

      {page === 'login' && (
        <main className="login-page page-width">
          <section className="login-card">
            <button className="text-button" onClick={() => { setError(''); setPage('home'); }}><ArrowLeft size={16} /> Back</button>
            <div className="login-icon"><LockKeyhole size={23} /></div>
            <p className="eyebrow">WELCOME BACK</p>
            <h1>{copy.login}</h1>
            <p className="muted">Use your registered mobile number and password.</p>
            {error && <div className="error-box" role="alert">{error}</div>}
            {notice && <div className="notice" role="status">{notice}</div>}
            <form onSubmit={submitLogin} className="login-fields">
              <Field label="Mobile number" required>
                <input type="tel" inputMode="numeric" autoComplete="tel-national" value={loginMobile} onChange={(event) => setLoginMobile(event.target.value.replace(/[^\d+ ]/g, ''))} placeholder="9876543210" />
              </Field>
              <Field label="Password" required>
                <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} />
              </Field>
              <label className="show-password"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /> {copy.showPassword}</label>
              <button className="button button-primary full-width" type="submit" disabled={busy || !supabaseConfigured}>
                {busy ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
                Sign in
              </button>
            </form>
            <button className="text-button forgot-button" onClick={() => setNotice(copy.mobileRecovery)}>Forgot password?</button>
            {!supabaseConfigured && <div className="config-banner">{copy.notConfigured}</div>}
            <div className="login-bottom">New to EduBridge? <button className="inline-link" onClick={beginRegistration}>Create an account</button></div>
          </section>
        </main>
      )}
      <footer className="site-footer page-width">EduBridge Telangana <span>·</span> A student-first learning platform</footer>
    </div>
  );
}

function Header({ language, setLanguage, darkMode, setDarkMode }: {
  language: 'en' | 'te';
  setLanguage: (language: 'en' | 'te') => void;
  darkMode: boolean;
  setDarkMode: (darkMode: boolean) => void;
}) {
  return (
    <header className="site-header">
      <div className="header-inner page-width">
        <a className="brand" href="/" aria-label="EduBridge Telangana home">
          <span className="brand-mark"><GraduationCap size={23} /></span>
          <span><strong>EduBridge</strong><small>Telangana</small></span>
        </a>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setDarkMode(!darkMode)} aria-label={darkMode ? 'Turn off dark mode' : 'Turn on dark mode'}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="language-button" onClick={() => setLanguage(language === 'en' ? 'te' : 'en')} aria-label="Change language">
            <Globe2 size={16} /> {language === 'en' ? 'తెలుగు' : 'English'}
          </button>
        </div>
      </div>
    </header>
  );
}

function Field({ label, required, help, children }: { label: string; required?: boolean; help?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}{required && <span className="required"> *</span>}</span>
      {children}
      {help && <span className="field-help">{help}</span>}
    </label>
  );
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return <div className="detail"><span>{label}</span><strong>{value || '—'}</strong></div>;
}

function Feature({ title, detail }: { title: string; detail: string }) {
  return <article className="feature"><span className="feature-check"><Check size={15} /></span><div><h2>{title}</h2><p>{detail}</p></div></article>;
}
