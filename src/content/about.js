const partnerLogos = Object.freeze({
  longi: '/about/partners/longi.png',
  solax: '/about/partners/solax.webp',
  acba: '/about/partners/acba-leasing.webp',
  armenian: '/about/partners/armenian-leasing.webp'
});

const gallery = {
  ru: {
    galleryTitle: 'Материалы LONGi',
    openImage: 'Открыть изображение',
    closeImage: 'Закрыть',
    previousImage: 'Предыдущее изображение',
    nextImage: 'Следующее изображение',
    items: [
      {
        image: '/about/gallery/event-certificate-02.webp',
        alt: 'Фотография с сертификатом LONGi',
        caption: 'Сертификация LONGi'
      },
      {
        image: '/about/gallery/event-awards-01.webp',
        alt: 'Сертификаты и наградные материалы LONGi',
        caption: 'Фото с мероприятия'
      },
      {
        image: '/about/certificates/longi-certificate.webp',
        alt: 'Сертификат LONGi, выданный Your Energy',
        caption: 'Сертификат LONGi'
      }
    ]
  },
  hy: {
    galleryTitle: 'LONGi նյութեր',
    openImage: 'Բացել լուսանկարը',
    closeImage: 'Փակել',
    previousImage: 'Նախորդ լուսանկարը',
    nextImage: 'Հաջորդ լուսանկարը',
    items: [
      {
        image: '/about/gallery/event-certificate-02.webp',
        alt: 'Լուսանկար LONGi հավաստագրով',
        caption: 'LONGi հավաստագրում'
      },
      {
        image: '/about/gallery/event-awards-01.webp',
        alt: 'LONGi հավաստագրեր և պարգևատրման նյութեր',
        caption: 'Լուսանկար միջոցառումից'
      },
      {
        image: '/about/certificates/longi-certificate.webp',
        alt: 'LONGi հավաստագիր՝ տրված Your Energy-ին',
        caption: 'LONGi հավաստագիր'
      }
    ]
  },
  en: {
    galleryTitle: 'LONGi materials',
    openImage: 'Open image',
    closeImage: 'Close',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    items: [
      {
        image: '/about/gallery/event-certificate-02.webp',
        alt: 'Photograph with a LONGi certificate',
        caption: 'LONGi certification'
      },
      {
        image: '/about/gallery/event-awards-01.webp',
        alt: 'LONGi certificates and award materials',
        caption: 'Photo from the event'
      },
      {
        image: '/about/certificates/longi-certificate.webp',
        alt: 'LONGi certificate issued to Your Energy',
        caption: 'LONGi certificate'
      }
    ]
  }
};

const company = {
  ru: {
    eyebrow: 'ОФИЦИАЛЬНЫЕ ДАННЫЕ',
    title: 'Данные компании',
    copy: 'Юридические данные для проверки компании и оформления договора.',
    recordLabel: 'Данные государственной регистрации',
    facts: [
      { label: 'Юридическое наименование', value: 'ООО «ЮР ЭНЕРДЖИ»' },
      { label: 'Государственная регистрация', value: '17.08.2026' },
      { label: 'Регистрационный номер', value: '999.110.1603227' },
      { label: 'ИНН', value: '02338724' }
    ],
    addressLabel: 'Юридический адрес',
    address: 'Ереван, Шенгавит, ул. Арташисиян 48, строение 14, 0039',
    source: 'Источник: данные Государственного единого реестра.',
    verification: 'Контрольный номер: RBE4-88FA-4C78-8ECF.'
  },
  hy: {
    eyebrow: 'ՊԱՇՏՈՆԱԿԱՆ ՏՎՅԱԼՆԵՐ',
    title: 'Ընկերության տվյալներ',
    copy: 'Ընկերության գրանցման տվյալները՝ ստուգման և պայմանագիր կնքելու համար։',
    recordLabel: 'Պետական գրանցման տվյալներ',
    facts: [
      { label: 'Իրավաբանական անվանում', value: '«ՅՈՒՐ ԷՆԵՐՋԻ» ՍՊԸ' },
      { label: 'Պետական գրանցում', value: '17.08.2026' },
      { label: 'Գրանցման համար', value: '999.110.1603227' },
      { label: 'ՀՎՀՀ', value: '02338724' }
    ],
    addressLabel: 'Իրավաբանական հասցե',
    address: 'Երևան, Շենգավիթ, Արտաշիսյան փողոց 48, շինություն 14, 0039',
    source: 'Աղբյուր՝ Պետական միասնական ռեեստրի տվյալներ։',
    verification: 'Վերահսկիչ համար՝ RBE4-88FA-4C78-8ECF։'
  },
  en: {
    eyebrow: 'OFFICIAL INFORMATION',
    title: 'Company details',
    copy: 'Use these details to check our registration or prepare a contract.',
    recordLabel: 'State registration details',
    facts: [
      { label: 'Legal name', value: 'YOUR ENERGY LLC' },
      { label: 'State registration', value: '17 August 2026' },
      { label: 'Registration number', value: '999.110.1603227' },
      { label: 'Tax ID', value: '02338724' }
    ],
    addressLabel: 'Legal address',
    address: '48 Artashisyan Street, Building 14, Shengavit, Yerevan 0039, Armenia',
    source: 'Source: State Unified Register data.',
    verification: 'Reference number: RBE4-88FA-4C78-8ECF.'
  }
};

