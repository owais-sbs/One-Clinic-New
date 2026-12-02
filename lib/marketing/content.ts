import {
  BarChart3,
  CalendarCheck,
  CalendarClock,
  CreditCard,
  FileSignature,
  LayoutDashboard,
  MessageCircle,
  Stethoscope,
  Video,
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
    features: l("Features", "المزايا"),
    platform: l("Platform", "المنصة"),
    howItWorks: l("How it works", "كيف يعمل"),
    faq: l("FAQ", "الأسئلة الشائعة"),
    bookDemo: l("Book a demo", "احجز عرضًا"),
    menu: l("Menu", "القائمة"),
    language: l("Switch language", "تغيير اللغة"),
  },
  illustrative: l("Illustrative product preview", "معاينة توضيحية للمنتج"),
};

/* ────────────────────────────────────────────────────────────────────────── */
/* Hero                                                                      */
/* ────────────────────────────────────────────────────────────────────────── */

export const hero = {
  badge: l("Clinic management software", "برنامج إدارة العيادات"),
  title: l("Run your entire clinic from one simple platform", "أدِر عيادتك بالكامل من منصة واحدة بسيطة"),
  subtitle: l(
    "Booking, scheduling, payments, reminders, video consultations and prescriptions — connected in a single workspace for your admins and doctors.",
    "الحجز والجدولة والمدفوعات والتذكيرات والاستشارات المرئية والوصفات الطبية — مترابطة في مساحة عمل واحدة للإدارة والأطباء.",
  ),
  primaryCta: l("Book a demo", "احجز عرضًا"),
  secondaryCta: l("Explore features", "استكشف المزايا"),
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
  eyebrow: l("Features", "المزايا"),
  title: l("Everything your clinic needs, in one place", "كل ما تحتاجه عيادتك في مكان واحد"),
  desc: l(
    "A focused set of tools that cover the day-to-day running of a modern clinic.",
    "مجموعة أدوات مركّزة تغطي التشغيل اليومي للعيادة الحديثة.",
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
  eyebrow: l("Platform", "المنصة"),
  title: l("One system, built for the people who run your clinic", "نظام واحد لمن يديرون عيادتك"),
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
  eyebrow: l("How it works", "كيف يعمل"),
  title: l("From booking to prescription, without the paperwork", "من الحجز إلى الوصفة دون أعمال ورقية"),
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
  title: l("See One Clinic in action", "شاهد وان كلينك أثناء العمل"),
  desc: l(
    "Book a short walkthrough and we'll show you how it fits your clinic.",
    "احجز جولة قصيرة وسنوضح لك كيف يناسب وان كلينك عيادتك.",
  ),
  button: l("Book a demo", "احجز عرضًا"),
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
};

export const demoForm = {
  fields: {
    name: l("Full name", "الاسم الكامل"),
    email: l("Work email", "البريد الإلكتروني للعمل"),
    phone: l("Phone number", "رقم الهاتف"),
    clinic: l("Clinic name", "اسم العيادة"),
    size: l("Number of doctors", "عدد الأطباء"),
    country: l("Country", "الدولة"),
    message: l("Anything you'd like us to know? (optional)", "هل تود إخبارنا بشيء؟ (اختياري)"),
  },
  sizeOptions: [
    { value: "1", label: l("Just me", "أنا فقط") },
    { value: "2-5", label: l("2–5 doctors", "2–5 أطباء") },
    { value: "6-15", label: l("6–15 doctors", "6–15 طبيبًا") },
    { value: "16+", label: l("16+ doctors", "16+ طبيبًا") },
  ],
  sizePlaceholder: l("Select", "اختر"),
  submit: l("Request demo", "اطلب العرض"),
  sending: l("Sending…", "جارٍ الإرسال…"),
  required: l("Please fill in the required fields.", "يرجى تعبئة الحقول المطلوبة."),
  invalidEmail: l("Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا."),
  invalidPhone: l("Enter a valid phone number.", "أدخل رقم هاتف صحيحًا."),
  error: l(
    "We couldn't send your request. Please try again or email us directly.",
    "تعذّر إرسال طلبك. يرجى المحاولة مرة أخرى أو مراسلتنا مباشرة.",
  ),
  success: {
    title: l("Thank you — request received", "شكرًا لك — تم استلام طلبك"),
    desc: l(
      "Our team will contact you shortly to arrange your demo.",
      "سيتواصل معك فريقنا قريبًا لترتيب العرض.",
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
