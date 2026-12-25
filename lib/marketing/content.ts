import {
  BarChart3,
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileSignature,
  Globe,
  LayoutDashboard,
  Lock,
  MessageCircle,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { l, type L } from "./lang";

/* ────────────────────────────────────────────────────────────────────────── */
/* Brand / company                                                           */
/* ────────────────────────────────────────────────────────────────────────── */

export const brand = {
  name: l("One Clinic", "وان كلينك"),
  tagline: l("Clinic management software", "برنامج إدارة العيادات"),
  company: "OnePath Solutions",
  companyUrl: "https://onepathsolutions.com/",
  email: "info@onepathsolutions.com",
  phone: "+91 96523 01382",
  phoneHref: "tel:+919652301382",
  address: ["8-1-21/146, Shaikpet Rd,", "Toli Chowki, Hyderabad,", "Telangana 500008"],
  social: {
    linkedin: "https://www.linkedin.com/company/onepathsolutions/posts/",
    facebook: "https://www.facebook.com/OnePathSolutions/",
    instagram: "https://www.instagram.com/onepathsolutions/",
  },
};

export const marketingMeta = {
  homeTitle: "One Clinic — Clinic Management Software",
  homeDescription:
    "One Clinic brings online booking, scheduling, payments, WhatsApp reminders, video consultations and digital prescriptions into one platform for your clinic.",
  demoTitle: "Book a demo — One Clinic",
  demoDescription: "See One Clinic in action. Tell us about your clinic and our team will arrange a personalised walkthrough.",
};

/* ────────────────────────────────────────────────────────────────────────── */
/* UI strings                                                                */
/* ────────────────────────────────────────────────────────────────────────── */

export const ui = {
  nav: {
    solutions: l("Solutions", "الحلول"),
    features: l("Features", "المزايا"),
    platform: l("Platform", "المنصة"),
    howItWorks: l("Demo", "العرض"),
    pricing: l("Pricing", "الأسعار"),
    faq: l("FAQ", "الأسئلة الشائعة"),
    contact: l("Contact", "تواصل معنا"),
    bookDemo: l("Book a demo", "احجز عرضًا"),
    login: l("Log in", "تسجيل الدخول"),
    menu: l("Menu", "القائمة"),
    language: l("Switch language", "تغيير اللغة"),
  },
  illustrative: l("Illustrative product preview", "معاينة توضيحية للمنتج"),
  connectedWorkflow: l("Integrated into clinic workflows", "مدمج ضمن سير عمل العيادة"),
  protectedWorkspace: l("Protected workspace", "مساحة عمل محمية"),
  securityTitle: l("Security at every step", "الأمان في كل خطوة"),
  securityDesc: l(
    "Clear permissions and protected workflows for your entire clinic team.",
    "صلاحيات واضحة ومسارات عمل محمية لجميع أعضاء فريق عيادتك.",
  ),
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Hero                                                                      */
/* ────────────────────────────────────────────────────────────────────────── */

export const hero = {
  badge: l("Clinic management software", "برنامج إدارة العيادات"),
  title: l("Your clinic.", "عيادتك."),
  accent: l("All in one place.", "كلها في مكان واحد."),
  subtitle: l(
    "Appointments, patient records, payments, reminders, video visits and prescriptions—connected in one workspace for your clinic team.",
    "المواعيد وسجلات المرضى والمدفوعات والتذكيرات والاستشارات المرئية والوصفات الطبية — في مساحة عمل واحدة لفريق عيادتك.",
  ),
  primaryCta: l("Book a product demo", "احجز عرضًا للمنتج"),
  secondaryCta: l("Explore the platform", "تعرّف على المنصة"),
  highlights: [
    l("For admins and doctors", "للإدارة والأطباء"),
    l("In-person and video visits", "زيارات حضورية ومرئية"),
    l("A complete clinic workspace", "مساحة عمل متكاملة للعيادة"),
  ],
  workspace: l("Everything your clinic runs on", "كل ما تحتاجه لإدارة عيادتك"),
  capabilities: [
    l("Scheduling", "الجدولة"),
    l("Communication", "التواصل"),
    l("Virtual care", "الرعاية عن بُعد"),
    l("Secure records", "السجلات الآمنة"),
  ],
};

export const practiceAreas = {
  label: l("One flexible platform for every kind of practice", "منصة مرنة واحدة لكل أنواع العيادات"),
  items: [
    l("General practice", "الطب العام"),
    l("Dental care", "طب الأسنان"),
    l("Dermatology", "الجلدية"),
    l("Pediatrics", "طب الأطفال"),
    l("Physiotherapy", "العلاج الطبيعي"),
    l("Multi-specialty clinics", "العيادات متعددة التخصصات"),
  ],
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Features                                                                  */
/* ────────────────────────────────────────────────────────────────────────── */

export type Feature = {
  id: string;
  icon: LucideIcon;
  name: L;
  desc: L;
};

export const featuresSection = {
  eyebrow: l("The clinic, connected", "عيادتك، في منصة واحدة"),
  title: l("Everyday clinic work, in one place.", "أعمال العيادة اليومية، في مكان واحد."),
  desc: l(
    "From the first booking to the final prescription, every tool your clinic needs works together in one place.",
    "من أول حجز إلى الوصفة النهائية، تعمل جميع الأدوات التي تحتاجها عيادتك معًا في مكان واحد.",
  ),
};

export const features: Feature[] = [
  {
    id: "booking",
    icon: CalendarCheck,
    name: l("Online booking", "الحجز الإلكتروني"),
    desc: l(
      "A guided flow where patients choose a service, doctor and time with live availability.",
      "مسار موجّه يختار فيه المريض الخدمة والطبيب والوقت مع عرض التوفر لحظيًا.",
    ),
  },
  {
    id: "dashboard",
    icon: LayoutDashboard,
    name: l("Admin dashboard", "لوحة الإدارة"),
    desc: l(
      "KPIs, charts and an activity timeline that show how your clinic is performing.",
      "مؤشرات ورسوم بيانية وسجل نشاط يوضح أداء عيادتك.",
    ),
  },
  {
    id: "patients",
    icon: Users,
    name: l("Patient records", "سجلات المرضى"),
    desc: l(
      "Keep patient details, visit history and clinical documents organized in one accessible record.",
      "نظّم بيانات المرضى وسجل الزيارات والمستندات الطبية في ملف واحد سهل الوصول.",
    ),
  },
  {
    id: "doctor",
    icon: Stethoscope,
    name: l("Doctor portal", "بوابة الطبيب"),
    desc: l(
      "Every doctor sees their own appointments, patients and earnings in one workspace.",
      "يرى كل طبيب مواعيده ومرضاه وأرباحه في مساحة عمل واحدة.",
    ),
  },
  {
    id: "scheduling",
    icon: CalendarClock,
    name: l("Smart scheduling", "الجدولة الذكية"),
    desc: l(
      "Weekly timings, blocked dates and rescheduling that prevent double-booking.",
      "أوقات أسبوعية وتواريخ محجوبة وإعادة جدولة تمنع الحجز المزدوج.",
    ),
  },
  {
    id: "services",
    icon: ClipboardList,
    name: l("Services & fees", "الخدمات والرسوم"),
    desc: l(
      "Configure clinic services, consultation types and fees for a clear booking experience.",
      "أعدّ خدمات العيادة وأنواع الاستشارات ورسومها لتسهيل تجربة الحجز.",
    ),
  },
  {
    id: "payments",
    icon: CreditCard,
    name: l("Secure payments", "مدفوعات آمنة"),
    desc: l(
      "Collect fees online in INR or USD and track every payment from the dashboard.",
      "حصّل الرسوم إلكترونيًا بالروبية أو الدولار وتابع كل دفعة من لوحة التحكم.",
    ),
  },
  {
    id: "whatsapp",
    icon: MessageCircle,
    name: l("WhatsApp reminders", "تذكيرات واتساب"),
    desc: l(
      "Automatic appointment reminders that help reduce no-shows.",
      "تذكيرات تلقائية بالمواعيد تساعد على تقليل حالات التغيّب.",
    ),
  },
  {
    id: "video",
    icon: Video,
    name: l("Video consultations", "الاستشارات المرئية"),
    desc: l(
      "Remote appointments over Zoom, created and shared automatically with the booking.",
      "مواعيد عن بُعد عبر زووم تُنشأ وتُشارك تلقائيًا مع الحجز.",
    ),
  },
  {
    id: "prescriptions",
    icon: FileSignature,
    name: l("Digital prescriptions", "الوصفات الرقمية"),
    desc: l(
      "Branded, signed prescriptions that doctors create and patients receive instantly.",
      "وصفات طبية موقّعة بهويتك يُنشئها الأطباء ويستلمها المرضى فورًا.",
    ),
  },
];

/* ────────────────────────────────────────────────────────────────────────── */
/* Platform (two product views)                                              */
/* ────────────────────────────────────────────────────────────────────────── */

export const platformSection = {
  eyebrow: l("Built around your team", "مصمم حول فريقك"),
  title: l("The right workspace for every role", "مساحة العمل المناسبة لكل دور"),
  items: [
    {
      id: "admin",
      icon: BarChart3,
      name: l("For clinic admins", "لإدارة العيادة"),
      title: l("See and control the whole clinic", "شاهد العيادة بأكملها وتحكّم بها"),
      desc: l(
        "Track today's workload, manage doctors and services, and review every booking and payment from a single dashboard.",
        "تابع عبء العمل اليوم، وأدِر الأطباء والخدمات، وراجع كل حجز ودفعة من لوحة واحدة.",
      ),
      points: [
        l("Live KPIs and charts for any date range", "مؤشرات ورسوم حيّة لأي فترة زمنية"),
        l("Doctors, services and timings management", "إدارة الأطباء والخدمات والأوقات"),
        l("Global search and activity timeline", "بحث شامل وسجل نشاط"),
      ],
    },
    {
      id: "doctor",
      icon: Stethoscope,
      name: l("For doctors", "للأطباء"),
      title: l("A focused workspace for every doctor", "مساحة عمل مركّزة لكل طبيب"),
      desc: l(
        "Doctors see their day, open patient records and issue prescriptions without switching tools.",
        "يرى الأطباء يومهم ويفتحون سجلات المرضى ويصدرون الوصفات دون التنقل بين الأدوات.",
      ),
      points: [
        l("Today's schedule and upcoming visits", "جدول اليوم والزيارات القادمة"),
        l("Patient history in one place", "تاريخ المريض في مكان واحد"),
        l("Digital prescriptions with signature", "وصفات رقمية بتوقيع الطبيب"),
      ],
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────── */
/* How it works                                                              */
/* ────────────────────────────────────────────────────────────────────────── */

export const workflow = {
  eyebrow: l("A connected patient journey", "رحلة مريض مترابطة"),
  title: l("One patient journey. No scattered tools.", "رحلة مريض واحدة، بلا أدوات متفرقة."),
  desc: l(
    "One Clinic connects every step, keeping your team aligned and your patients informed.",
    "يربط وان كلينك كل خطوة، ليبقى فريقك منسجمًا ومرضاك على اطلاع.",
  ),
  steps: [
    {
      title: l("Patient books", "المريض يحجز"),
      desc: l("Choose a service, doctor and available time, then pay online.", "يختار الخدمة والطبيب والوقت المتاح ثم يدفع إلكترونيًا."),
    },
    {
      title: l("Clinic is notified", "تُبلَّغ العيادة"),
      desc: l("The booking appears instantly and a WhatsApp reminder is scheduled.", "يظهر الحجز فورًا ويُجدول تذكير عبر واتساب."),
    },
    {
      title: l("Doctor consults", "الطبيب يستشير"),
      desc: l("In person or over video, with the patient's details at hand.", "حضوريًا أو عبر الفيديو مع بيانات المريض متاحة."),
    },
    {
      title: l("Prescription sent", "إرسال الوصفة"),
      desc: l("A signed digital prescription reaches the patient right away.", "تصل الوصفة الرقمية الموقّعة إلى المريض فورًا."),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────── */
/* FAQ                                                                       */
/* ────────────────────────────────────────────────────────────────────────── */

export const faqSection = {
  eyebrow: l("FAQ", "الأسئلة الشائعة"),
  title: l("Frequently asked questions", "الأسئلة الشائعة"),
  items: [
    {
      q: l("Who is One Clinic for?", "لمن صُمّم وان كلينك؟"),
      a: l(
        "Single-doctor practices and multi-doctor clinics that want to manage bookings, schedules, payments and prescriptions in one place.",
        "للعيادات ذات الطبيب الواحد والعيادات متعددة الأطباء التي تريد إدارة الحجوزات والجداول والمدفوعات والوصفات في مكان واحد.",
      ),
    },
    {
      q: l("Which payment methods are supported?", "ما طرق الدفع المدعومة؟"),
      a: l(
        "Online payments are supported through Razorpay and Stripe, in INR or USD.",
        "تُدعم المدفوعات الإلكترونية عبر Razorpay وStripe بالروبية أو الدولار.",
      ),
    },
    {
      q: l("Can we run video consultations?", "هل يمكننا إجراء استشارات مرئية؟"),
      a: l(
        "Yes. Video appointments are created over Zoom and the meeting details are shared with the booking.",
        "نعم. تُنشأ المواعيد المرئية عبر زووم وتُشارك تفاصيل الاجتماع مع الحجز.",
      ),
    },
    {
      q: l("How do I get started?", "كيف أبدأ؟"),
      a: l(
        "Book a demo. Share a few details about your clinic and our team will contact you to arrange a walkthrough.",
        "احجز عرضًا تجريبيًا. شاركنا بعض التفاصيل عن عيادتك وسيتواصل معك فريقنا لترتيب جولة تعريفية.",
      ),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Closing CTA                                                               */
/* ────────────────────────────────────────────────────────────────────────── */

export const ctaSection = {
  eyebrow: l("A better way to run your clinic", "طريقة أفضل لإدارة عيادتك"),
  title: l("Bring your entire clinic together", "اجمع كل أعمال عيادتك في مكان واحد"),
  desc: l(
    "See how One Clinic can simplify your workflows with a personalized walkthrough built around your practice.",
    "اكتشف كيف يمكن لوان كلينك تبسيط سير العمل لديك من خلال جولة مخصصة تناسب عيادتك.",
  ),
  button: l("Book your personalized demo", "احجز عرضك المخصص"),
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Integrations                                                              */
/* ────────────────────────────────────────────────────────────────────────── */

export const integrationsSection = {
  eyebrow: l("Connected by design", "متصلة بحكم التصميم"),
  title: l("Your essential clinic tools, working together.", "أدوات عيادتك الأساسية تعمل معًا."),
  desc: l(
    "Connect online payments, video appointments and patient reminders to the workflows your team already manages.",
    "اربط المدفوعات الإلكترونية ومواعيد الفيديو وتذكيرات المرضى بسير العمل الذي يديره فريقك.",
  ),
  items: [
    { id: "razorpay", name: "Razorpay", detail: l("Online payments", "المدفوعات الإلكترونية"), icon: CreditCard },
    { id: "stripe", name: "Stripe", detail: l("Card payments", "مدفوعات البطاقات"), icon: CreditCard },
    { id: "whatsapp", name: "WhatsApp", detail: l("Patient reminders", "تذكيرات المرضى"), icon: MessageCircle },
    { id: "zoom", name: "Zoom", detail: l("Video consultations", "الاستشارات المرئية"), icon: Video },
    { id: "calendar", name: "Calendar", detail: l("Clinic scheduling", "جدولة العيادة"), icon: CalendarCheck },
  ],
};

export const securitySection = {
  eyebrow: l("Security by design", "الأمان أساس التصميم"),
  title: l("Your clinic stays connected. Your data stays protected.", "عيادتك متصلة دائمًا وبياناتك محمية."),
  desc: l(
    "Thoughtful access controls and secure infrastructure support your team without getting in the way of care.",
    "تدعم ضوابط الوصول الدقيقة والبنية التحتية الآمنة فريقك دون أن تعيق تقديم الرعاية.",
  ),
  points: [
    {
      icon: ShieldCheck,
      title: l("Protected patient information", "حماية بيانات المرضى"),
      desc: l("Patient records are handled through secure, authenticated workflows.", "تُدار سجلات المرضى عبر مسارات عمل آمنة وموثّقة."),
    },
    {
      icon: Lock,
      title: l("Role-based access", "صلاحيات حسب الدور"),
      desc: l("Separate admin and doctor workspaces keep access clear and controlled.", "تحافظ مساحات العمل المنفصلة للإدارة والأطباء على وضوح الصلاحيات والتحكم بها."),
    },
    {
      icon: Zap,
      title: l("Secure payment workflows", "مسارات دفع آمنة"),
      desc: l("Online payments are processed through trusted payment providers.", "تُعالج المدفوعات الإلكترونية عبر مزودي دفع موثوقين."),
    },
    {
      icon: Globe,
      title: l("Ready to grow with you", "جاهز للنمو معك"),
      desc: l("A flexible foundation for independent practices and growing clinic teams.", "أساس مرن للعيادات المستقلة وفرق العيادات المتنامية."),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Demo page + form                                                          */
/* ────────────────────────────────────────────────────────────────────────── */

export const demoPage = {
  eyebrow: l("Book a demo", "احجز عرضًا"),
  title: l("See One Clinic in action", "شاهد وان كلينك أثناء العمل"),
  desc: l(
    "Tell us a little about your clinic and we'll get in touch to arrange a personalised walkthrough.",
    "أخبرنا قليلًا عن عيادتك وسنتواصل معك لترتيب جولة تعريفية مخصصة.",
  ),
  expect: [
    l("A short walkthrough tailored to your clinic", "جولة قصيرة مصممة لعيادتك"),
    l("Answers to your questions from our team", "إجابات على أسئلتك من فريقنا"),
    l("No commitment, no payment details", "دون التزام أو بيانات دفع"),
  ],
  expectTitle: l("What to expect", "ماذا تتوقع"),
  contactTitle: l("Prefer to talk first?", "تفضّل التحدث أولًا؟"),
  contactDesc: l(
    "Reach the team directly and we'll arrange a time that suits your clinic.",
    "تواصل مع الفريق مباشرة وسنحدد موعدًا يناسب عيادتك.",
  ),
};

export const demoForm = {
  fields: {
    name: l("Full name", "الاسم الكامل"),
    email: l("Work email", "البريد الإلكتروني للعمل"),
    phone: l("Phone number", "رقم الهاتف"),
    clinic: l("Clinic name", "اسم العيادة"),
    size: l("Number of doctors", "عدد الأطباء"),
    country: l("Country", "الدولة"),
    branches: l("Number of branches", "عدد الفروع"),
    software: l("Current clinic software (optional)", "البرنامج الحالي للعيادة (اختياري)"),
    requirements: l("What does your clinic need? (optional)", "ما المتطلبات التي تحتاجها عيادتك؟ (اختياري)"),
    message: l("Anything you'd like us to know? (optional)", "هل تود إخبارنا بشيء؟ (اختياري)"),
  },
  sizeOptions: [
    { value: "1", label: l("Just me", "أنا فقط") },
    { value: "2-5", label: l("2–5 doctors", "2–5 أطباء") },
    { value: "6-15", label: l("6–15 doctors", "6–15 طبيبًا") },
    { value: "16+", label: l("16+ doctors", "16+ طبيبًا") },
  ],
  branchOptions: [
    { value: "1", label: l("1 branch", "فرع واحد") },
    { value: "2-3", label: l("2–3 branches", "2–3 فروع") },
    { value: "4-10", label: l("4–10 branches", "4–10 فروع") },
    { value: "11+", label: l("11+ branches", "11 فرعًا أو أكثر") },
  ],
  requirementOptions: [
    { value: "appointments", label: l("Appointment scheduling", "جدولة المواعيد") },
    { value: "patient-records", label: l("Patient records", "سجلات المرضى") },
    { value: "billing", label: l("Billing & payments", "الفوترة والمدفوعات") },
    { value: "whatsapp", label: l("WhatsApp reminders", "تذكيرات واتساب") },
    { value: "video", label: l("Video consultations", "الاستشارات المرئية") },
    { value: "prescriptions", label: l("Digital prescriptions", "الوصفات الرقمية") },
    { value: "multi-branch", label: l("Multi-branch management", "إدارة الفروع المتعددة") },
    { value: "reports", label: l("Reports & analytics", "التقارير والتحليلات") },
  ],
  sizePlaceholder: l("Select doctor count", "اختر عدد الأطباء"),
  branchPlaceholder: l("Select branch count", "اختر عدد الفروع"),
  countryPlaceholder: l("Search by country or dialing code", "ابحث بالدولة أو رمز الاتصال"),
  dialPlaceholder: l("Country code", "رمز الدولة"),
  noCountryResults: l("No countries found", "لم يتم العثور على دول"),
  phonePlaceholder: l("Phone number", "رقم الهاتف"),
  softwarePlaceholder: l("e.g. Practo, Cliniko, Excel, or none", "مثال: Practo أو Cliniko أو Excel أو لا يوجد"),
  submit: l("Request demo", "اطلب العرض"),
  sending: l("Sending…", "جارٍ الإرسال…"),
  required: l("Please fill in the required fields.", "يرجى تعبئة الحقول المطلوبة."),
  invalidEmail: l("Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا."),
  invalidPhone: l("Enter a valid phone number.", "أدخل رقم هاتف صحيحًا."),
  error: l(
    "We couldn't send your request. Please try again or email us directly.",
    "تعذّر إرسال طلبك. يرجى المحاولة مرة أخرى أو مراسلتنا مباشرة.",
  ),
  tooMany: l(
    "Too many requests from this device. Please try again in a few minutes.",
    "طلبات كثيرة من هذا الجهاز. يرجى المحاولة مرة أخرى بعد بضع دقائق.",
  ),
  success: {
    title: l("Thank you — request received", "شكرًا لك — تم استلام طلبك"),
    desc: l(
      "Thanks for reaching out to One Clinic. Our team will review your request and contact you shortly.",
      "شكرًا لتواصلك مع وان كلينك. سيراجع فريقنا طلبك ويتواصل معك قريبًا.",
    ),
    emailNote: l("A confirmation has been sent to your email.", "أرسلنا رسالة تأكيد إلى بريدك الإلكتروني."),
    emailIssue: l(
      "Your request reached our team, but we couldn't send the confirmation email. Please contact us directly if you need help.",
      "وصل طلبك إلى فريقنا، لكن تعذّر إرسال رسالة التأكيد. يرجى التواصل معنا مباشرة إذا احتجت إلى المساعدة.",
    ),
    back: l("Back to home", "العودة إلى الرئيسية"),
  },
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Footer                                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

export const footerContent = {
  blurb: l(
    "One Clinic is clinic management software that brings booking, scheduling, payments and prescriptions into one platform.",
    "وان كلينك برنامج لإدارة العيادات يجمع الحجز والجدولة والمدفوعات والوصفات في منصة واحدة.",
  ),
  explore: l("Explore", "استكشف"),
  getInTouch: l("Get in touch", "تواصل معنا"),
  rights: l("All rights reserved.", "جميع الحقوق محفوظة."),
  by: l("by", "من"),
};
