export interface LandingPlan {
  id: string;
  name: string;
  regularPriceBdt: number;
  foundingPriceBdt: number | null;
  includedUsers: number;
  includedDevices: number;
  extraUserPriceBdt: number;
  extraDevicePriceBdt: number;
  annualTotalBdt: number;
  perUserBdt: number;
  highlighted: boolean;
}

export interface LandingSection {
  key: string;
  type: 'hero' | 'benefits' | 'features' | 'steps' | 'security' | 'faq' | 'cta' | 'custom';
  sortOrder: number;
  contentEn: Record<string, any>;
  contentBn: Record<string, any>;
}

export interface LandingVideo {
  kind: 'overview' | 'tutorial' | 'other';
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  youtubeId: string;
  sortOrder: number;
}

export interface LandingUpdate {
  date: string;
  tag: 'NEWS' | 'UPDATE';
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  pinned: boolean;
  publishedAt: string | null;
}

export interface PublicSitePayload {
  settings: {
    contact: {
      whatsappNumber?: string;
      whatsappDemoMessageEn?: string;
      whatsappCustomPlanMessageEn?: string;
      ownerName?: string;
      displayPhone?: string;
      domainText?: string;
      appUrl?: string;
    };
    seo: {
      titleEn?: string;
      titleBn?: string;
      descriptionEn?: string;
      descriptionBn?: string;
      canonicalUrl?: string;
      ogImageUrl?: string;
    };
    pricingDisplay: {
      headingEn?: string;
      headingBn?: string;
      foundingBadgeEn?: string;
      foundingBadgeBn?: string;
      annualRuleEn?: string;
      annualRuleBn?: string;
      customPlanPromptEn?: string;
      customPlanPromptBn?: string;
      customPlanLinkTextEn?: string;
      customPlanLinkTextBn?: string;
      customPlanSuffixEn?: string;
      customPlanSuffixBn?: string;
      highlightedPlanId?: string;
      highlightBadgeEn?: string;
      highlightBadgeBn?: string;
      foundingPricesBdt?: Record<string, number>;
    };
    lastPublishedAt: string | null;
  };
  sections: LandingSection[];
  videos: LandingVideo[];
  updates: LandingUpdate[];
  pricing: {
    plans: LandingPlan[];
    extraUserPriceBdt: number;
    extraDevicePriceBdt: number;
  };
}

