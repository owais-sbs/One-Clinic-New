import { l } from "./lang";

export const heroData = {
  badge: l("Clinic management platform", "منصة إدارة العيادات المتكاملة"),
  title: l("One Clinic for every desk and every consult.", "وان كلينك لكل مكتب استقبال ولكل استشارة."),
  subtitle: l(
    "Online booking, scheduling, and billing for your front desk. Patient records, digital prescriptions, and video visits for your doctors. Every branch on one platform.",
    "الحجز الإلكتروني والجدولة والفوترة لمكتب الاستقبال. وسجلات المرضى والوصفات الرقمية والاستشارات المرئية لأطبائك. كل الفروع في منصة واحدة.",
  ),
  emailPlaceholder: l("Work email", "بريد العمل الإلكتروني"),
  ctaLabel: l("Book a demo", "احجز عرضًا"),
  trialNote: l(
    "Our team sets up your personalized clinic walkthrough. No payment details required.",
    "يقوم فريقنا بإعداد جولة مخصصة لعيادتك. لا حاجة لبيانات الدفع.",
  ),
  leftCard: {
    eyebrow: l("Front desk & operations", "الاستقبال والعمليات"),
    title: l("Every desk. Book, check in, done.", "كل مكتب. احجز، سجّل الوصول، تم."),
  },
  rightCard: {
    eyebrow: l("Doctors & care teams", "الأطباء وفرق الرعاية"),
    title: l("Every consult. Chart, prescribe, follow up.", "كل استشارة. دوّن، اصف العلاج، تابع."),
  },
};

export type ClinicSide = "operations" | "doctors";

export const solutionsData = {
  title: l("Choose your side of the clinic", "اختر جانب العمل في عيادتك"),
  subtitle: l(
    "Pick your team to see the tools, the daily workflow, and the screens that matter most.",
    "اختر فريقك لاستعراض الأدوات وسير العمل اليومي والشاشات التي تهمك.",
  ),
  tabs: {
    operations: l("Clinic operations", "إدارة العيادة والاستقبال"),
    doctors: l("Doctors & care", "الأطباء والرعاية"),
  },
  cards: {
    operations: [
      {
        title: l("Fill the schedule", "إدارة المواعيد بسهولة"),
        desc: l(
          "Patients book online in seconds or receptionists slot walk-ins by doctor, specialty, and room.",
          "يحجز المرضى عبر الإنترنت خلال ثوانٍ أو يضيف الاستقبال المراجعين حسب الطبيب والتخصص والغرفة.",
        ),
        wide: true,
        kind: "booking" as const,
      },
      {
        title: l("Cut no-shows with WhatsApp", "تقليل التغيب عبر واتساب"),
        desc: l(
          "Automated WhatsApp and email reminders confirm visits, share clinic location, and handle reschedules.",
          "تذكيرات تلقائية عبر واتساب والبريد تؤكد المواعيد وتشارك موقع العيادة وتدير إعادة الجدولة.",
        ),
        wide: true,
        kind: "whatsapp" as const,
      },
      {
        title: l("Manage the waiting room", "إدارة غرفة الانتظار"),
        desc: l(
          "Track checked-in patients, in-consult status, and room readiness from one live queue.",
          "تابع المرضى المسجلين وحالة الاستشارة وجاهزية الغرف من قائمة انتظار مباشرة واحدة.",
        ),
        wide: false,
        kind: "queue" as const,
      },
      {
        title: l("Collect payments cleanly", "تحصيل المدفوعات بوضوح"),
        desc: l(
          "Accept cards online at booking or settle at the desk with instant branded invoices.",
          "اقبل البطاقات عند الحجز أو عند الاستقبال مع فواتير فورية باسم عيادتك.",
        ),
        wide: false,
        kind: "billing" as const,
      },
      {
        title: l("Read the day", "قراءة ملخص اليوم"),
        desc: l(
          "See daily appointments, collected revenue, cancellations, and doctor utilization at a glance.",
          "اطلع على المواعيد اليومية والإيرادات المحصلة والإلغاءات وإنتاجية الأطباء بنظرة واحدة.",
        ),
        wide: false,
        kind: "daily" as const,
      },
    ],
    doctors: [
      {
        title: l("Open the chart in one click", "افتح ملف المريض بنقرة"),
        desc: l(
          "View visit history, vitals, allergies, and past notes before the patient even steps in.",
          "اطلع على سجل الزيارات والعلامات الحيوية والحساسيات والملاحظات السابقة قبل دخول المريض.",
        ),
        wide: true,
        kind: "emr" as const,
      },
      {
        title: l("Write digital prescriptions", "أصدر وصفات طبية رقمية"),
        desc: l(
          "Build structured prescriptions with dosage, duration, and doctor signature—ready as PDF or WhatsApp.",
          "أنشئ وصفات منظمة بالجرعة والمدة وتوقيع الطبيب — جاهزة كملف PDF أو عبر واتساب.",
        ),
        wide: true,
        kind: "rx" as const,
      },
      {
        title: l("Run HD video consults", "أجرِ استشارات مرئية عالية الدقة"),
        desc: l(
          "Launch secure telehealth sessions directly from the appointment card with zero extra apps.",
          "ابدأ جلسات الرعاية عن بُعد مباشرة من بطاقة الموعد دون الحاجة لتطبيقات إضافية.",
        ),
        wide: false,
        kind: "video" as const,
      },
      {
        title: l("Schedule follow-ups fast", "حدد مواعيد المتابعة بسرعة"),
        desc: l(
          "Book the next check-up right inside the consultation screen and sync with reception.",
          "احجز موعد المتابعة التالي مباشرة من شاشة الاستشارة مع مزامنة فورية مع الاستقبال.",
        ),
        wide: false,
        kind: "followup" as const,
      },
      {
        title: l("Track your earnings", "تابع مستحقاتك وجدولك"),
        desc: l(
          "Doctors get clear visibility into completed consults, commissions, and payout summaries.",
          "يحصل الأطباء على رؤية واضحة للاستشارات المكتملة والنسب وملخصات المستحقات.",
        ),
        wide: false,
        kind: "earnings" as const,
      },
    ],
  },
};