const aboutPageCopy = {
  ru: {
    meta: {
      title: 'О компании YOURENERGY | Солнечная энергетика в Армении',
      description: 'YOURENERGY проектирует и реализует солнечные энергосистемы в Армении.',
      ogTitle: 'О компании YOURENERGY',
      ogDescription: 'Инженерный подход и полная реализация солнечных проектов YOURENERGY.'
    },
    hero: {
      titleLead: 'О компании',
      titleAccent: 'YOUR ENERGY',
      copy: 'Проектируем и устанавливаем солнечные станции в Армении для частных домов и бизнеса.',
      signals: [
        { icon: 'chart-bars', title: 'Расчёт', copy: 'по потреблению' },
        { icon: 'faq-settings', title: 'Монтаж', copy: 'и подключение' },
        { icon: 'shield-check', title: 'Поддержка', copy: 'после запуска' }
      ]
    },
    certification: {
      title: 'Сертификация LONGi',
      copy: 'LONGi выдала Your Energy сертификат авторизованного установщика в Армении. Он распространяется на всю линейку солнечных модулей LONGi.',
      ...gallery.ru
    },
    company: company.ru,
    partners: {
      title: 'Наши партнёры',
      items: [
        {
          name: 'LONGi',
          detail: 'Высокоэффективные солнечные модули',
          logo: partnerLogos.longi
        },
        {
          name: 'SolaX Power',
          detail: 'Инверторы и системы накопления энергии',
          logo: partnerLogos.solax
        },
        {
          name: 'ACBA Leasing',
          detail: 'Лизинговое финансирование солнечных проектов',
          logo: partnerLogos.acba
        },
        {
          name: 'Armenian Leasing',
          detail: 'Лизинговое финансирование солнечных проектов',
          logo: partnerLogos.armenian
        }
      ]
    },
    principles: {
      title: 'Как мы работаем',
      copy: 'Начинаем со счетов за электричество и осмотра объекта. Так мы узнаём, сколько энергии вам нужно и сколько панелей можно разместить.',
      projects: 'Посмотреть проекты',
      items: [
        {
          title: 'Обследование объекта',
          copy: 'Изучаем потребление, крышу или доступную площадь и задачи проекта.'
        },
        {
          title: 'Расчёт и проектирование',
          copy: 'Определяем мощность системы, ожидаемую выработку и состав оборудования.'
        },
        {
          title: 'Монтаж и запуск',
          copy: 'Устанавливаем панели, подключаем оборудование и проверяем работу станции.'
        },
        {
          title: 'Мониторинг и поддержка',
          copy: 'Следим за выработкой станции и помогаем разобраться, если она снизилась.'
        }
      ]
    },
    finalCta: {
      title: 'Начнём с расчёта',
      copy: 'Выберите регион и укажите сумму счёта или расход за месяц. Калькулятор покажет примерную мощность и стоимость станции.',
      primary: 'Получить расчёт',
      secondary: 'Связаться с нами'
    }
  },
  hy: {
    meta: {
      title: 'YOURENERGY ընկերության մասին | Արևային էներգիա Հայաստանում',
      description: 'YOURENERGY-ն նախագծում և իրականացնում է արևային համակարգեր Հայաստանում։',
      ogTitle: 'YOURENERGY-ի մասին',
      ogDescription: 'Ինժեներական մոտեցում և արևային նախագծերի ամբողջական իրականացում։'
    },
    hero: {
      titleLead: 'Մեր մասին',
      titleAccent: 'YOUR ENERGY',
      copy: 'Հայաստանում նախագծում և տեղադրում ենք արևային կայաններ տների և ձեռնարկությունների համար։',
      signals: [
        { icon: 'chart-bars', title: 'Հաշվարկ', copy: 'ըստ սպառման' },
        { icon: 'faq-settings', title: 'Տեղադրում', copy: 'և միացում' },
        { icon: 'shield-check', title: 'Աջակցություն', copy: 'գործարկումից հետո' }
      ]
    },
    certification: {
      title: 'LONGi-ի հավաստագիրը',
      copy: 'LONGi-ն Your Energy-ին հավաստագիր է տրամադրել՝ որպես Հայաստանում իր լիազորված տեղադրող։ Այն վերաբերում է LONGi-ի արևային վահանակների ամբողջ տեսականուն։',
      ...gallery.hy
    },
    company: company.hy,
    partners: {
      title: 'Մեր գործընկերները',
      items: [
        {
          name: 'LONGi',
          detail: 'Բարձր արդյունավետության արևային մոդուլներ',
          logo: partnerLogos.longi
        },
        {
          name: 'SolaX Power',
          detail: 'Ինվերտորներ և էներգիայի կուտակման համակարգեր',
          logo: partnerLogos.solax
        },
        {
          name: 'ACBA Leasing',
          detail: 'Արևային նախագծերի լիզինգային ֆինանսավորում',
          logo: partnerLogos.acba
        },
        {
          name: 'Armenian Leasing',
          detail: 'Արևային նախագծերի լիզինգային ֆինանսավորում',
          logo: partnerLogos.armenian
        }
      ]
    },
    principles: {
      title: 'Ինչպես ենք աշխատում',
      copy: 'Սկսում ենք էլեկտրաէներգիայի հաշիվներից և տեղանքի զննումից։ Պարզում ենք, թե որքան էներգիա է ձեզ անհրաժեշտ և քանի վահանակ կարող ենք տեղադրել։',
      projects: 'Դիտել նախագծերը',
      items: [
        {
          title: 'Օբյեկտի ուսումնասիրություն',
          copy: 'Ուսումնասիրում ենք սպառումը, տանիքը կամ հասանելի տարածքը և նախագծի նպատակները։'
        },
        {
          title: 'Հաշվարկ և նախագծում',
          copy: 'Որոշում ենք համակարգի հզորությունը, սպասվող արտադրությունը և սարքավորումների կազմը։'
        },
        {
          title: 'Մոնտաժ և գործարկում',
          copy: 'Իրականացնում ենք տեղադրումը, միացումը և համակարգի գործարկումը։'
        },
        {
          title: 'Մոնիթորինգ և աջակցություն',
          copy: 'Վերահսկում ենք համակարգի աշխատանքը և աջակցում շահագործման ընթացքում։'
        }
      ]
    },
    finalCta: {
      title: 'Եկեք սկսենք հաշվարկից',
      copy: 'Ընտրեք տարածաշրջանը և նշեք ամսական վճարի չափը կամ սպառումը։ Հաշվիչը ցույց կտա կայանի մոտավոր հզորությունն ու արժեքը։',
      primary: 'Ստանալ հաշվարկ',
      secondary: 'Կապվել մեզ հետ'
    }
  },
  en: {
    meta: {
      title: 'About YOURENERGY | Solar energy in Armenia',
      description: 'YOURENERGY designs and delivers solar energy systems in Armenia.',
      ogTitle: 'About YOURENERGY',
      ogDescription: 'Engineering-led solar project delivery by YOURENERGY.'
    },
    hero: {
      titleLead: 'About',
      titleAccent: 'YOUR ENERGY',
      copy: 'We design and install solar systems for homes and businesses across Armenia.',
      signals: [
        { icon: 'chart-bars', title: 'Sizing', copy: 'based on usage' },
        { icon: 'faq-settings', title: 'Installation', copy: 'and connection' },
        { icon: 'shield-check', title: 'Support', copy: 'after start-up' }
      ]
    },
    certification: {
      title: 'LONGi certification',
      copy: 'LONGi certified Your Energy as an authorised installer in Armenia. The certificate covers the full range of LONGi solar modules.',
      ...gallery.en
    },
    company: company.en,
    partners: {
      title: 'Our partners',
      items: [
        {
          name: 'LONGi',
          detail: 'High-efficiency solar modules',
          logo: partnerLogos.longi
        },
        {
          name: 'SolaX Power',
          detail: 'Inverters and energy storage systems',
          logo: partnerLogos.solax
        },
        {
          name: 'ACBA Leasing',
          detail: 'Leasing solutions for solar projects',
          logo: partnerLogos.acba
        },
        {
          name: 'Armenian Leasing',
          detail: 'Leasing solutions for solar projects',
          logo: partnerLogos.armenian
        }
      ]
    },
    principles: {
      title: 'How we work',
      copy: 'We start with your electricity bills and a visit to the site. That tells us how much energy you use and how many panels will fit.',
      projects: 'Explore our projects',
      items: [
        {
          title: 'Site assessment',
          copy: 'We review energy use, the roof or available area, and the project goals.'
        },
        {
          title: 'Sizing and design',
          copy: 'We determine system capacity, expected production and the equipment configuration.'
        },
        {
          title: 'Installation and commissioning',
          copy: 'We install, connect and commission the solar system.'
        },
        {
          title: 'Monitoring and support',
          copy: 'We monitor system performance and support its operation.'
        }
      ]
    },
    finalCta: {
      title: 'Start with an estimate',
      copy: 'Select your region and enter your monthly bill or electricity use to estimate the size and cost of your system.',
      primary: 'Get an estimate',
      secondary: 'Contact us'
    }
  }
};

export default Object.freeze(aboutPageCopy);