export const DEFAULT_SITE_PAYLOAD: PublicSitePayload = {
  settings: {
    contact: {
      whatsappNumber: '8801712635642',
      whatsappDemoMessageEn: 'Hello, I would like a demo of Lawyers eChamber',
      whatsappCustomPlanMessageEn: 'Hello, I would like a custom plan for Lawyers eChamber',
      ownerName: 'MD Rejwan Ahmed Riad',
      displayPhone: '01712635642',
      domainText: 'lawyersechamber.app',
      appUrl: 'https://app.lawyersechamber.app',
    },
    seo: {
      titleEn: 'Lawyers eChamber — Run your whole chamber from one screen',
      titleBn: 'লইয়ার্স ই-চেম্বার — আপনার চেম্বারের সব কাজ, এক জায়গায়',
      descriptionEn:
        'Cases, hearings, clients, files and fees in one place. Made for law chambers in Bangladesh, in Bangla and English.',
      descriptionBn:
        'মামলা, শুনানি, মক্কেল, ফাইল এবং ফি সব এক জায়গায়। বাংলাদেশের ল চেম্বারের জন্য বাংলা ও ইংরেজিতে তৈরি।',
      canonicalUrl: 'https://lawyersechamber.app',
      ogImageUrl: 'https://lawyersechamber.app/brand/lawyers-echamber-logo-full.png',
    },
    pricingDisplay: {
      headingEn: 'Simple monthly plans',
      headingBn: 'সহজ মাসিক প্ল্যান',
      foundingBadgeEn: 'Founding offer: first 10 chambers, price locked for 12 months',
      foundingBadgeBn: 'ফাউন্ডিং অফার: প্রথম ১০টি চেম্বারের জন্য ১২ মাসের ফিক্সড প্রাইস',
      annualRuleEn: 'Extra user or device: ৳100 per month each. Pay yearly and get 2 months free.',
      annualRuleBn: 'অতিরিক্ত ইউজার বা ডিভাইস: প্রতি মাসে ৳১০০। বার্ষিক পেমেন্টে ২ মাস ফ্রি।',
      customPlanPromptEn: 'Need something different?',
      customPlanPromptBn: 'ভিন্ন কিছু প্রয়োজন?',
      customPlanLinkTextEn: 'Contact us',
      customPlanLinkTextBn: 'যোগাযোগ করুন',
      customPlanSuffixEn: 'for a custom plan.',
      customPlanSuffixBn: 'কাস্টম প্ল্যানের জন্য।',
      highlightedPlanId: 'chamber',
      highlightBadgeEn: 'FOR TEAMS',
      highlightBadgeBn: 'টিমের জন্য',
      foundingPricesBdt: { solo: 499, chamber: 999, professional: 1999 },
    },
    lastPublishedAt: null,
  },
  sections: [
    {
      key: 'hero',
      type: 'hero',
      sortOrder: 0,
      contentEn: {
        eyebrow: 'For law chambers in Bangladesh',
        headline: 'Run your whole chamber from one screen.',
        subheadlineBn: 'আপনার চেম্বারের সব কাজ, এক জায়গায়।',
        description: 'Cases, hearings, clients, files and fees in one place. Made for law chambers, in Bangla and English.',
        primaryCta: 'Get a free demo',
        secondaryCta: 'See pricing',
        trialNote: 'Free trial for chambers in Jashore.',
        sampleTitle: "Today's cause list",
        sampleBadge: 'Sample data',
        sampleCaption: 'Illustration with made-up names and cases.',
        sampleRows: [
          { time: '10:30', title: 'Rahman vs. Karim', court: 'Civil Suit · Court 3', stage: 'Hearing' },
          { time: '11:15', title: 'State vs. Hossain', court: 'Criminal Case · Court 1', stage: 'Evidence' },
          { time: '12:00', title: 'Begum vs. Ahmed', court: 'Family Suit · Court 2', stage: 'Order' },
        ],
      },
      contentBn: {
        eyebrow: 'বাংলাদেশের ল চেম্বারের জন্য',
        headline: 'আপনার চেম্বারের সব কাজ, এক জায়গায়।',
        subheadlineBn: 'Run your whole chamber from one screen.',
        description: 'মামলা, শুনানি, মক্কেল, ফাইল এবং ফি সব এক জায়গায়। বাংলা ও ইংরেজিতে।',
        primaryCta: 'ফ্রি ডেমো নিন',
        secondaryCta: 'প্ল্যান ও মূল্য দেখুন',
        trialNote: 'যশোরের চেম্বারের জন্য ফ্রি ট্রায়াল।',
        sampleTitle: 'আজকের কজ লিস্ট',
        sampleBadge: 'নমুনা ডেটা',
        sampleCaption: 'কাল্পনিক নাম ও মামলার উদাহরণ।',
        sampleRows: [
          { time: '১০:৩০', title: 'রহমান বনাম করিম', court: 'দেওয়ানি মামলা · কোর্ট ৩', stage: 'শুনানি' },
          { time: '১১:১৫', title: 'রাষ্ট্র বনাম হোসেন', court: 'ফৌজদারি মামলা · কোর্ট ১', stage: 'সাক্ষ্য' },
          { time: '১২:০০', title: 'বেগম বনাম আহমেদ', court: 'পারিবারিক মামলা · কোর্ট ২', stage: 'আদেশ' },
        ],
      },
    },
    {
      key: 'benefits',
      type: 'benefits',
      sortOrder: 1,
      contentEn: {
        heading: 'Built around how a chamber really works',
        items: [
          {
            icon: 'calendar',
            title: 'Never miss a hearing',
            description: 'Every hearing date sits in one calendar with day, week and month views, and reminders before the date.',
          },
          {
            icon: 'receipt',
            title: 'Know who owes what',
            description: 'Fee agreements, payments and the balance for each client and case, so nothing is chased from memory.',
          },
          {
            icon: 'folder',
            title: 'Know where every file is',
            description: 'Track each physical case file: where it is and who holds it, so no file goes missing in the chamber.',
          },
        ],
      },
      contentBn: {
        heading: 'চেম্বারের বাস্তব কাজের ধরন অনুযায়ী তৈরি',
        items: [
          {
            icon: 'calendar',
            title: 'কোনো শুনানি মিস হবে না',
            description: 'প্রতিটি শুনানির তারিখ এক ক্যালেন্ডারে দিন, সপ্তাহ ও মাস অনুযায়ী দেখুন এবং নির্ধারিত তারিখের আগে রিমাইন্ডার পান।',
          },
          {
            icon: 'receipt',
            title: 'কার কাছে কত পাওনা জানুন',
            description: 'প্রতিটি মক্কেল ও মামলার ফি চুক্তি, পেমেন্ট এবং বকেয়ার হিসাব স্পষ্ট থাকে।',
          },
          {
            icon: 'folder',
            title: 'প্রতিটি ফাইলের অবস্থান জানুন',
            description: 'কোন ফিজিক্যাল ফাইল কোথায় এবং কার কাছে আছে তা ট্র্যাক করুন, চেম্বারে কোনো ফাইল হারাবে না।',
          },
        ],
      },
    },
    {
      key: 'features',
      type: 'features',
      sortOrder: 2,
      contentEn: {
        heading: 'Everything your chamber runs on',
        items: [
          { icon: 'briefcase', title: 'Cases & hearings', description: 'Every case and every date. Adjournments are recorded, never overwritten.' },
          { icon: 'calendar', title: 'Calendar & reminders', description: 'Day, week and month views, with reminders for hearings and appointments.' },
          { icon: 'users', title: 'Clients', description: 'Client records with photos and contact details, and every matter in one place.' },
          { icon: 'folder', title: 'Physical files', description: 'Track where each case file is and who holds it.' },
          { icon: 'receipt', title: 'Fees & billing', description: 'Fee agreements, payments and the balance per client and per case.' },
          { icon: 'wallet', title: 'Chamber expenses', description: 'Record chamber costs and staff advances next to your fees.' },
          { icon: 'shield', title: 'Team & permissions', description: 'Give each person a login with only the access their role needs.' },
          { icon: 'database', title: 'Audit log & backup', description: 'Every change is logged. Export your chamber\'s data and restore it when needed.' },
        ],
      },
      contentBn: {
        heading: 'চেম্বার পরিচালনার সব প্রয়োজনীয় সুবিধা',
        items: [
          { icon: 'briefcase', title: 'মামলা ও শুনানি', description: 'প্রতিটি মামলা ও তারিখ। মুলতবি তারিখ আলাদাভাবে সংরক্ষিত থাকে।' },
          { icon: 'calendar', title: 'ক্যালেন্ডার ও রিমাইন্ডার', description: 'দিন, সপ্তাহ ও মাস ভিউ এবং শুনানি ও অ্যাপয়েন্টমেন্টের রিমাইন্ডার।' },
          { icon: 'users', title: 'মক্কেল', description: 'ছবি ও যোগাযোগের তথ্যসহ মক্কেলের সব মামলা এক জায়গায়।' },
          { icon: 'folder', title: 'ফিজিক্যাল ফাইল', description: 'প্রতিটি ফাইল কোথায় এবং কার কাছে আছে তা ট্র্যাক করুন।' },
          { icon: 'receipt', title: 'ফি ও বিলিং', description: 'মক্কেল ও মামলা ভিত্তিক ফি চুক্তি, পেমেন্ট এবং বকেয়া হিসাব।' },
          { icon: 'wallet', title: 'চেম্বারের খরচ', description: 'চেম্বারের খরচ ও স্টাফ অ্যাডভান্স ফি হিসাবের পাশাপাশি রাখুন।' },
          { icon: 'shield', title: 'টিম ও পারমিশন', description: 'প্রত্যেক সদস্যকে তার দায়িত্ব অনুযায়ী নির্দিষ্ট অ্যাক্সেস দিন।' },
          { icon: 'database', title: 'অডিট লগ ও ব্যাকআপ', description: 'প্রতিটি পরিবর্তন লগ হয়। প্রয়োজনে সম্পূর্ণ ডেটা ব্যাকআপ ও রিস্টোর করুন।' },
        ],
      },
    },
    {
      key: 'steps',
      type: 'steps',
      sortOrder: 3,
      contentEn: {
        heading: 'Start in three steps',
        items: [
          { step: '1', title: 'Tell us about your chamber', description: 'Message us. We set up your chamber account and show you around.' },
          { step: '2', title: 'Add your team', description: 'Each lawyer and clerk gets a login. Every device is approved before it can sign in.' },
          { step: '3', title: 'Add your clients and cases', description: 'Enter your matters and see your hearing dates in the calendar from day one.' },
        ],
      },
      contentBn: {
        heading: 'তিনটি সহজ ধাপে শুরু করুন',
        items: [
          { step: '1', title: 'আপনার চেম্বার সম্পর্কে জানান', description: 'আমাদের মেসেজ দিন। আমরা আপনার চেম্বার অ্যাকাউন্ট তৈরি করে দেখিয়ে দেব।' },
          { step: '2', title: 'আপনার টিম যুক্ত করুন', description: 'প্রতিটি অ্যাডভোকেট ও ক্লার্ক আলাদা লগইন পাবেন। প্রতিটি ডিভাইস অনুমোদনের পরই প্রবেশ করতে পারবে।' },
          { step: '3', title: 'মক্কেল ও মামলা যুক্ত করুন', description: 'তথ্য যোগ করুন এবং প্রথম দিন থেকেই ক্যালেন্ডারে শুনানির তারিখ দেখুন।' },
        ],
      },
    },
    {
      key: 'security',
      type: 'security',
      sortOrder: 4,
      contentEn: {
        heading: "Your clients' information stays private",
        items: [
          { title: 'One chamber, one space', description: 'Your data belongs to your chamber only. Other chambers can never see it.' },
          { title: 'Roles and permissions', description: 'Lawyers, juniors and clerks see only what you allow.' },
          { title: 'Approved devices', description: 'A new phone or computer must be approved before it can sign in.' },
          { title: 'Full history', description: 'An audit log shows who changed what, and you can export a backup.' },
        ],
      },
      contentBn: {
        heading: 'আপনার মক্কেলদের তথ্য সম্পূর্ণ সুরক্ষিত',
        items: [
          { title: 'একটি চেম্বার, একটি আলাদা স্পেস', description: 'আপনার ডেটা কেবল আপনার চেম্বারের জন্যই। অন্য কেউ কখনো দেখতে পারবে না।' },
          { title: 'রোল ও পারমিশন', description: 'অ্যাডভোকেট, জুনিয়র ও ক্লার্ক কেবল অনুমোদিত তথ্যই দেখতে পাবেন।' },
          { title: 'অনুমোদিত ডিভাইস', description: 'নতুন ফোন বা কম্পিউটার অনুমোদনের আগে সাইন-ইন করতে পারবে না।' },
          { title: 'পূর্ণাঙ্গ ইতিহাস', description: 'অডিট লগে সব পরিবর্তনের রেকর্ড থাকে এবং যেকোনো সময় ব্যাকআপ নেওয়া যায়।' },
        ],
      },
    },
    {
      key: 'faq',
      type: 'faq',
      sortOrder: 5,
      contentEn: {
        heading: 'Questions lawyers ask',
        items: [
          { q: 'Does it work on my phone?', a: 'Yes. Lawyers eChamber runs in the browser on phones, tablets and computers. Nothing to install.' },
          { q: 'Is it available in Bangla?', a: 'Yes. You can switch between Bangla and English at any time.' },
          { q: 'Who can see my client data?', a: 'Only people in your chamber, and only what their role allows. Every new device must be approved before it can sign in.' },
          { q: 'What if my chamber grows?', a: 'Add extra users or devices for ৳100 per month each, move to a bigger plan, or ask us for a custom plan.' },
          { q: 'How do I start?', a: 'Message us for a free demo. Chambers in Jashore can also take a free trial, and we help you set up your chamber.' },
        ],
      },
      contentBn: {
        heading: 'আইনজীবীদের সাধারণ প্রশ্নোত্তর',
        items: [
          { q: 'এটি কি আমার ফোনে চলবে?', a: 'হ্যাঁ। ফোন, ট্যাবলেট এবং কম্পিউটারের ব্রাউজারে চলে। আলাদা কিছু ইনস্টল করার প্রয়োজন নেই।' },
          { q: 'এটি কি বাংলায় ব্যবহার করা যায়?', a: 'হ্যাঁ। যেকোনো সময় বাংলা ও ইংরেজির মধ্যে পরিবর্তন করতে পারবেন।' },
          { q: 'আমার মক্কেলের তথ্য কারা দেখতে পারবে?', a: 'কেবল আপনার চেম্বারের অনুমোদিত সদস্যরা, এবং কেবল তাদের রোল অনুযায়ী নির্ধারিত অংশ।' },
          { q: 'চেম্বার বড় হলে কী হবে?', a: 'প্রতিটি অতিরিক্ত ইউজার বা ডিভাইস মাসিক ৳১০০ টাকায় যোগ করতে পারবেন বা বড় প্ল্যানে যেতে পারবেন।' },
          { q: 'কীভাবে শুরু করব?', a: 'ফ্রি ডেমোর জন্য মেসেজ দিন। যশোরের চেম্বারগুলো ফ্রি ট্রায়ালও নিতে পারেন।' },
        ],
      },
    },
    {
      key: 'cta',
      type: 'cta',
      sortOrder: 6,
      contentEn: {
        heading: 'See it with your own cases.',
        description: 'Message us and we will show you how your chamber would run on Lawyers eChamber.',
        noteBn: 'যশোরের চেম্বারের জন্য ফ্রি ট্রায়াল',
        buttonText: 'Message on WhatsApp',
      },
      contentBn: {
        heading: 'আপনার নিজের মামলা দিয়েই দেখে নিন।',
        description: 'আমাদের মেসেজ দিন, আপনার চেম্বার কীভাবে লইয়ার্স ই-চেম্বারে চলবে তা দেখিয়ে দেব।',
        noteBn: 'Free trial for chambers in Jashore',
        buttonText: 'হোয়াটসঅ্যাপে মেসেজ দিন',
      },
    },
  ],
  videos: [
    {
      kind: 'overview',
      titleEn: 'Quick overview',
      titleBn: 'সংক্ষিপ্ত পরিচিতি',
      descriptionEn: 'A short look at what Lawyers eChamber does for your chamber.',
      descriptionBn: 'আপনার চেম্বারের জন্য লইয়ার্স ই-চেম্বার কী কী করে তার সংক্ষিপ্ত ধারণা।',
      youtubeId: 'dQw4w9WgXcQ',
      sortOrder: 0,
    },
    {
      kind: 'tutorial',
      titleEn: 'Full tutorial',
      titleBn: 'পূর্ণাঙ্গ টিউটোরিয়াল',
      descriptionEn: 'A step-by-step walkthrough of the whole app, from your first client to billing.',
      descriptionBn: 'প্রথম মক্কেল যুক্ত করা থেকে শুরু করে বিলিং পর্যন্ত ধাপে ধাপে নির্দেশিকা।',
      youtubeId: 'dQw4w9WgXcQ',
      sortOrder: 1,
    },
  ],
  updates: [
    {
      date: '2026-12-01',
      tag: 'NEWS',
      titleEn: 'Free trial opens for Jashore chambers',
      titleBn: 'যশোরের চেম্বারগুলোর জন্য ফ্রি ট্রায়াল চালু হয়েছে',
      bodyEn: 'We are starting with chambers in Jashore. Message us to join the first group.',
      bodyBn: 'আমরা যশোরের চেম্বারগুলো দিয়ে শুরু করছি। প্রথম দলে যুক্ত হতে মেসেজ দিন।',
      pinned: true,
      publishedAt: '2026-12-01T00:00:00Z',
    },
  ],
  pricing: {
    plans: [
      {
        id: 'solo',
        name: 'Solo',
        regularPriceBdt: 599,
        foundingPriceBdt: 499,
        includedUsers: 2,
        includedDevices: 2,
        extraUserPriceBdt: 100,
        extraDevicePriceBdt: 100,
        annualTotalBdt: 5990,
        perUserBdt: 250,
        highlighted: false,
      },
      {
        id: 'chamber',
        name: 'Chamber',
        regularPriceBdt: 1299,
        foundingPriceBdt: 999,
        includedUsers: 5,
        includedDevices: 5,
        extraUserPriceBdt: 100,
        extraDevicePriceBdt: 100,
        annualTotalBdt: 12990,
        perUserBdt: 200,
        highlighted: true,
      },
      {
        id: 'professional',
        name: 'Professional',
        regularPriceBdt: 2499,
        foundingPriceBdt: 1999,
        includedUsers: 12,
        includedDevices: 12,
        extraUserPriceBdt: 100,
        extraDevicePriceBdt: 100,
        annualTotalBdt: 24990,
        perUserBdt: 167,
        highlighted: false,
      },
    ],
    extraUserPriceBdt: 100,
    extraDevicePriceBdt: 100,
  },
};