export const statsStripData = [
  { value: "40+", label: l("clinic features available today", "ميزة طبية وإدارية متاحة اليوم") },
  { value: "12+", label: l("clinical & admin workflows", "مسار عمل طبي وإداري") },
  { value: "2", label: l("languages, with full RTL layout", "لغات مع دعم كامل للاتجاه من اليمين لليسار") },
  { value: "7-day", label: l("guided clinic onboarding", "إعداد وتدريب موجّه لمدة 7 أيام") },
];

export const overviewData = {
  title: l("Open the next branch without starting over", "افتح الفرع التالي دون أن تبدأ من الصفر"),
  subtitle: l(
    "Set your clinic brand, services, and doctors once, then let each location run its own daily schedule.",
    "اضبط هوية عيادتك وخدماتك وأطباءك مرة واحدة، ثم دع كل فرع يدير جدوله اليومي باستقلالية.",
  ),
  cards: [
    {
      title: l("Every branch, one brand", "كل فرع تحت هوية واحدة"),
      desc: l(
        "Branches sit under one medical group, each with its own rooms, hours, and local team.",
        "تعمل جميع الفروع تحت مجموعة طبية واحدة، ولكل فرع غرفه وساعاته وفريقه الخاص.",
      ),
      kind: "branches" as const,
    },
    {
      title: l("Configure services once", "اضبط الخدمات مرة واحدة"),
      desc: l(
        "Define consultation types, durations, and pricing templates once and roll them out across locations.",
        "عرّف أنواع الاستشارات ومددها وأسعارها مرة واحدة وطبّقها عبر جميع الفروع.",
      ),
      kind: "services" as const,
    },
    {
      title: l("The right screen for each person", "الشاشة المناسبة لكل دور"),
      desc: l(
        "Admins, doctors, and front-desk coordinators only see the tools and patient data their role needs.",
        "يرى المدراء والأطباء وموظفو الاستقبال الأدوات وبيانات المرضى الخاصة بدورهم فقط.",
      ),
      kind: "roles" as const,
    },
  ],
};

