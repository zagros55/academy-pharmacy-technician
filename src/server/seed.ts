import { count } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  announcements,
  courseLessons,
  courses,
  examQuestions,
  exams,
  pharmacologyDrugs,
  prescriptionCases,
  siteSettings,
  technicianModules,
} from '../db/schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingCourses = await db.select({ value: count() }).from(courses);
  if ((existingCourses[0]?.value ?? 0) === 0) {
    const insertedCourses = await db
      .insert(courses)
      .values([
        {
          slug: 'comprehensive-pharmacology-academy',
          title: 'دوره جامع داروشناسی بالینی و داروخانه‌ای',
          subtitle: 'تسلط کامل بر گروه‌های دارویی، نام‌های ژنریک و تجاری، دوزاژ و تداخلات حیاتی',
          category: 'pharmacology',
          description:
            'این بسته آموزشی با رویکرد کاملاً کاربردی در داروخانه طراحی شده است تا هنرجویان با مکانیسم اثر، اشکال دارویی، شرایط نگهداری، تداخلات مهم و نکات تحویل بیش از ۳۰۰ داروی پرمصرف آشنا شوند.',
          priceToman: 1850000,
          discountPercent: 20,
          priceStars: 150,
          coverImage: '/src/assets/images/course_pharmacology_1797601968431.jpg',
          instructor: 'دکتر سارا محمدی (داروساز بالینی)',
          durationLabel: '۱۸ ساعت آموزش ویدئویی + جزوه PDF',
          level: 'مقدماتی تا پیشرفته',
          syllabusJson: JSON.stringify([
            'فصل اول: اصول فارماکوکینتیک، اشکال دارویی و نحوه مصرف صحیح',
            'فصل دوم: آنتی‌بیوتیک‌ها و داروهای ضدعفونی پرکاربرد در نسخه',
            'فصل سوم: داروهای قلبی-عروقی، ضدفشارخون و رقیق‌کننده‌های خون',
            'فصل چهارم: داروهای گوارشی، دیابت، تیروئید و اختلالات متابولیک',
            'فصل پنجم: داروهای اعصاب، مسکن‌ها و تداخلات دارویی هشداردهنده',
          ]),
          isPublished: true,
          isFeatured: true,
          sortOrder: 1,
        },
        {
          slug: 'clinical-prescription-reading-mastery',
          title: 'کارگاه تخصصی نسخه‌خوانی و اختصارات پزشکی',
          subtitle: 'تحلیل صدها نسخه واقعی پزشکان عمومی و متخصص به همراه تمرین عملی',
          category: 'prescription',
          description:
            'مهارت خواندن دقیق نسخه‌های دستی و الکترونیک، شناخت اختصارات بین‌المللی پزشکی (BID, TID, PRN, HS)، تشخیص دوزهای اشتباه و جلوگیری از خطاهای تحویل دارو در داروخانه.',
          priceToman: 1490000,
          discountPercent: 15,
          priceStars: 120,
          coverImage: '/src/assets/images/course_prescription_reading_1797601969190.jpg',
          instructor: 'دکتر امیرحسین کریمی (مسئول فنی داروخانه)',
          durationLabel: '۱۴ ساعت کارگاه عملی + ۵۰ نسخه تمرینی',
          level: 'کاربردی و مهارتی',
          syllabusJson: JSON.stringify([
            'فصل اول: ساختار نسخه، اختصارات زمان و مسیر مصرف دارو',
            'فصل دوم: نسخه‌خوانی نسخه‌های داخلی، عفونی و اطفال',
            'فصل سوم: نسخه‌خوانی نسخه‌های قلب، اعصاب و پوست',
            'فصل چهارم: اشتباهات رایج بین داروهای هم‌نام (LASA) و کنترل ایمنی',
          ]),
          isPublished: true,
          isFeatured: true,
          sortOrder: 2,
        },
        {
          slug: 'pharmacy-technician-complete-bootcamp',
          title: 'بسته کامل مهارت‌های تکنسین حرفه‌ای داروخانه',
          subtitle: 'از اصول قفسه‌چینی و انبارداری FEFO تا نرم‌افزار داروخانه و قوانین تحویل',
          category: 'technician',
          description:
            'آموزش گام‌به‌گام ورود به بازار کار داروخانه شامل وظایف قانونی تکنسین، مدیریت زنجیره سرد، کنترل تاریخ انقضا، شمارش و آماده‌سازی دارو و ارتباط حرفه‌ای با بیمار و داروساز.',
          priceToman: 2200000,
          discountPercent: 25,
          priceStars: 180,
          coverImage: '/src/assets/images/course_pharmacy_technician_1797601969316.jpg',
          instructor: 'دکتر نیلوفر رضایی',
          durationLabel: '۲۲ ساعت آموزش جامع + آزمون و گواهی',
          level: 'آمادگی ورود به بازار کار',
          syllabusJson: JSON.stringify([
            'فصل اول: شرح وظایف تکنسین، اخلاق حرفه‌ای و حدود قانونی',
            'فصل دوم: اصول انبارداری، زنجیره سرد (۲ تا ۸ درجه) و چیدمان قفسه',
            'فصل سوم: فرآیند ۵ مرحله‌ای پذیرش نسخه، لیبل‌زنی و تحویل ایمن',
            'فصل چهارم: آشنایی با نسخه‌های بیمه‌ای و ثبت دقیق اقلام',
          ]),
          isPublished: true,
          isFeatured: true,
          sortOrder: 3,
        },
        {
          slug: 'otc-and-dermocosmetic-consultation',
          title: 'دوره مشاوره داروهای OTC و مکمل‌های داروخانه‌ای',
          subtitle: 'شناخت داروهای بدون نسخه، مکمل‌های تغذیه‌ای و مراقبت پوستی بالینی',
          category: 'bundle',
          description:
            'آموزش تخصصی محصولات OTC، داروهای سرماخوردگی، گوارشی بدون نسخه، ویتامین‌ها، الکترولیت‌ها و اصول ارجاع به پزشک در علائم هشدار.',
          priceToman: 1290000,
          discountPercent: 10,
          priceStars: 100,
          coverImage: '/src/assets/images/course_otc_consultation_1797601970164.jpg',
          instructor: 'دکتر مریم احمدی',
          durationLabel: '۱۰ ساعت ویدئو + جدول راهنمای OTC',
          level: 'تخصصی',
          syllabusJson: JSON.stringify([
            'فصل اول: مرزبندی داروهای OTC و داروهای نیازمند نسخه پزشک',
            'فصل دوم: مکمل‌های آهن، ویتامین D، امگا ۳ و تداخلات جذب',
            'فصل سوم: محصولات مراقبت از پوست و علائم هشدار در مراجعه حضوری',
          ]),
          isPublished: true,
          isFeatured: true,
          sortOrder: 4,
        },
      ])
      .returning();

    for (const course of insertedCourses) {
      await db.insert(courseLessons).values([
        {
          courseId: course.id,
          title: `جلسه اول (پیش‌نمایش رایگان): آشنایی با ساختار ${course.title}`,
          lessonType: 'video',
          durationMinutes: 18,
          contentUrl: `/api/lessons/preview-guide/${course.id}`,
          fileName: `${course.slug}-preview.pdf`,
          summary:
            'در این جلسه رایگان نقشه راه یادگیری، نحوه استفاده از جزوات آکادمی و نکات کلیدی ورود به داروخانه را مرور می‌کنیم.',
          isFreePreview: true,
          sortOrder: 1,
        },
        {
          courseId: course.id,
          title: 'جلسه دوم: آموزش تخصصی و تحلیل موارد بالینی داروخانه',
          lessonType: 'video',
          durationMinutes: 42,
          contentUrl: `/api/lessons/protected-handout/${course.id}-2`,
          fileName: `${course.slug}-module2.pdf`,
          summary:
            'بررسی جامع مکانیسم‌ها، اشکال دارویی پرمصرف و پروتکل‌های ایمنی برای تکنسین‌های داروخانه.',
          isFreePreview: false,
          sortOrder: 2,
        },
        {
          courseId: course.id,
          title: 'جزوه PDF خلاصه طلایی و جدول مرجع سریع داروخانه',
          lessonType: 'pdf',
          durationMinutes: 25,
          contentUrl: `/api/lessons/protected-handout/${course.id}-3`,
          fileName: `${course.slug}-handout.pdf`,
          summary:
            'فایل PDF قابل چاپ شامل جداول دوزاژ، اختصارات و نکات هشدار برای مرور سریع در محیط کار.',
          isFreePreview: false,
          sortOrder: 3,
        },
      ]);
    }

    const firstCourseId = insertedCourses[0]?.id ?? null;
    const thirdCourseId = insertedCourses[2]?.id ?? null;

    const existingExams = await db.select({ value: count() }).from(exams);
    if ((existingExams[0]?.value ?? 0) === 0) {
      const insertedExams = await db
        .insert(exams)
        .values([
          {
            courseId: firstCourseId,
            title: 'آزمون جامع داروشناسی و ایمنی دارو',
            description:
              'ارزیابی تسلط بر نام‌های ژنریک، اشکال دارویی، اختصارات نسخه‌خوانی و اصول تحویل ایمن دارو.',
            durationMinutes: 15,
            passingScore: 70,
            allowRetake: true,
            maxAttempts: 5,
            isPublished: true,
          },
          {
            courseId: thirdCourseId,
            title: 'آزمون استاندارد مهارت‌های تکنسین داروخانه',
            description:
              'آزمون رسمی سنجش آمادگی شغلی شامل زنجیره سرد، چیدمان FEFO، نسخه‌خوانی و قوانین داروخانه.',
            durationMinutes: 20,
            passingScore: 75,
            allowRetake: true,
            maxAttempts: 3,
            isPublished: true,
          },
        ])
        .returning();

      if (insertedExams[0]) {
        await db.insert(examQuestions).values([
          {
            examId: insertedExams[0].id,
            questionText: 'اختصار «BID» در نسخه پزشک به چه معناست؟',
            optionsJson: JSON.stringify([
              'روزی یک بار صبح‌ها',
              'روزی دو بار (هر ۱۲ ساعت)',
              'روزی سه بار (هر ۸ ساعت)',
              'فقط در زمان درد مصرف شود',
            ]),
            correctIndex: 1,
            explanation: 'BID مخفف Bis In Die به معنای دو بار در روز یا هر ۱۲ ساعت است.',
            sortOrder: 1,
          },
          {
            examId: insertedExams[0].id,
            questionText: 'محدوده دمای استاندارد برای نگهداری انسولین بازنشده در یخچال داروخانه کدام است؟',
            optionsJson: JSON.stringify([
              'منفی ۲۰ تا صفر درجه سانتی‌گراد',
              '۲ تا ۸ درجه سانتی‌گراد',
              '۱۵ تا ۲۵ درجه سانتی‌گراد',
              '۲۵ تا ۳۰ درجه سانتی‌گراد',
            ]),
            correctIndex: 1,
            explanation: 'داروهای زنجیره سرد مانند انسولین و واکسن‌ها باید در دمای ۲ تا ۸ درجه سانتی‌گراد و بدون یخ‌زدگی نگهداری شوند.',
            sortOrder: 2,
          },
          {
            examId: insertedExams[0].id,
            questionText: 'داروی آتورواستاتین (Atorvastatin) در کدام گروه دارویی قرار می‌گیرد و بهترین زمان مصرف آن چه زمانی است؟',
            optionsJson: JSON.stringify([
              'آنتی‌بیوتیک — ناشتا صبح',
              'کاهنده چربی خون (استاتین) — عصر یا شب',
              'ضدفشار خون — بلافاصله بعد از غذا',
              'مهارکننده پمپ پروتون — قبل از ناهار',
            ]),
            correctIndex: 1,
            explanation: 'آتورواستاتین از گروه استاتین‌ها برای کاهش کلسترول است و به دلیل سنتز بیشتر کلسترول در شب، معمولاً شب‌ها تجویز می‌شود.',
            sortOrder: 3,
          },
          {
            examId: insertedExams[0].id,
            questionText: 'در اصول انبارداری داروخانه، روش «FEFO» به چه معناست؟',
            optionsJson: JSON.stringify([
              'دارویی که ارزان‌تر است زودتر تحویل شود',
              'دارویی که تاریخ انقضای نزدیک‌تری دارد زودتر عرضه شود',
              'داروی جدیدتر در جلوی قفسه قرار گیرد',
              'داروهای یخچالی در بالاترین طبقه چیده شوند',
            ]),
            correctIndex: 1,
            explanation: 'FEFO (First Expired, First Out) به معنای خروج و تحویل داروهایی با تاریخ انقضای نزدیک‌تر پیش از سایر اقلام است.',
            sortOrder: 4,
          },
        ]);
      }

      if (insertedExams[1]) {
        await db.insert(examQuestions).values([
          {
            examId: insertedExams[1].id,
            questionText: 'اختصار «PRN» در دستور مصرف دارو به چه معناست؟',
            optionsJson: JSON.stringify([
              'قبل از خواب',
              'در صورت نیاز / هنگام بروز علائم',
              'بلافاصله و اورژانسی',
              'بعد از صرف غذا',
            ]),
            correctIndex: 1,
            explanation: 'PRN (Pro Re Nata) یعنی دارو فقط در زمان نیاز (مثلاً هنگام درد یا تب) مصرف شود.',
            sortOrder: 1,
          },
          {
            examId: insertedExams[1].id,
            questionText: 'امپرازول (Omeprazole) در چه زمانی بیشترین اثربخشی را دارد؟',
            optionsJson: JSON.stringify([
              '۳۰ تا ۶۰ دقیقه قبل از صبحانه',
              'دقیقاً همراه با شام چرب',
              'فقط نیمه‌شب',
              'همراه با مکمل کلسیم',
            ]),
            correctIndex: 0,
            explanation: 'مهارکننده‌های پمپ پروتون (PPI) باید ۳۰ تا ۶۰ دقیقه پیش از اولین وعده غذایی مصرف شوند تا پمپ‌های اسید فعال مهار گردند.',
            sortOrder: 2,
          },
          {
            examId: insertedExams[1].id,
            questionText: 'کدام اقدام هنگام تحویل داروی هم‌نام یا هم‌شکل (LASA) در داروخانه الزامی است؟',
            optionsJson: JSON.stringify([
              'بررسی دوز، شکل دارویی و تأیید نهایی با داروساز مسئول فنی',
              'تغییر نام دارو روی جعبه بدون اطلاع بیمار',
              'تحویل خودکار برند مشابه بدون بررسی نسخه',
              'نگهداری تمام داروهای هم‌نام کنار هم در یک سبد',
            ]),
            correctIndex: 0,
            explanation: 'داروهای LASA (Look-Alike, Sound-Alike) باید با فاصله از هم چیده شوند و پیش از تحویل به بیمار به دقت با نسخه تطبیق داده شوند.',
            sortOrder: 3,
          },
        ]);
      }
    }
  }

  const existingDrugs = await db.select({ value: count() }).from(pharmacologyDrugs);
  if ((existingDrugs[0]?.value ?? 0) === 0) {
    await db.insert(pharmacologyDrugs).values([
      {
        drugGroup: 'آنتی‌بیوتیک‌ها',
        genericName: 'Amoxicillin + Clavulanic Acid (کوآموکسی‌کلاو)',
        brandNames: 'Co-Amoxiclave, Augmentin, Farmentin',
        dosageForms: 'قرص ۶۲۵ و ۱۰۰۰ میلی‌گرم، سوسپانسیون خوراکی ۱۵۶/۳۱۲/۴۵۷، ویال تزریقی',
        educationalUses: 'درمان عفونت‌های تنفسی، سینوزیت، عفونت گوش میانی و عفونت‌های ادراری با تجویز پزشک',
        keyNotes: 'در ابتدای غذا برای کاهش عوارض گوارشی مصرف شود. سوسپانسیون آماده‌شده حداکثر ۷ تا ۱۰ روز در یخچال قابل نگهداری است.',
      },
      {
        drugGroup: 'آنتی‌بیوتیک‌ها',
        genericName: 'Azithromycin (آزیترومایسین)',
        brandNames: 'Zithromax, Azitrocin, Azithro',
        dosageForms: 'کپسول و قرص ۲۵۰ و ۵۰۰ میلی‌گرم، سوسپانسیون ۱۰۰ و ۲۰۰',
        educationalUses: 'عفونت‌های دستگاه تنفسی فوقانی و تحتانی، برونشیت و برخی عفونت‌های پوستی',
        keyNotes: 'معمولاً روزی یک بار مصرف می‌شود. تداخل با آنتی‌اسیدهای حاوی آلومینیوم و منیزیم در جذب خوراکی دارد (حداقل ۲ ساعت فاصله).',
      },
      {
        drugGroup: 'قلبی و عروقی',
        genericName: 'Losartan (لوزارتان)',
        brandNames: 'Cozaar, Losar, Lozatan',
        dosageForms: 'قرص ۲۵ و ۵۰ میلی‌گرم',
        educationalUses: 'کنترل فشار خون بالا و محافظت کلیوی در بیماران دیابتی',
        keyNotes: 'در دوران بارداری کاملاً منع مصرف دارد. بیمار نباید بدون نظر پزشک مصرف دارو را ناگهانی قطع کند.',
      },
      {
        drugGroup: 'قلبی و عروقی',
        genericName: 'Atorvastatin (آتورواستاتین)',
        brandNames: 'Lipitor, Atorva, Biotor',
        dosageForms: 'قرص ۱۰، ۲۰، ۴۰ و ۸۰ میلی‌گرم',
        educationalUses: 'کاهش کلسترول LDL و تری‌گلیسیرید و پیشگیری از حوادث قلبی-عروقی',
        keyNotes: 'در صورت بروز درد عضلانی غیرعادی یا ضعف شدید باید به پزشک اطلاع داده شود. پرهیز از مصرف همزمان زیاد گریپ‌فروت.',
      },
      {
        drugGroup: 'گوارشی',
        genericName: 'Pantoprazole (پنتوپرازول)',
        brandNames: 'Pantozol, Nolpaza, Controloc',
        dosageForms: 'قرص انتریک‌کوتد ۲۰ و ۴۰ میلی‌گرم، ویال تزریقی ۴۰ میلی‌گرم',
        educationalUses: 'درمان رفلاکس معده (GERD)، زخم معده و محافظت معده همراه داروهای ضدالتهاب',
        keyNotes: 'قرص انتریک‌کوتد نباید جویده یا خرد شود؛ ۳۰ تا ۶۰ دقیقه قبل از صبحانه با یک لیوان آب مصرف شود.',
      },
      {
        drugGroup: 'دیابت و غدد',
        genericName: 'Metformin (متفورمین)',
        brandNames: 'Glucophage, Metfo, Glucomet',
        dosageForms: 'قرص ۵۰۰، ۸۵۰ و ۱۰۰۰ میلی‌گرم (ساده و آهسته‌رهش XR)',
        educationalUses: 'خط اول درمان دیابت نوع ۲ و بهبود حساسیت به انسولین',
        keyNotes: 'برای کاهش تهوع و دل‌درد حتماً همراه یا بلافاصله بعد از غذا مصرف شود. قرص‌های XR نباید شکسته یا جویده شوند.',
      },
      {
        drugGroup: 'دیابت و غدد',
        genericName: 'Levothyroxine (لووتیروکسین)',
        brandNames: 'Euthyrox, Levoxin',
        dosageForms: 'قرص ۲۵، ۵۰، ۷۵ و ۱۰۰ میکروگرم',
        educationalUses: 'درمان کم‌کاری تیروئید (هیپوتیروئیدیسم)',
        keyNotes: 'صبح ناشتا با معده خالی و حداقل ۳۰ تا ۶۰ دقیقه قبل از صبحانه مصرف شود. با مکمل‌های آهن و کلسیم حداقل ۴ ساعت فاصله داشته باشد.',
      },
      {
        drugGroup: 'تنفسی',
        genericName: 'Salbutamol (سالبوتامول)',
        brandNames: 'Ventolin, Salbutamex',
        dosageForms: 'اسپری استنشاقی ۱۰۰ میکروگرم، شربت، محلول نبولایزر',
        educationalUses: 'بازکننده سریع برونش در حملات آسم و تنگی نفس',
        keyNotes: 'پیش از هر پاف اسپری را به خوبی تکان دهید. مصرف بیش از حد می‌تواند باعث لرزش دست و تپش قلب موقت شود.',
      },
    ]);
  }

  const existingCases = await db.select({ value: count() }).from(prescriptionCases);
  if ((existingCases[0]?.value ?? 0) === 0) {
    await db.insert(prescriptionCases).values([
      {
        title: 'نسخه شماره ۱: عفونت تنفسی بزرگسالان',
        specialty: 'پزشک عمومی / داخلی',
        difficulty: 'پایه',
        prescriptionLinesJson: JSON.stringify([
          { drug: 'Tab Co-Amoxiclave 625 mg', qty: 'N = 21', sig: 'TDS × 7 days (PC)' },
          { drug: 'Tab Acetaminophen 500 mg', qty: 'N = 20', sig: 'PRN fever/pain q6h' },
          { drug: 'Syr Diphenhydramine Comp.', qty: 'N = 1 Bottle', sig: '10 ml HS' },
        ]),
        abbreviationsUsed: 'Tab (قرص) · TDS (هر ۸ ساعت) · PC (بعد از غذا) · PRN (در صورت نیاز) · HS (قبل از خواب)',
        explanation:
          'در این نسخه کوآموکسی‌کلاو ۶۲۵ میلی‌گرم روزی سه بار بعد از غذا به مدت ۷ روز (۲۱ عدد)، استامینوفن در صورت تب یا درد هر ۶ ساعت، و شربت دیفن‌هیدرامین کامپاند ۱۰ سی‌سی شب قبل از خواب تجویز شده است.',
        quizPrompt: 'تعداد ۲۱ عدد قرص کوآموکسی‌کلاو با دستور TDS برای چند روز مصرف کافی است؟',
        quizOptionsJson: JSON.stringify(['۳ روز', '۵ روز', '۷ روز', '۱۰ روز']),
        correctOptionIndex: 2,
      },
      {
        title: 'نسخه شماره ۲: کنترل فشار خون و گوارش',
        specialty: 'متخصص قلب و داخلی',
        difficulty: 'متوسط',
        prescriptionLinesJson: JSON.stringify([
          { drug: 'Tab Losartan 25 mg', qty: 'N = 60', sig: '1 Tab BID' },
          { drug: 'Tab Atorvastatin 20 mg', qty: 'N = 30', sig: '1 Tab HS' },
          { drug: 'Tab Pantoprazole 40 mg', qty: 'N = 30', sig: '1 Tab AC Breakfast' },
        ]),
        abbreviationsUsed: 'BID (دو بار در روز) · HS (هنگام خواب) · AC (قبل از غذا)',
        explanation:
          'لوزارتان ۲۵ میلی‌گرم هر ۱۲ ساعت یک عدد (۶۰ عدد برای ۱ ماه)، آتورواستاتین ۲۰ شب‌ها قبل از خواب، و پنتوپرازول ۴۰ ناشتا ۳۰ تا ۶۰ دقیقه قبل از صبحانه مصرف می‌شود.',
        quizPrompt: 'بهترین زمان تحویل و توصیه مصرف برای Tab Pantoprazole 40 mg AC Breakfast کدام است؟',
        quizOptionsJson: JSON.stringify([
          'همراه با شام',
          '۳۰ تا ۶۰ دقیقه قبل از صبحانه با آب',
          'قبل از خواب همراه با شیر',
          'بلافاصله پس از ناهار',
        ]),
        correctOptionIndex: 1,
      },
      {
        title: 'نسخه شماره ۳: مراقبت اطفال و گوش‌درد',
        specialty: 'متخصص اطفال',
        difficulty: 'متوسط',
        prescriptionLinesJson: JSON.stringify([
          { drug: 'Susp Azithromycin 200 mg/5ml', qty: 'N = 1 Bottle', sig: '5 ml Daily × 5d' },
          { drug: 'Drop Acetaminophen', qty: 'N = 1', sig: '20 gtt q6h PRN fever' },
          { drug: 'Drop Sodium Chloride 0.65%', qty: 'N = 1', sig: '2 gtt Nasal TID' },
        ]),
        abbreviationsUsed: 'Susp (سوسپانسیون) · gtt (قطره) · TID (سه بار در روز) · PRN (در صورت نیاز)',
        explanation:
          'سوسپانسیون آزیترومایسین ۲۰۰ به میزان ۵ میلی‌لیتر روزانه یک نوبت به مدت ۵ روز، قطره استامینوفن ۲۰ قطره در صورت تب هر ۶ ساعت، و قطره بینی کلرید سدیم ۲ قطره در هر سوراخ بینی سه بار در روز.',
        quizPrompt: 'واحد «gtt» در قطره استامینوفن و قطره بینی به چه معناست؟',
        quizOptionsJson: JSON.stringify(['میلی‌لیتر', 'قطره', 'پیمانه', 'قرص']),
        correctOptionIndex: 1,
      },
    ]);
  }

  const existingModules = await db.select({ value: count() }).from(technicianModules);
  if ((existingModules[0]?.value ?? 0) === 0) {
    await db.insert(technicianModules).values([
      {
        slug: 'technician-duties-and-ethics',
        sectionKey: 'duties',
        title: 'وظایف قانونی و حرفه‌ای تکنسین داروخانه',
        summary:
          'شناخت دقیق جایگاه تکنسین داروخانه زیر نظر داروساز مسئول فنی، حفظ محرمانگی اطلاعات بیمار و اجرای دقیق استانداردهای پذیرش نسخه.',
        keyPointsJson: JSON.stringify([
          'ثبت دقیق مشخصات بیمار و کنترل اصالت نسخه و تاریخ اعتبار آن',
          'چینش و آماده‌سازی اقلام نسخه و ارائه به داروساز جهت کنترل نهایی و تأیید تحویل',
          'عدم جایگزینی خودسرانه دارو یا تغییر دوز بدون هماهنگی با داروساز مسئول فنی',
          'پاسخگویی محترمانه، حفظ آرامش محیط و رعایت حریم خصوصی مراجعین',
        ]),
        checklistJson: JSON.stringify([
          'تطبیق نام و نام خانوادگی بیمار با برگه یا کد رهگیری نسخه',
          'بررسی تاریخ نسخه و سن بیمار پیش از جمع‌آوری دارو',
          'جداسازی داروهای یخچالی و برچسب‌گذاری هشدار در سبد تحویل',
        ]),
        sortOrder: 1,
      },
      {
        slug: 'safe-dispensing-principles',
        sectionKey: 'dispensing',
        title: 'اصول پنج‌گانه تحویل ایمن دارو (5-Right Check)',
        summary:
          'پیاده‌سازی استاندارد جهانی ۵ اصل طلایی تحویل دارو برای به صفر رساندن خطاهای دارویی در پیشخوان داروخانه.',
        keyPointsJson: JSON.stringify([
          'بیمار صحیح (Right Patient): تطبیق نام بیمار و استعلام کد رهگیری',
          'داروی صحیح (Right Drug): کنترل نام ژنریک، برند و جلوگیری از خطای داروهای هم‌نام (LASA)',
          'دوز صحیح (Right Dose): بررسی میلی‌گرم/میکروگرم روی جعبه با نسخه',
          'شکل و مسیر صحیح (Right Route): تفکیک قرص، شربت، قطره چشمی/گوشی و آمپول',
          'زمان و توضیح صحیح (Right Time & Counseling): درج لیبل خوانا شامل فواصل مصرف و تذکرهای کلیدی',
        ]),
        checklistJson: JSON.stringify([
          'درج خوانای نحوه مصرف، ناشتا/بعد از غذا و مدت دوره درمان روی جعبه',
          'توضیح محلول‌سازی پودرهای سوسپانسیون با آب جوشیده سردشده برای بیمار',
        ]),
        sortOrder: 2,
      },
      {
        slug: 'common-pharmacy-drugs',
        sectionKey: 'common_drugs',
        title: 'آشنایی سریع با دسته‌بندی داروهای رایج داروخانه',
        summary:
          'ساختاربندی ذهنی قفسه‌های داروخانه بر اساس گروه‌های درمانی برای سرعت و دقت بالا هنگام خواندن نسخه و یافتن اقلام.',
        keyPointsJson: JSON.stringify([
          'قفسه آنتی‌بیوتیک‌ها: پنی‌سیلین‌ها، سفالوسپورین‌ها، ماکرولیدها و فلوروکینولون‌ها',
          'قفسه قلب و فشار خون: مهارکننده‌های ACE، مسدودکننده‌های گیرنده آنژیوتانسین (ARB) و بتابلوکرها',
          'قفسه گوارش و متابولیک: مهارکننده‌های پمپ پروتون (PPI)، ضداسیدها و داروهای خوراکی دیابت',
          'قفسه داروهای موضعی و چشمی: تفکیک دقیق پمادهای چشمی استریل از پمادهای پوستی',
        ]),
        checklistJson: JSON.stringify([
          'شناخت پیشوندها و پسوندهای رایج دارویی (-pril، -sartan، -statin، -prazole)',
          'تفکیک اشکال آهسته‌رهش (SR / XR / ER) از اشکال ساده',
        ]),
        sortOrder: 3,
      },
      {
        slug: 'warehousing-and-cold-chain',
        sectionKey: 'warehousing',
        title: 'اصول انبارداری، کنترل تاریخ انقضا (FEFO) و زنجیره سرد',
        summary:
          'مدیریت علمی موجودی داروخانه، ثبت دمای یخچال، چیدمان استاندارد قفسه‌ها و جلوگیری از ضایعات انقضا.',
        keyPointsJson: JSON.stringify([
          'اجرای قانون FEFO: چیدمان داروهای با تاریخ انقضای نزدیک‌تر در ردیف جلویی قفسه',
          'پایش و ثبت دمای یخچال زنجیره سرد (۲ تا ۸ درجه سانتی‌گراد) دو نوبت در روز',
          'نگهداری داروهای مخدر و تحت کنترل در کمد قفل‌دار با ثبت حواله و آمار دقیق',
          'قرنطینه فوری داروهای تاریخ‌گذشته یا دارای تغییر رنگ و بسته‌بندی آسیب‌دیده',
        ]),
        checklistJson: JSON.stringify([
          'چک روزانه دماسنج دیجیتال یخچال در شیفت صبح و عصر',
          'بررسی ماهانه لیست داروهای نزدیک به انقضا (۳ تا ۶ ماه آینده)',
        ]),
        sortOrder: 4,
      },
      {
        slug: 'career-and-pharmacy-software',
        sectionKey: 'career',
        title: 'مهارت‌های شغلی، نرم‌افزار نسخه و تعامل با بیمار',
        summary:
          'آمادگی کامل برای مصاحبه شغلی داروخانه، ثبت سریع نسخه‌های الکترونیک بیمه و برقراری ارتباط حرفه‌ای و دلسوزانه.',
        keyPointsJson: JSON.stringify([
          'نحوه استعلام و ثبت کد رهگیری نسخه‌های تأمین اجتماعی و بیمه سلامت',
          'آشنایی با کد ژنریک، کد IRC و بارکد اصالت کالا (تیتک)',
          'اصول مدیریت صف داروخانه و برخورد آرام با بیماران دارای درد یا اضطراب',
          'آماده‌سازی رزومه تکنسین داروخانه و استانداردهای کارآموزی موفق',
        ]),
        checklistJson: JSON.stringify([
          'تطبیق تعداد کل مجاز نسخه با بسته تحویلی در نرم‌افزار داروخانه',
          'توضیح روشن درباره داروهای نیازمند نگهداری یخچالی در کیسه تحویل',
        ]),
        sortOrder: 5,
      },
    ]);
  }

  const existingSettings = await db.select({ value: count() }).from(siteSettings);
  if ((existingSettings[0]?.value ?? 0) === 0) {
    await db.insert(siteSettings).values([
      { key: 'academy_name_fa', value: 'آکادمی آموزش تکنسین داروخانه' },
      { key: 'academy_name_en', value: 'PHARMACY TECHNICIAN EDUCATION ACADEMY' },
      { key: 'telegram_bot_username', value: 'Packigmedicalbot' },
      { key: 'support_email', value: 'info@pharmacy-academy.ir' },
      { key: 'support_phone', value: '۰۲۱-۸۸۴۵۱۲۹۰' },
      {
        key: 'about_summary',
        value:
          'آکادمی آموزش تکنسین داروخانه با هدف تربیت نیروهای متخصص، دقیق و آماده ورود به داروخانه‌های شهری و بیمارستانی، دوره‌های استاندارد داروشناسی، نسخه‌خوانی و مهارت‌های عملی را با بهره‌گیری از اساتید داروساز ارائه می‌دهد.',
      },
      { key: 'logo_accent_color', value: '#22d3ee' },
    ]);
  }

  const existingAnnouncements = await db.select({ value: count() }).from(announcements);
  if ((existingAnnouncements[0]?.value ?? 0) === 0) {
    await db.insert(announcements).values([
      {
        title: 'آغاز ثبت‌نام دوره‌های جامع داروشناسی و نسخه‌خوانی',
        body: 'تمامی بسته‌های آموزشی آکادمی پس از پرداخت از طریق ربات تلگرام @Packigmedicalbot به‌صورت خودکار در پنل دانشجویی شما فعال می‌شوند و شامل گواهی پایان دوره هستند.',
        audience: 'all',
        isActive: true,
      },
    ]);
  }
}