export const walkthroughData = {
  title: l("Watch One Clinic work", "شاهد وان كلينك أثناء العمل"),
  subtitle: l(
    "An interactive walkthrough with sample clinic data. Pick any chapter to preview the flow.",
    "جولة تفاعلية ببيانات عيادة تجريبية. اختر أي مرحلة لمعاينة سير العمل.",
  ),
  chapters: [
    {
      id: "book",
      step: l("Chapter 1", "المرحلة 1"),
      title: l("Patient books & pays online", "يحجز المريض ويدفع إلكترونيًا"),
      desc: l(
        "A patient picks a specialty, chooses Dr. Nadia, selects 10:30 AM, and pays the consultation fee.",
        "يختار المريض التخصص والدكتورة نادية وموعد 10:30 صباحًا ويدفع رسوم الاستشارة.",
      ),
    },
    {
      id: "remind",
      step: l("Chapter 2", "المرحلة 2"),
      title: l("WhatsApp confirms automatically", "تأكيد تلقائي عبر واتساب"),
      desc: l(
        "One Clinic sends an instant booking confirmation and a 24-hour reminder with a 1-tap reschedule link.",
        "يرسل وان كلينك تأكيدًا فوريًا وتذكيرًا قبل 24 ساعة مع رابط سهل لإعادة الجدولة.",
      ),
    },
    {
      id: "consult",
      step: l("Chapter 3", "المرحلة 3"),
      title: l("Doctor charts & prescribes", "يدوّن الطبيب ويصدر الوصفة"),
      desc: l(
        "The doctor opens the patient timeline, records vitals and clinical notes, and signs a digital Rx.",
        "يفتح الطبيب سجل المريض ويسجل العلامات الحيوية والملاحظات ويعتمد وصفة طبية رقمية.",
      ),
    },
    {
      id: "settle",
      step: l("Chapter 4", "المرحلة 4"),
      title: l("Reports & earnings update live", "تحديث التقارير والمستحقات لحظيًا"),
      desc: l(
        "Clinic revenue, doctor payout share, and patient follow-up reminders update automatically.",
        "تتحدث إيرادات العيادة ونسبة الطبيب وتذكيرات المتابعة تلقائيًا.",
      ),
    },
  ],
};

export const foundationData = {
  title: l("One foundation under every visit", "أساس واحد متين لكل زيارة"),
  subtitle: l(
    "Whatever specialty your clinic runs, these essentials come built in.",
    "أيًا كان تخصص عيادتك، هذه الأساسيات تأتي مدمجة بالكامل.",
  ),
  cards: [
    {
      title: l("See which services drive your day", "اعرف الخدمات الأكثر طلبًا"),
      desc: l("Live clinic dashboards and per-doctor, per-service revenue breakdowns.", "لوحات تحكم مباشرة وتفاصيل الإيرادات لكل طبيب ولكل خدمة."),
      wide: true,
      kind: "analytics" as const,
    },
    {
      title: l("Know your returning patients", "اعرف مرضاك المراجعين"),
      desc: l("Instant patient lookup by mobile number with full visit and prescription history.", "بحث فوري عن المريض برقم الجوال مع سجل الزيارات والوصفات الكامل."),
      wide: true,
      kind: "patients" as const,
    },
    {
      title: l("Two languages, one switch", "لغتان، تبديل بضغطة زر"),
      desc: l("English and Arabic with full right-to-left (RTL) layout across patient and clinic screens.", "العربية والإنجليزية مع دعم كامل للاتجاه من اليمين لليسار في جميع الشاشات."),
      wide: false,
      kind: "bilingual" as const,
    },
    {
      title: l("Nothing slips by", "لا شيء يضيع أو يُنسى"),
      desc: l("Every booking edit, reschedule, cancellation, and refund is logged with user and timestamp.", "كل تعديل حجز أو إعادة جدولة أو إلغاء مسجل باسم المستخدم والوقت."),
      wide: false,
      kind: "audit" as const,
    },
    {
      title: l("Tax & invoices, set once", "الضرائب والفواتير تُضبط مرة واحدة"),
      desc: l("Automated PDF receipts and tax rules applied cleanly to every consultation.", "إيصالات PDF تلقائية وقواعد ضريبية تُطبق بدقة على كل استشارة."),
      wide: false,
      kind: "tax" as const,
    },
  ],
};

export const useCasesData = {
  title: l("How different clinics use One Clinic", "كيف تستخدم العيادات المختلفة وان كلينك"),
  subtitle: l(
    "Tailored workflows for solo practices, multi-specialty polyclinics, dental studios, and telehealth teams.",
    "مسارات عمل مخصصة للعيادات الفردية والمجمعات متعددة التخصصات وعيادات الأسنان والرعاية عن بُعد.",
  ),
  items: [
    {
      id: "polyclinic",
      title: l("Multi-specialty polyclinic", "مجمع عيادات متعدد التخصصات"),
      desc: l(
        "Coordinate 10+ doctors across departments with shared reception, room scheduling, and per-doctor payout tracking.",
        "نسّق أكثر من 10 أطباء عبر الأقسام مع استقبال مشترك وجدولة غرف وتتبع مستحقات كل طبيب.",
      ),
      stats: [
        { label: l("Doctors active", "الأطباء النشطون"), value: "14" },
        { label: l("Today's visits", "زيارات اليوم"), value: "68" },
        { label: l("No-show rate", "نسبة التغيب"), value: "3.2%" },
      ],
      doctor: "Dr. Tariq Mansoor · Cardiology",
      slots: ["09:30 AM · Checked in", "10:00 AM · In consult", "10:30 AM · Confirmed", "11:00 AM · Video visit"],
    },
    {
      id: "dental",
      title: l("Dental & aesthetics studio", "عيادة أسنان وتجميل"),
      desc: l(
        "Manage multi-session treatment plans, before/after notes, chair availability, and automated follow-up reminders.",
        "أدر خطط العلاج متعددة الجلسات والملاحظات وتوفر الكراسي وتذكيرات المتابعة التلقائية.",
      ),
      stats: [
        { label: l("Treatment chairs", "كراسي العلاج"), value: "5" },
        { label: l("Follow-ups booked", "مواعيد المتابعة"), value: "24" },
        { label: l("Deposit collected", "الدفعات المقدمة"), value: "100%" },
      ],
      doctor: "Dr. Maya Haddad · Cosmetic Dentistry",
      slots: ["10:00 AM · Smile consult", "11:15 AM · Aligners check", "01:00 PM · Hygiene", "02:30 PM · Crown prep"],
    },
    {
      id: "physio",
      title: l("Physiotherapy & rehab center", "مركز علاج طبيعي وتأهيل"),
      desc: l(
        "Book recurring rehab packages, track session progress notes, and let patients reschedule easily via WhatsApp.",
        "احجز باقات التأهيل المتكررة وتابع تقدم الجلسات ومكّن المرضى من إعادة الجدولة بسهولة عبر واتساب.",
      ),
      stats: [
        { label: l("Active care plans", "خطط العلاج النشطة"), value: "42" },
        { label: l("Sessions this week", "جلسات الأسبوع"), value: "118" },
        { label: l("Renewal rate", "نسبة التجديد"), value: "89%" },
      ],
      doctor: "Dr. Omar Khalil · Sports Rehab",
      slots: ["09:00 AM · Knee rehab (4/8)", "10:00 AM · Post-op eval", "11:00 AM · Spine therapy", "12:00 PM · Mobility screen"],
    },
    {
      id: "telehealth",
      title: l("Telehealth & diagnostics", "الاستشارات المرئية والمختبرات"),
      desc: l(
        "Run video consultations with instant digital prescriptions, lab document sharing, and online card checkout.",
        "أجرِ استشارات مرئية مع وصفات رقمية فورية ومشاركة نتائج المختبر والدفع الإلكتروني.",
      ),
      stats: [
        { label: l("Video consults today", "استشارات مرئية اليوم"), value: "31" },
        { label: l("Rx issued digitally", "وصفات رقمية صادرة"), value: "100%" },
        { label: l("Avg wait time", "متوسط الانتظار"), value: "4 min" },
      ],
      doctor: "Dr. Sara Al-Rashid · Family Medicine",
      slots: ["10:15 AM · HD Video Room", "10:45 AM · Lab review", "11:15 AM · Rx renewal", "11:45 AM · Follow-up"],
    },
  ],
};

export const integrationsData = {
  title: l("Plugs into how you get paid and communicate", "يتكامل مع وسائل الدفع والتواصل لديك"),
  subtitle: l(
    "Online payments, automated patient reminders, and video consultations connected cleanly out of the box.",
    "المدفوعات الإلكترونية وتذكيرات المرضى التلقائية والاستشارات المرئية متصلة بسلاسة من اليوم الأول.",
  ),
  groups: [
    {
      heading: l("Online payments", "المدفوعات الإلكترونية"),
      items: [
        { name: "Stripe", badge: l("Global cards & Apple Pay", "بطاقات عالمية وApple Pay"), code: "ST" },
        { name: "Razorpay", badge: l("UPI, cards & netbanking", "UPI والبطاقات والتحويل"), code: "RZ" },
        { name: l("Clinic Desk", "الدفع في العيادة"), badge: l("Cash, POS card & split", "نقدًا وجهاز دفع وتقسيم"), code: "CD" },
      ],
    },
    {
      heading: l("Patient care & communication", "التواصل ورعاية المرضى"),
      items: [
        { name: "WhatsApp Business", badge: l("Confirmations & reminders", "تأكيدات وتذكيرات تلقائية"), code: "WA" },
        { name: l("HD Video Visits", "استشارات مرئية"), badge: l("Built-in telehealth room", "غرفة استشارة مدمجة"), code: "VD" },
        { name: l("Email & PDF Rx", "البريد والوصفات PDF"), badge: l("Receipts & prescriptions", "الإيصالات والوصفات"), code: "EM" },
      ],
    },
  ],
};

export const pricingData = {
  title: l("Simple pricing. No surprises.", "أسعار واضحة. بلا مفاجآت."),
  subtitle: l(
    "Every plan includes a guided 7-day trial, onboarding support, and zero hidden per-appointment fees.",
    "تشمل كل باقة تجربة موجّهة لمدة 7 أيام ودعم الإعداد دون أي رسوم خفية على المواعيد.",
  ),
  billing: {
    monthly: l("Monthly", "شهري"),
    annual: l("Annual (Save 20%)", "سنوي (وفر 20%)"),
  },
  plans: [
    {
      name: l("Starter", "الأساسية"),
      desc: l("For solo doctors & boutique clinics", "للأطباء المستقلين والعيادات الصغيرة"),
      monthlyPrice: "$39",
      annualPrice: "$31",
      annualNote: l("Billed annually · $372/yr", "تُدفع سنويًا · 372$/سنة"),
      recommended: false,
      cta: l("Start 7-day trial", "ابدأ تجربة 7 أيام"),
      features: [
        l("Up to 2 doctors & 1 branch", "حتى طبيبين وفرع واحد"),
        l("Online appointment booking page", "صفحة حجز مواعيد إلكترونية"),
        l("Patient EMR & digital prescriptions", "سجلات المرضى والوصفات الرقمية"),
        l("Email reminders & PDF invoices", "تذكيرات البريد وفواتير PDF"),
      ],
    },
    {
      name: l("Growth", "النمو"),
      desc: l("For busy multi-doctor clinics", "للعيادات النشطة متعددة الأطباء"),
      monthlyPrice: "$89",
      annualPrice: "$71",
      annualNote: l("Billed annually · $852/yr", "تُدفع سنويًا · 852$/سنة"),
      recommended: true,
      badge: l("Recommended", "الأكثر شيوعًا"),
      cta: l("Book a demo", "احجز عرضًا"),
      features: [
        l("Up to 15 doctors & 3 branches", "حتى 15 طبيبًا و3 فروع"),
        l("WhatsApp automated reminders", "تذكيرات واتساب التلقائية"),
        l("HD video consultations & Stripe/Razorpay", "استشارات مرئية ودفع إلكتروني"),
        l("Doctor earnings & analytics dashboard", "لوحة مستحقات الأطباء والتحليلات"),
        l("English & Arabic (RTL) patient portal", "بوابة مرضى بالعربية والإنجليزية"),
      ],
    },
    {
      name: l("Enterprise", "المؤسسات"),
      desc: l("For medical groups & hospital networks", "للمجموعات الطبية والمراكز الكبرى"),
      monthlyPrice: l("Custom", "مخصص"),
      annualPrice: l("Custom", "مخصص"),
      annualNote: l("Tailored volume & SLA", "باقة مخصصة واتفاقية مستوى خدمة"),
      recommended: false,
      cta: l("Talk to sales", "تواصل مع المبيعات"),
      features: [
        l("Unlimited doctors & branches", "عدد غير محدود من الأطباء والفروع"),
        l("Custom roles, permissions & audit logs", "صلاحيات مخصصة وسجلات تدقيق"),
        l("Dedicated onboarding & data migration", "إعداد مخصص ونقل البيانات"),
        l("Priority WhatsApp & engineering support", "دعم فني وأولوية عبر واتساب"),
      ],
    },
  ],
};

export const videoShowcaseData = {
  badge: l("Product film", "عرض تعريفي للمنتج"),
  title: l("See One Clinic in motion", "شاهد وان كلينك في العمل"),
  subtitle: l(
    "A complete look at how front-desk teams, doctors, and patients move through one connected clinic platform.",
    "نظرة شاملة على كيفية تفاعل فرق الاستقبال والأطباء والمرضى ضمن منصة عيادة واحدة متصلة.",
  ),
  caption: l("One Clinic · Connected Clinic Operations", "وان كلينك · عمليات عيادة متصلة"),
};

export const faqData = {
  title: l("Questions, answered", "إجابات على أسئلتكم"),
  subtitle: l("Still have a question? Talk to us below.", "هل لديك سؤال آخر؟ تواصل معنا أدناه."),
  items: [
    {
      q: l("What is One Clinic?", "ما هو وان كلينك؟"),
      a: l(
        "One Clinic is an all-in-one clinic management platform built for modern healthcare practices. It connects online booking, front-desk scheduling, patient records, digital prescriptions, WhatsApp reminders, video consultations, and billing in one clean workspace.",
        "وان كلينك منصة متكاملة لإدارة العيادات الحديثة. تجمع الحجز الإلكتروني وجدولة الاستقبال وسجلات المرضى والوصفات الرقمية وتذكيرات واتساب والاستشارات المرئية والفوترة في مساحة عمل واحدة.",
      ),
    },
    {
      q: l("How does the 7-day trial and demo work?", "كيف تعمل التجربة والعرض التوضيحي؟"),
      a: l(
        "Submit your work email or book a demo with our team. We configure a sample workspace tailored to your clinic's specialties, walk your team through it, and help you go live without any upfront payment details.",
        "أدخل بريدك الإلكتروني أو احجز عرضًا مع فريقنا. نجهز مساحة عمل مخصصة لتخصصات عيادتك ونشرحها لفريقك ونساعدك على الانطلاق دون أي بيانات دفع مسبقة.",
      ),
    },
    {
      q: l("Can we manage multiple clinic branches and doctors?", "هل يمكننا إدارة عدة فروع وأطباء؟"),
      a: l(
        "Yes. You can manage multiple branches under one brand, assign doctors to specific locations and schedules, and track revenue and doctor earnings per branch.",
        "نعم. يمكنك إدارة عدة فروع تحت علامة واحدة وتعيين الأطباء لكل فرع وجدول ومتابعة الإيرادات ومستحقات الأطباء لكل فرع.",
      ),
    },
    {
      q: l("Do patients need to download an app?", "هل يحتاج المريض إلى تحميل تطبيق؟"),
      a: l(
        "No. Patients book appointments, join video consultations, receive WhatsApp reminders, and download their digital prescriptions directly from any mobile or desktop browser.",
        "لا. يحجز المريض موعده وينضم للاستشارة المرئية ويستلم تذكيرات واتساب ويحمّل وصفاته الرقمية مباشرة من متصفح الجوال أو الكمبيوتر.",
      ),
    },
    {
      q: l("Does One Clinic support Arabic and English?", "هل يدعم وان كلينك اللغة العربية والإنجليزية؟"),
      a: l(
        "Yes. One Clinic supports instant switching between English and Arabic with full right-to-left (RTL) layout across the clinic portal and patient booking experience.",
        "نعم. يدعم وان كلينك التبديل الفوري بين العربية والإنجليزية مع تخطيط كامل من اليمين لليسار عبر بوابة العيادة وتجربة حجز المرضى.",
      ),
    },
    {
      q: l("Which payment gateways are supported?", "ما بوابات الدفع المدعومة؟"),
      a: l(
        "One Clinic integrates natively with Stripe and Razorpay for online booking payments, and also supports recording cash, card terminal, or split payments at the clinic reception desk.",
        "يتكامل وان كلينك مع Stripe وRazorpay للدفع الإلكتروني عند الحجز، كما يدعم تسجيل الدفع النقدي أو عبر جهاز البطاقة في مكتب الاستقبال.",
      ),
    },
  ],
};

export const finalCtaData = {
  title: l("Ready to see it with your own clinic?", "جاهز لتجربته مع عيادتك؟"),
  subtitle: l(
    "Start a guided 7-day trial or book a personalized walkthrough. Pick your specialties and your clinic workspace is ready.",
    "ابدأ تجربة موجّهة لمدة 7 أيام أو احجز جولة مخصصة. اختر تخصصاتك وستكون مساحة عيادتك جاهزة.",
  ),
};

export const contactFeatureOptions = [
  { id: "Online Appointment Booking", label: l("Online Appointment Booking", "حجز المواعيد الإلكتروني") },
  { id: "Patient EMR & Records", label: l("Patient EMR & Records", "السجلات الطبية للمرضى") },
  { id: "WhatsApp Reminders", label: l("WhatsApp Reminders", "تذكيرات واتساب") },
  { id: "Digital Prescriptions", label: l("Digital Prescriptions", "الوصفات الطبية الرقمية") },
  { id: "HD Video Consultations", label: l("HD Video Consultations", "الاستشارات المرئية") },
  { id: "Billing & Payments", label: l("Billing & Payments (Stripe / Razorpay)", "الفوترة والمدفوعات") },
  { id: "Multi-Branch Management", label: l("Multi-Branch Management", "إدارة الفروع المتعددة") },
  { id: "Analytics & Doctor Earnings", label: l("Analytics & Doctor Earnings", "التحليلات ومستحقات الأطباء") },
  { id: "Pricing & Custom Plan", label: l("Pricing & Custom Plan", "الأسعار والباقات المخصصة") },
  { id: "General Inquiry", label: l("General Inquiry", "استفسار عام") },
];

export const contactData = {
  title: l("Let's talk.", "لنتحدث."),
  subtitle: l(
    "Questions, multi-branch pricing, or want to see how One Clinic fits your practice? Send us a message and our team will reply promptly.",
    "لديك أسئلة أو تحتاج تسعيرًا لعدة فروع أو ترغب بمعرفة كيف يناسب وان كلينك عيادتك؟ أرسل لنا رسالة وسيرد فريقنا سريعًا.",
  ),
  labels: {
    email: l("Email", "البريد الإلكتروني"),
    phone: l("Phone", "الهاتف"),
    location: l("Location", "الموقع"),
    name: l("Name", "الاسم"),
    namePlaceholder: l("Your full name", "اسمك الكامل"),
    workEmail: l("Email", "البريد الإلكتروني"),
    emailPlaceholder: l("you@clinic.com", "you@clinic.com"),
    clinicName: l("Clinic / Practice name", "اسم العيادة / المركز"),
    clinicPlaceholder: l("e.g. Horizon Medical Center", "مثال: مركز الأفق الطبي"),
    subject: l("Subject", "الموضوع"),
    subjectPlaceholder: l("How can we help your clinic?", "كيف يمكننا مساعدة عيادتك؟"),
    message: l("Message", "الرسالة"),
    messagePlaceholder: l("Tell us about your clinic, doctors, or questions...", "أخبرنا عن عيادتك وعدد الأطباء أو استفسارك..."),
    submit: l("Send message", "إرسال الرسالة"),
    sending: l("Sending...", "جارٍ الإرسال..."),
    successTitle: l("Message sent", "تم إرسال الرسالة"),
    successDesc: l(
      "Thanks for reaching out! Our One Clinic team has received your message and will get back to you shortly.",
      "شكرًا لتواصلك! استلم فريق وان كلينك رسالتك وسيتواصل معك قريبًا.",
    ),
    sendAnother: l("Send another message", "إرسال رسالة أخرى"),
    fullDemoLink: l("Need a full tailored demo? Fill out the detailed clinic demo form", "تحتاج عرضًا مفصلاً؟ عبّئ نموذج طلب العرض الكامل"),
  },
};
