const regions = {
  hy: {
    yerevan: 'Երևան',
    aragatsotn: 'Արագածոտն',
    ararat: 'Արարատ',
    armavir: 'Արմավիր',
    gegharkunik: 'Գեղարքունիք',
    kotayk: 'Կոտայք',
    lori: 'Լոռի',
    shirak: 'Շիրակ',
    syunik: 'Սյունիք',
    tavush: 'Տավուշ',
    'vayots-dzor': 'Վայոց ձոր'
  },
  ru: {
    yerevan: 'Ереван',
    aragatsotn: 'Арагацотн',
    ararat: 'Арарат',
    armavir: 'Армавир',
    gegharkunik: 'Гегаркуник',
    kotayk: 'Котайк',
    lori: 'Лори',
    shirak: 'Ширак',
    syunik: 'Сюник',
    tavush: 'Тавуш',
    'vayots-dzor': 'Вайоц-Дзор'
  },
  en: {
    yerevan: 'Yerevan',
    aragatsotn: 'Aragatsotn',
    ararat: 'Ararat',
    armavir: 'Armavir',
    gegharkunik: 'Gegharkunik',
    kotayk: 'Kotayk',
    lori: 'Lori',
    shirak: 'Shirak',
    syunik: 'Syunik',
    tavush: 'Tavush',
    'vayots-dzor': 'Vayots Dzor'
  }
};

const common = {
  hy: {
    quickMeta: {
      title: 'Արևային համակարգի հաշվիչ Հայաստանում | YOURENERGY',
      description:
        'Ընտրեք տարածաշրջանն ու մուտքագրեք սպառումը՝ նախնական գնահատման համար, ապա ցանկության դեպքում ճշգրտեք այն տանիքով։',
      ogTitle: 'Արագ արևային հաշվիչ | YOURENERGY',
      ogDescription: 'Սկսեք երկու հասկանալի դաշտից։'
    },
    refineMeta: {
      title: 'Տանիքի ճշգրտում | YOURENERGY',
      description: 'Հաստատեք կետն ու մատչելի տանիքի տարածքը՝ նախնական հաշվարկը ճշգրտելու համար։',
      ogTitle: 'Ճշգրտել տանիքի գնահատումը | YOURENERGY',
      ogDescription: 'Քարտեզի ուրվագիծ կամ չափված տարածք։'
    },
    proMeta: {
      title: 'Արևային մասնագիտական հաշվիչ | YOURENERGY',
      description: 'Արևային ռեսուրսի տվյալներ, տանիքի պարամետրեր և աղբյուրների թափանցիկ հաշվարկ։',
      ogTitle: 'Մասնագիտական հաշվիչ | YOURENERGY',
      ogDescription: 'Մանրամասն նախնական վերլուծություն։'
    },
    quick: {
      energyUnit: 'կՎտժ',
      eyebrow: 'Արագ նախնական գնահատում',
      title: 'Պարզեք՝ ինչ արևային համակարգ կարող է համապատասխանել Ձեր տանը',
      heroTitle: 'Արևային հաշվիչ',
      heroCopy: 'Ընտրեք մարզը կամ Երևանը և նշեք էլեկտրաէներգիայի ամսական վճարը կամ սպառումը։',
      locationTitle: 'Որտե՞ղ է տունը',
      howTitle: 'Ինչպե՞ս է հաշվարկվում',
      howCopy:
        'Կայանի հզորությունը կախված է մարզից և սպառումից։ Ավելի շատ վահանակները բարձրացնում են գինը։ Գինը ներառում է սարքավորումը և ստանդարտ տեղադրումը՝ առանց կուտակիչի։ Ծախսածածկման ժամկետը ստանալու համար գինը բաժանում ենք տարեկան խնայողության վրա։ Հաշվի ենք առնում գնի և սակագնի միջակայքերը։ Ավելցուկի վաճառքից եկամուտ չենք ներառում։',
      locationCopy: 'Ընտրեք տարածաշրջանը՝ նախնական արևային տվյալների համար',
      consumptionTitle: 'Էլեկտրաէներգիայի սպառում',
      consumptionCopy: 'Մուտքագրեք միջին ամսական հաշիվը կամ սպառումը',
      region: 'Տարածաշրջան',
      mode: 'Ինչ գիտեք սպառման մասին',
      bill: 'Վճար',
      usage: 'Սպառում',
      billLabel: 'Միջին ամսական հաշիվ',
      usageLabel: 'Միջին ամսական սպառում',
      tariffForSavings: 'Սակագին՝ ֆինանսական հաշվարկի համար',
      standardTariff: 'Ստանդարտ կենցաղային սակագին',
      customEffectiveRate: 'Նշել իմ միջին արժեքը',
      changeTariff: 'Փոխել',
      closeTariff: 'Փակել',
      tariffModeLabel: 'Ֆինանսական սակագնի եղանակ',
      effectiveRateLabel: '1 կՎտժ-ի միջին արժեքը',
      effectiveRateHelp: 'Նշեք 1 կՎտժ-ի միջին արժեքը, եթե այն գիտեք Ձեր հաշվից։',
      billDerivedHelp: 'Հաշվարկված է {bill} AMD-ից և {kwh} կՎտժ-ից։',
      customBillComparison:
        'Ըստ հաշվի ստացվում է {derived} AMD/կՎտժ։ Ֆինանսական հաշվարկի համար կօգտագործվի {custom} AMD/կՎտժ։',
      invalidNumber: 'Մուտքագրեք զրոյից մեծ թիվ, օրինակ՝ 25000 դրամ կամ 450 կՎտժ։',
      invalidEffectiveRate: 'Նշեք զրոյից մեծ միջին արժեք դրամ/կՎտժ-ով։',
      invalidBillDerived: 'Նշեք նույն հաշվի ճիշտ գումարը և կՎտժ-ը։',
      bracketUpTo: 'Մինչև {max} կՎտժ/ամիս',
      bracketBetween: '{min}–{max} կՎտժ/ամիս',
      bracketAbove: '{min} կՎտժ/ամիս-ից ավելի',
      standardRangePending: 'Խումբը կորոշվի սպառումը մուտքագրելուց հետո',
      tariffInfoLabel: 'Ինչպես է հաշվարկվում սակագինը',
      tariffInfoTitle: 'Ինչպե՞ս է հաշվարկվում սակագինը։',
      tariffInfo: [
        'Սակագինն օգտագործվում է միայն խնայողության և վերադարձելիության հաշվարկի համար։ Արևային համակարգի հզորությունը որոշվում է կՎտժ-ով սպառումից։',
        'Եթե նշել եք հաշվի գումարը և նույն հաշվի կՎտժ-ը, հաշվիչը կարող է ավտոմատ որոշել էլեկտրաէներգիայի Ձեր միջին արժեքը։',
        'Ստանդարտ աղբյուրի դեպքում հաշվիչը սպառումից ընտրում է պաշտոնական կենցաղային սակագնային խումբը։'
      ],
      billKwhAction: 'Հաշվում կա՞ կՎտժ։ Նշել',
      billKwhRemove: 'Չօգտագործել հաշվի կՎտժ-ը',
      billKwhLabel: 'Հաշվում նշված սպառումը',
      billEffectiveRate: 'Ըստ Ձեր հաշվի',
      estimatedConsumption: 'Հաշվարկային սպառում',
      kwhPerMonth: 'կՎտժ/ամիս',
      submit: 'Հաշվել',
      simplePayback: 'Վերադարձի մոտավոր ժամկետ',
      yearUnit: 'տարի',
      pro: 'Բացել մասնագիտական հաշվիչը',
      proTitle: 'Ցանկանո՞ւմ եք ավելի մանրամասն վերլուծություն',
      proCopy: 'Բացեք մասնագիտական ռեժիմը տանիքի քարտեզագրման և խորացված վերլուծության համար։',
      proAction: 'Անցնել մասնագիտական ռեժիմ',
      waiting: 'Լրացրեք տարածաշրջանն ու սպառումը։',
      loading: 'Ստանում ենք տարածաշրջանային արևային տվյալները…',
      unavailable:
        'Արևային տվյալներն այս պահին հասանելի չեն։ Թվեր չենք փոխարինել օրինակով։ Փորձեք կրկին։',
      cacheNotConfigured:
        'Արևային հաշվարկը դեռ միացված չէ, քանի որ պաշտպանված ծառայության քեշը կարգավորված չէ։ Կապվեք ինժեների հետ։',
      providerNotConfigured:
        'Արևային հաշվարկի ծառայությունը դեռ կարգավորված չէ։ Կապվեք ինժեների հետ։',
      retry: 'Կրկնել արևային տվյալների հարցումը',
      regional: 'Տարածաշրջանային գնահատում',
      regionalCopy:
        'Արևային տվյալները վերաբերում են ընտրված տարածաշրջանի ներկայացուցչական կետին, ոչ թե Ձեր տան հասցեին կամ տանիքին։',
      resultsTitle: 'Ձեր նախնական արդյունքը',
      resultsCopy: 'Ընտրված տարածաշրջանի և Ձեր էլեկտրաէներգիայի սպառման հիման վրա։',
      capacity: 'Առաջարկվող հզորություն',
      panels: 'Վահանակների քանակ',
      generation: 'Սպասվող տարեկան արտադրություն',
      coverage: 'Սպառման ծածկույթ',
      approximately: '≈',
      kwhPerYear: 'կՎտժ/տարի',
      amdPerYear: 'AMD/տարի',
      monthlyProduction: 'Կանխատեսվող ամսական արտադրություն',
      savings: 'Մոտավոր տարեկան խնայողություն',
      systemCost: 'Մոտավոր արժեք',
      refine: 'Անցնել մասնագիտական հաշվարկին',
      contact: 'Ստանալ առաջարկ',
      phone: 'Զանգել ինժեներին',
      lead: {
        eyebrow: 'Ձեր նախնական արդյունքը',
        title: 'Ստացեք առաջարկ',
        copy: 'Թողեք կոնտակտը․ այս նախնական հաշվարկի ամփոփումը կցված է լռելյայն, իսկ անհրաժեշտության դեպքում կարող եք հանել ընտրությունը։',
        privacyBefore: 'Ձեր տվյալներն օգտագործվում են YOURENERGY-ի կողմից՝ հայտը մշակելու համար՝ ',
        privacyLink: 'Գաղտնիության քաղաքականության համաձայն',
        privacyAfter: '։',
        name: 'Անուն',
        phone: 'Հեռախոս',
        attachCalculation: 'Կցել իմ հաշվարկը',
        comment: 'Մեկնաբանություն',
        submit: 'Ուղարկել հարցումը',
        loading: 'Ուղարկում ենք հարցումը…',
        success: {
          title: 'Շնորհակալություն։ Ձեր հայտը ուղարկված է։',
          text: 'Ինժեները շուտով կապ կհաստատի Ձեզ հետ։',
          close: 'Փակել'
        },
        unavailable: 'Հարցումը հիմա չի ուղարկվում։ Զանգահարեք ինժեներին՝ ստանալու համար առաջարկ։',
        invalid: 'Մուտքագրեք անուն և ճիշտ հեռախոսահամար։',
        close: 'Փակել'
      },
      disclaimer:
        'Տարածաշրջանային նախնական գնահատում։ Տանիքի տվյալները կարող եք ճշգրտել մասնագիտական ռեժիմում։',
      benefitsLabel: 'Արևային էներգիայի առավելությունները',
      benefits: [
        { icon: 'leaf', title: 'Ավելի ցածր հաշիվներ', copy: 'Օգտագործեք մաքուր արևային էներգիա' },
        {
          icon: 'faq-settings',
          title: 'CO₂ արտանետումների կրճատում',
          copy: 'Ավելի մաքուր միջավայր ապագա սերունդների համար'
        },
        {
          icon: 'shield-check',
          title: 'Էներգետիկ անկախություն',
          copy: 'Ավելի քիչ կախվածություն ցանցից'
        },
        {
          icon: 'support',
          title: 'Մասնագիտական աջակցություն',
          copy: 'Ձեզ հետ ենք ամբողջ ճանապարհին'
        }
      ],
      signature: 'Յուրովի տնօրինիր Քո արևը',
      noJs: 'JavaScript-ի բացակայության դեպքում զանգահարեք ինժեներին՝ նախնական խորհրդատվության համար։'
    },
    refine: {
      eyebrow: 'Տանիքի ճշգրտում',
      title: 'Ճշգրտեք գնահատումը Ձեր տան կետով և տանիքով',
      intro: 'Ընտրեք Ձեր տունը, ապա կամ ուրվագծեք մատչելի տանիքը, կամ մուտքագրեք չափված մակերեսը։',
      openMap: 'Ընտրել տունը քարտեզի վրա',
      confirm: 'Հաստատել այս կետը',
      selected: 'Ընտրված կետ',
      coordinates: 'Գիտեմ կոորդինատները',
      latitude: 'Լայնություն',
      longitude: 'Երկայնություն',
      setCoordinates: 'Օգտագործել կոորդինատները',
      roof: 'Տանիքի մատչելի տարածք',
      outline: 'Ուրվագծել քարտեզի վրա',
      measured: 'Գիտեմ չափված մակերեսը',
      area: 'Չափված տանիքի մակերես',
      preliminary: 'Ուրվագծով նախնական մակերես',
      add: 'Ավելացնել կետ',
      undo: 'Վերջին կետը հեռացնել',
      reset: 'Մաքրել',
      calculate: 'Թարմացնել հաշվարկը',
      mapNotice: 'Քարտեզի ուրվագիծը մոտավոր է։ Այն չի չափում տեղային ստվերը կամ կոնստրուկցիան։',
      engineering: 'Ինժեներական պարամետրեր',
      azimuth: 'Ազիմուտ',
      tilt: 'Թեքություն',
      resultTitle: 'Ճշգրտված նախնական արդյունք',
      quickCapacity: 'Առաջին հաշվարկ',
      refinedCapacity: 'Տանիքի ճշգրտումից հետո',
      back: 'Վերադառնալ արագ հաշվիչ',
      contact: 'Կապվել մասնագետի հետ',
      pro: 'Ավելի մանրամասն կարգավորումներ',
      invalid: 'Հաստատեք կետը և նշեք վավեր տանիքի տարածք։',
      unavailable:
        'Ճշգրտված հաշվարկն այժմ անհասանելի է։ Մուտքագրված տվյալները պահպանվում են այս աշխատաշրջանում։'
    },
    pro: {
      eyebrow: 'Մասնագիտական ռեժիմ',
      title: 'Արևային մասնագիտական հաշվիչ',
      intro:
        'Նշեք հասցեն, էլեկտրաէներգիայի սպառումը և տանիքի տվյալները։ Մենք կհաշվարկենք արտադրանքը, արժեքը և հետգնման ժամկետը։',
      steps: ['Հասցե', 'Սպառում', 'Տանիք', 'Արդյունքներ'],
      locationTitle: 'Տեղադրություն',
      locationCopy:
        'Փնտրեք հասցեն, ընտրեք օբյեկտը քարտեզի վրա կամ օգտագործեք ընթացիկ տեղադրությունը։',
      searchAddress: 'Փնտրել հասցե',
      useCurrentLocation: 'Իմ տեղը քարտեզում',
      addressSearchHint: 'Մուտքագրեք հասցեի առնվազն 3 նիշ։',
      addressSearching: 'Փնտրում ենք հասցեն…',
      addressResults: 'Ընտրեք համապատասխան հասցեն',
      addressNoResults: 'Հասցեն չի գտնվել։ Ընտրեք կետ քարտեզի վրա։',
      addressSearchUnavailable: 'Հասցեների որոնումը հիմա հասանելի չէ։ Ընտրեք կետ քարտեզի վրա։',
      currentLocationLoading: 'Որոշում ենք ընթացիկ տեղադրությունը…',
      currentLocationUnavailable:
        'Ընթացիկ տեղադրությունը հասանելի չէ։ Թույլատրեք տեղադրության հասանելիությունը կամ ընտրեք կետ քարտեզի վրա։',
      region: 'Տարածաշրջան',
      city: 'Քաղաք / համայնք',
      district: 'Շրջան (ընտրովի)',
      coordinates: 'Կոորդինատներ',
      showOnMap: 'Ցուցադրել քարտեզի վրա',
      environmental: {
        co2: 'CO₂-ի կանխված արտանետումներ',
        trees: 'Ծառերի CO₂ կլանման համարժեք',
        historical: 'Վերջին միացված ստուգված պատմական գործոն'
      },
      results: {
        title: 'Ձեր արևային արդյունքները',
        intro: 'Ահա Ձեր տանիքի նախնական արևային ներուժը՝ ըստ մուտքագրված տվյալների։',
        restart: 'Սկսել նորից',
        potential: 'Առաջարկվող արևային համակարգ',
        heroLines: ['Ձեր արևային համակարգը', 'հասկանալի թվերով'],
        heroCopy:
          'Սկզբում՝ հիմնական ցուցանիշները, ապա՝ արտադրությունը, սարքավորումը և հաշվարկի մանրամասները։',
        monthlyProduction: 'Ամսական արևային արտադրություն',
        monthlyComparison: 'Ամսական սպառում՝ արևային արտադրության համեմատ',
        impactTitle: 'Ձեր բնապահպանական ազդեցությունը',
        overviewEyebrow: 'Առաջարկվող արևային համակարգ',
        overviewTitle: 'Ձեր տան արևային կայանը՝',
        overviewCopy: 'Հաշվարկը հիմնված է Ձեր տեղադրության, տանիքի և սպառման տվյալների վրա։',
        editData: 'Փոխել տվյալները',
        roofStatus: 'Ըստ նախնական հաշվարկի՝ վահանակները տեղավորվում են նշված մակերեսում։',
        roofReview:
          'Թեք տանիքի վրա հենակներով շարքերի համար անհրաժեշտ է ինժեների հաշվարկ։ Եթե վահանակները տեղադրվելու են տանիքի հարթությամբ, ընտրեք այդ եղանակը։',
        equipmentTitle: 'Առաջարկվող սարքավորումներ',
        equipmentCopy: 'Նախնական ընտրություն․ վերջնական համատեղելիությունը կհաստատի ինժեները։',
        roofTitle: 'Տանիքի համապատասխանություն',
        roofCopy: 'Օգտակար մակերեսը բավարար է առաջարկվող համակարգի համար։',
        roofRecommended: 'Առաջարկվում է',
        roofMaximum: 'Մոդուլների նախնական տարողություն',
        roofArea: 'Տանիքի մակերես',
        usableArea: 'Օգտակար մակերես',
        panelsUnit: 'պանել',
        upTo: 'մինչև',
        roofWhy: 'Ինչո՞ւ է առաջարկվող համակարգն ավելի փոքր։',
        totalAnnualProduction: 'Տարեկան ընդհանուր',
        financialDisclaimer: 'Սա նախնական գնահատում է, ոչ թե առևտրային առաջարկ։',
        financialTitle: 'Ֆինանսական արդյունք',
        financialCopy: 'Նախնական արժեքը, տարեկան խնայողությունը և հետգնման ժամկետը։',
        financial: {
          budget: 'Նախնական արժեքի միջակայք',
          central: 'Կենտրոնական գնահատական',
          payback: 'Հետգնման ժամկետ',
          twentyFiveYears: 'Ընդհանուր խնայողություն 25 տարում'
        },
        energy: {
          title: 'Էներգետիկ հաշվեկշիռ',
          solar: 'Արևից',
          grid: 'Մնացորդը ցանցից'
        },
        outcomesTitle: 'Ինչ է սա տալիս Ձեր տանը',
        potentialUnit: 'kWh/kWp տարեկան',
        annualGenerationUnit: 'kWh/տարի',
        calculationTitle: 'Ինչպես է հաշվարկվել այս գնահատումը',
        calculationCopy:
          'Մենք օգտագործել ենք արևային ռեսուրսի տվյալները, Ձեր տեղադրությունը, էլեկտրաէներգիայի սպառումը և տանիքի բնութագրերը՝ արևային ներուժը գնահատելու համար։',
        nextTitle: 'Հաջորդ քայլերը',
        nextCopy: 'Ձեր նախագիծն իրականացնելու համար՝',
        nextSteps: [
          {
            icon: 'faq-settings',
            title: 'Ինժեների ստուգում',
            copy: 'Տեղազննում, տանիքի և էլեկտրական պայմանների ստուգում։'
          },
          {
            icon: 'file-text',
            title: 'Սարքավորումների հաստատում',
            copy: 'Ճշգրիտ մոդելներ, համալրում և վերջնական գին։'
          },
          {
            icon: 'wrench',
            title: 'Վերջնական առաջարկ',
            copy: 'Մանրամասն հաշվարկ, պայմանագիր և հաջորդ քայլեր։'
          }
        ],
        offer: 'Ստանալ ճշգրիտ առաջարկ',
        downloadReport: 'Բացել տպման / PDF պատուհանը',
        editCalculation: 'Փոխել հաշվարկի տվյալները',
        metrics: {
          roofSpecificYield: 'Ձեր տանիքի գնահատված տեսակարար արտադրություն',
          recommendedPower: 'Առաջարկվող հզորություն',
          panelCount: 'Պանելների քանակ',
          annualProduction: 'Տարեկան արտադրություն',
          annualCoverage: 'Տարեկան սպառման ծածկույթ',
          annualSavings: 'Տարեկան խնայողություն',
          co2Reduction: 'CO₂ կրճատում տարեկան'
        },
        impact: { co2: 'CO₂ կրճատում տարեկան', trees: 'Ծառերի համարժեք' },
        benefitsLabel: 'Մեր հաշվարկի հիմքը',
        technologyTitle: 'Տեխնոլոգիաները, որոնք մենք օգտագործում ենք',
        technologyCopy:
          'Աղբյուրները և գործիքները միասին տալիս են ավելի թափանցիկ նախնական գնահատում։',
        privacyNote: 'Ձեր անձնական տվյալները չեն պահվում․ գաղտնիությունը կարևոր է մեզ համար։',
        benefits: [
          {
            icon: 'shield-check',
            title: 'Արևային ռեսուրսի տվյալներ',
            copy: 'Արևային ռեսուրսի տարեկան և ամսական գնահատում'
          },
          {
            icon: 'chart-bars',
            title: 'Համակարգի հաշվարկ',
            copy: 'Սպառումը, հզորությունը և պանելների քանակը դիտարկվում են միասին'
          },
          {
            icon: 'leaf',
            title: 'Սարքավորումների կատալոգ',
            copy: 'Նախնական առաջարկը հիմնված է իրական մոդելների վրա'
          },
          {
            icon: 'support',
            title: 'Ինժեներական ստուգում',
            copy: 'Մասնագետը հաստատում է վերջնական սխեման տեղազննությունից հետո'
          }
        ]
      },
      quick: 'Վերադառնալ արագ հաշվիչ'
    }
  },
  ru: {
    quickMeta: {
      title: 'Калькулятор солнечной системы в Армении | YOURENERGY',
      description:
        'Узнайте мощность и стоимость солнечной станции по счёту за электричество. В профессиональном режиме можно учесть адрес и параметры крыши.',
      ogTitle: 'Быстрый солнечный калькулятор | YOURENERGY',
      ogDescription: 'Начните с двух понятных полей.'
    },
    refineMeta: {
      title: 'Уточнение крыши | YOURENERGY',
      description:
        'Подтвердите точку и доступную площадь крыши, чтобы уточнить предварительную оценку.',
      ogTitle: 'Уточнить оценку крыши | YOURENERGY',
      ogDescription: 'Контур на карте или измеренная площадь.'
    },
    proMeta: {
      title: 'Профессиональный солнечный калькулятор | YOURENERGY',
      description:
        'Прозрачный расчёт с данными о солнечном ресурсе, параметрами крыши и источниками.',
      ogTitle: 'Профессиональный калькулятор | YOURENERGY',
      ogDescription: 'Детальный предварительный анализ.'
    },
    quick: {
      energyUnit: 'кВт·ч',
      eyebrow: 'Быстрая предварительная оценка',
      title: 'Узнайте, какая солнечная система может подойти вашему дому',
      heroTitle: 'Солнечный калькулятор',
      heroCopy: 'Выберите регион и введите сумму счёта или расход электричества за месяц.',
      locationTitle: 'Где находится дом?',
      howTitle: 'Как получился результат',
      howCopy:
        'Регион и расход определяют мощность. Чем больше панелей, тем выше стоимость. В цену входят оборудование и стандартный монтаж без аккумулятора. Для окупаемости делим стоимость на экономию за год. Границы учитывают разброс цен и тарифов. Оплату излишков не закладываем.',
      locationCopy: 'Выберите регион для предварительных солнечных данных',
      consumptionTitle: 'Потребление электроэнергии',
      consumptionCopy: 'Введите средний счёт за месяц или потребление',
      region: 'Регион',
      mode: 'Что вы знаете о потреблении',
      bill: 'Счёт',
      usage: 'Расход',
      billLabel: 'Средний счёт в месяц',
      usageLabel: 'Среднее потребление в месяц',
      tariffForSavings: 'Тариф для расчёта выгоды',
      standardTariff: 'Стандартный бытовой тариф',
      customEffectiveRate: 'Указать мою среднюю стоимость',
      changeTariff: 'Изменить',
      closeTariff: 'Закрыть',
      tariffModeLabel: 'Режим финансового тарифа',
      effectiveRateLabel: 'Средняя стоимость 1 кВт·ч',
      effectiveRateHelp: 'Укажите среднюю стоимость 1 кВт·ч, если знаете её из счёта.',
      billDerivedHelp: 'Рассчитано из {bill} AMD и {kwh} кВт·ч.',
      customBillComparison:
        'По данным счёта рассчитано {derived} AMD/кВт·ч. Для финансового расчёта будет использовано {custom} AMD/кВт·ч.',
      invalidNumber: 'Введите число больше нуля, например 25 000 драмов или 450 кВт·ч.',
      invalidEffectiveRate: 'Укажите среднюю стоимость больше нуля в AMD/кВт·ч.',
      invalidBillDerived: 'Укажите корректную сумму и кВт·ч из одного счёта.',
      bracketUpTo: 'До {max} кВт·ч/месяц',
      bracketBetween: '{min}–{max} кВт·ч/месяц',
      bracketAbove: 'Свыше {min} кВт·ч/месяц',
      standardRangePending: 'Группа определится после ввода потребления',
      tariffInfoLabel: 'Как рассчитывается тариф',
      tariffInfoTitle: 'Как рассчитывается тариф?',
      tariffInfo: [
        'Тариф используется только для расчёта экономии и окупаемости. Мощность солнечной системы определяется по потреблению в кВт·ч.',
        'Если вы указали сумму счёта и кВт·ч из этого же счёта, калькулятор может определить вашу среднюю стоимость электроэнергии автоматически.',
        'Для стандартного источника калькулятор определяет официальную бытовую тарифную группу по потреблению.'
      ],
      billKwhAction: 'Добавить кВт·ч из счёта',
      billKwhRemove: 'Не использовать кВт·ч из счёта',
      billKwhLabel: 'Потребление из счёта',
      billEffectiveRate: 'По вашему счёту',
      estimatedConsumption: 'Расчётное потребление',
      kwhPerMonth: 'кВт·ч/месяц',
      submit: 'Рассчитать',
      simplePayback: 'Простая окупаемость',
      yearUnit: 'г.',
      pro: 'Открыть профессиональный калькулятор',
      proTitle: 'Нужен более подробный анализ?',
      proCopy:
        'Откройте профессиональный режим для карты крыши и расширенного финансового анализа.',
      proAction: 'Перейти в профессиональный режим',
      waiting: 'Выберите регион и введите потребление.',
      loading: 'Получаем региональные солнечные данные…',
      unavailable:
        'Солнечные данные сейчас недоступны. Мы не подставили примерные цифры. Попробуйте снова.',
      cacheNotConfigured:
        'Солнечный расчёт ещё не включён: защищённый кэш сервиса не настроен. Свяжитесь с инженером.',
      providerNotConfigured: 'Сервис солнечного расчёта ещё не настроен. Свяжитесь с инженером.',
      retry: 'Повторить запрос солнечных данных',
      regional: 'Региональная оценка',
      regionalCopy:
        'Солнечные данные относятся к представительской точке выбранного региона, а не к вашему адресу или крыше.',
      resultsTitle: 'Ваш предварительный результат',
      resultsCopy: 'На основе выбранного региона и вашего потребления электроэнергии.',
      capacity: 'Рекомендуемая мощность',
      panels: 'Количество панелей',
      generation: 'Ожидаемая выработка',
      coverage: 'Покрытие потребления',
      approximately: '≈',
      kwhPerYear: 'кВт·ч/год',
      amdPerYear: 'AMD/год',
      monthlyProduction: 'Расчётная выработка по месяцам',
      savings: 'Ориентировочная экономия',
      systemCost: 'Ориентировочная стоимость',
      refine: 'Перейти к профессиональному расчёту',
      contact: 'Получить предложение',
      phone: 'Позвонить инженеру',
      lead: {
        eyebrow: 'Ваш предварительный результат',
        title: 'Получить предложение',
        copy: 'Оставьте контакт — краткое резюме этого предварительного расчёта прикрепляется по умолчанию; при необходимости снимите галочку.',
        privacyBefore: 'Ваши данные используются YOURENERGY для обработки заявки в соответствии с ',
        privacyLink: 'Политикой конфиденциальности',
        privacyAfter: '.',
        name: 'Имя',
        phone: 'Телефон',
        attachCalculation: 'Прикрепить мой расчёт',
        comment: 'Комментарий',
        submit: 'Отправить запрос',
        loading: 'Отправляем запрос…',
        success: {
          title: 'Спасибо! Ваша заявка отправлена.',
          text: 'Инженер скоро свяжется с вами.',
          close: 'Закрыть'
        },
        unavailable:
          'Сейчас запрос не отправляется. Позвоните инженеру, чтобы получить предложение.',
        invalid: 'Введите имя и корректный номер телефона.',
        close: 'Закрыть'
      },
      disclaimer:
        'Предварительная региональная оценка. Параметры крыши можно уточнить в Профессиональном режиме.',
      benefitsLabel: 'Преимущества солнечной энергии',
      benefits: [
        {
          icon: 'leaf',
          title: 'Ниже счета за электричество',
          copy: 'Используйте чистую солнечную энергию'
        },
        {
          icon: 'faq-settings',
          title: 'Меньше выбросов CO₂',
          copy: 'Более чистая среда для будущих поколений'
        },
        {
          icon: 'shield-check',
          title: 'Энергетическая независимость',
          copy: 'Меньше зависимости от сети'
        },
        { icon: 'support', title: 'Поддержка экспертов', copy: 'Мы рядом на каждом этапе' }
      ],
      signature: 'Чистая энергия. Более светлое завтра.',
      noJs: 'Если JavaScript отключён, позвоните инженеру для предварительной консультации.'
    },
    refine: {
      eyebrow: 'Уточнение крыши',
      title: 'Уточните оценку по точке дома и крыше',
      intro:
        'Выберите дом, затем обведите доступную крышу или введите известную измеренную площадь.',
      openMap: 'Выбрать дом на карте',
      confirm: 'Подтвердить эту точку',
      selected: 'Выбранная точка',
      coordinates: 'Я знаю координаты',
      latitude: 'Широта',
      longitude: 'Долгота',
      setCoordinates: 'Использовать координаты',
      roof: 'Доступная площадь крыши',
      outline: 'Обвести на карте',
      measured: 'Я знаю измеренную площадь',
      area: 'Измеренная площадь участка крыши',
      preliminary: 'Предварительная площадь по контуру',
      add: 'Добавить точку',
      undo: 'Удалить последнюю точку',
      reset: 'Очистить',
      calculate: 'Обновить расчёт',
      mapNotice:
        'Контур на карте приблизительный. Он не измеряет локальное затенение или конструкцию.',
      engineering: 'Инженерные параметры',
      azimuth: 'Азимут',
      tilt: 'Наклон',
      resultTitle: 'Уточнённый предварительный результат',
      quickCapacity: 'Первый расчёт',
      refinedCapacity: 'После уточнения крыши',
      back: 'Вернуться к быстрому калькулятору',
      contact: 'Связаться со специалистом',
      pro: 'Больше инженерных настроек',
      invalid: 'Подтвердите точку и укажите корректную площадь крыши.',
      unavailable: 'Уточнённый расчёт сейчас недоступен. Введённые данные сохранены в этой сессии.'
    },
    pro: {
      eyebrow: 'Профессиональный режим',
      title: 'Профессиональный солнечный калькулятор',
      intro:
        'Укажите адрес, расход электричества и параметры крыши. Мы рассчитаем выработку, стоимость и срок окупаемости.',
      steps: ['Адрес', 'Потребление', 'Крыша', 'Результаты'],
      locationTitle: 'Где находится дом?',
      locationCopy:
        'Найдите адрес, выберите объект на карте или используйте текущее местоположение.',
      searchAddress: 'Найти адрес',
      useCurrentLocation: 'Моя геопозиция',
      addressSearchHint: 'Введите не менее 3 символов адреса.',
      addressSearching: 'Ищем адрес…',
      addressResults: 'Выберите подходящий адрес',
      addressNoResults: 'Адрес не найден. Выберите точку на карте.',
      addressSearchUnavailable: 'Поиск адреса сейчас недоступен. Выберите точку на карте.',
      currentLocationLoading: 'Определяем текущее местоположение…',
      currentLocationUnavailable:
        'Не удалось определить текущее местоположение. Разрешите доступ к геопозиции или выберите точку на карте.',
      region: 'Регион',
      city: 'Город / община',
      district: 'Район (необязательно)',
      coordinates: 'Координаты',
      showOnMap: 'Показать на карте',
      environmental: {
        co2: 'Предотвращённые выбросы CO₂',
        trees: 'Эквивалент поглощения CO₂ деревьями',
        historical: 'Последний подключённый подтверждённый исторический коэффициент'
      },
      results: {
        title: 'Ваши результаты по солнечной энергии',
        intro: 'Вот предварительная оценка солнечного потенциала вашей крыши по введённым данным.',
        restart: 'Начать заново',
        potential: 'Рекомендуемая солнечная система',
        heroLines: ['Ваша солнечная система', 'в понятных цифрах'],
        heroCopy: 'Сначала — главные показатели, затем выработка, оборудование и детали расчёта.',
        monthlyProduction: 'Солнечная выработка по месяцам',
        monthlyComparison: 'Помесячное потребление и солнечная выработка',
        impactTitle: 'Ваш вклад в окружающую среду',
        overviewEyebrow: 'Рекомендуемая солнечная система',
        overviewTitle: 'Станция для дома',
        overviewCopy: 'Расчёт основан на данных о местоположении, крыше и потреблении.',
        editData: 'Изменить данные',
        roofStatus: 'По предварительной оценке панели помещаются на указанной площади.',
        roofReview:
          'Ряды на опорах на наклонной крыше требуют расчёта инженера. Если панели будут установлены вдоль ската, выберите «По плоскости крыши».',
        equipmentTitle: 'Рекомендуемое оборудование',
        equipmentCopy: 'Предварительный подбор. Окончательную совместимость подтвердит инженер.',
        roofTitle: 'Соответствие крыши',
        roofCopy: 'Полезной площади достаточно для выбранной системы.',
        roofRecommended: 'Рекомендуется',
        roofMaximum: 'Предварительная вместимость модулей',
        roofArea: 'Площадь крыши',
        usableArea: 'Полезная площадь',
        panelsUnit: 'панелей',
        upTo: 'до',
        roofWhy: 'Почему рекомендуемая система меньше?',
        totalAnnualProduction: 'Всего за год',
        financialDisclaimer: 'Это предварительная оценка, а не коммерческое предложение.',
        financialTitle: 'Финансовый результат',
        financialCopy: 'Предварительная стоимость, годовая экономия и срок окупаемости.',
        financial: {
          budget: 'Предварительный диапазон стоимости',
          central: 'Ориентировочная цена',
          payback: 'Срок окупаемости',
          twentyFiveYears: 'Выгода за 25 лет'
        },
        energy: {
          title: 'Энергетический баланс',
          solar: 'От солнца',
          grid: 'Останется из сети'
        },
        outcomesTitle: 'Что это даёт вашему дому',
        potentialUnit: 'kWh/kWp в год',
        annualGenerationUnit: 'kWh/год',
        calculationTitle: 'Как рассчитана эта оценка',
        calculationCopy:
          'Мы использовали данные о солнечном ресурсе, местоположение, потребление электроэнергии и характеристики крыши, чтобы оценить солнечный потенциал.',
        nextTitle: 'Следующие шаги',
        nextCopy: 'Чтобы перейти к реализации вашего проекта:',
        nextSteps: [
          {
            icon: 'faq-settings',
            title: 'Проверка инженером',
            copy: 'Выезд на объект, проверка крыши и электрических условий.'
          },
          {
            icon: 'file-text',
            title: 'Подтверждение оборудования',
            copy: 'Точные модели, комплектация и финальная цена.'
          },
          {
            icon: 'wrench',
            title: 'Финальное предложение',
            copy: 'Детальный расчёт, договор и следующие шаги.'
          }
        ],
        offer: 'Получить точное предложение',
        downloadReport: 'Открыть окно печати / PDF',
        editCalculation: 'Изменить данные расчёта',
        metrics: {
          roofSpecificYield: 'Расчётная удельная выработка вашей крыши',
          recommendedPower: 'Рекомендуемая мощность',
          panelCount: 'Количество панелей',
          annualProduction: 'Годовая выработка',
          annualCoverage: 'Годовое покрытие потребления',
          annualSavings: 'Расчётная экономия в год',
          co2Reduction: 'Снижение CO₂ в год'
        },
        impact: { co2: 'Снижение CO₂ в год', trees: 'Эквивалент деревьев' },
        benefitsLabel: 'Основа расчёта',
        technologyTitle: 'Технологии, которые мы используем',
        technologyCopy:
          'Источники данных и инструменты работают вместе, чтобы сделать предварительную оценку прозрачной.',
        privacyNote: 'Мы не храним ваши личные данные: конфиденциальность важна для нас.',
        benefits: [
          {
            icon: 'shield-check',
            title: 'Данные о солнечном ресурсе',
            copy: 'Годовая и месячная оценка солнечного ресурса'
          },
          {
            icon: 'chart-bars',
            title: 'Расчёт системы',
            copy: 'Потребление, мощность и количество панелей рассматриваются вместе'
          },
          {
            icon: 'leaf',
            title: 'Каталог оборудования',
            copy: 'Предварительная рекомендация опирается на реальные модели'
          },
          {
            icon: 'support',
            title: 'Инженерная проверка',
            copy: 'Специалист подтверждает финальную схему после осмотра объекта'
          }
        ]
      },
      quick: 'Вернуться к быстрому калькулятору'
    }
  },
  en: {
    quickMeta: {
      title: 'Solar System Calculator in Armenia | YOURENERGY',
      description:
        'Choose a region and enter consumption for a preliminary estimate, then refine it with your roof when needed.',
      ogTitle: 'Quick solar calculator | YOURENERGY',
      ogDescription: 'Start with two understandable fields.'
    },
    refineMeta: {
      title: 'Roof refinement | YOURENERGY',
      description: 'Confirm a point and usable roof area to refine the preliminary estimate.',
      ogTitle: 'Refine your roof estimate | YOURENERGY',
      ogDescription: 'Map outline or measured area.'
    },
    proMeta: {
      title: 'Professional solar calculator | YOURENERGY',
      description:
        'A transparent calculation using solar-resource data, roof parameters and sources.',
      ogTitle: 'Professional calculator | YOURENERGY',
      ogDescription: 'Detailed preliminary analysis.'
    },
    quick: {
      energyUnit: 'kWh',
      eyebrow: 'Quick preliminary estimate',
      title: 'See what solar system may suit your home',
      heroTitle: 'Solar Calculator',
      heroCopy: 'Select your region and enter your monthly electricity bill or usage.',
      locationTitle: 'Where is your home?',
      howTitle: 'How this is calculated',
      howCopy:
        'Your region and consumption determine system size. More panels increase the price. The estimate covers equipment and standard installation without a battery. We divide the cost by annual savings for simple payback, using the price and tariff ranges. We assume no income from excess energy.',
      locationCopy: 'Select a region for preliminary solar data',
      consumptionTitle: 'Electricity consumption',
      consumptionCopy: 'Enter your average monthly bill or consumption',
      region: 'Region',
      mode: 'What do you know about consumption?',
      bill: 'Bill',
      usage: 'Usage',
      billLabel: 'Average monthly bill',
      usageLabel: 'Average monthly consumption',
      tariffForSavings: 'Tariff for financial estimate',
      standardTariff: 'Standard residential tariff',
      customEffectiveRate: 'Enter my average rate',
      changeTariff: 'Change',
      closeTariff: 'Close',
      tariffModeLabel: 'Financial tariff mode',
      effectiveRateLabel: 'Average price per kWh',
      effectiveRateHelp: 'Enter the average price per kWh if you know it from your bill.',
      billDerivedHelp: 'Calculated from {bill} AMD and {kwh} kWh.',
      customBillComparison:
        'Your bill works out to {derived} AMD/kWh. The financial estimate will use {custom} AMD/kWh.',
      invalidNumber: 'Enter a number above zero, such as 25,000 AMD or 450 kWh.',
      invalidEffectiveRate: 'Enter an average price greater than zero in AMD/kWh.',
      invalidBillDerived: 'Enter a valid amount and kWh from the same bill.',
      bracketUpTo: 'Up to {max} kWh/month',
      bracketBetween: '{min}–{max} kWh/month',
      bracketAbove: 'Above {min} kWh/month',
      standardRangePending: 'The band will be selected after consumption is entered',
      tariffInfoLabel: 'How the tariff is calculated',
      tariffInfoTitle: 'How is the tariff calculated?',
      tariffInfo: [
        'The tariff is used only for savings and payback. Solar-system sizing is determined from consumption in kWh.',
        'If you enter a bill amount and kWh from the same bill, the calculator can determine your average electricity cost automatically.',
        'For the standard source, the calculator selects the official residential tariff band from consumption.'
      ],
      billKwhAction: 'Have kWh on your bill? Enter it',
      billKwhRemove: 'Do not use kWh from the bill',
      billKwhLabel: 'Consumption from your bill',
      billEffectiveRate: 'From your bill',
      estimatedConsumption: 'Estimated consumption',
      kwhPerMonth: 'kWh/month',
      submit: 'Calculate',
      simplePayback: 'Simple payback',
      yearUnit: 'yr',
      pro: 'Open professional calculator',
      proTitle: 'Want a more detailed analysis?',
      proCopy: 'Open Professional mode for roof mapping and advanced financial analysis.',
      proAction: 'Switch to professional mode',
      waiting: 'Choose a region and enter consumption.',
      loading: 'Getting regional solar data…',
      unavailable:
        'Solar data is unavailable right now. We did not substitute example figures. Try again.',
      cacheNotConfigured:
        'Solar calculation is not enabled yet because the protected service cache is not configured. Contact an engineer.',
      providerNotConfigured:
        'The solar calculation service is not configured yet. Contact an engineer.',
      retry: 'Retry solar-data request',
      regional: 'Regional estimate',
      regionalCopy:
        'The solar data applies to a representative point in the selected region, not to your address or roof.',
      resultsTitle: 'Your preliminary result',
      resultsCopy: 'Based on the selected region and your electricity consumption.',
      capacity: 'Recommended power',
      panels: 'Panel count',
      generation: 'Expected production',
      coverage: 'Consumption coverage',
      approximately: '≈',
      kwhPerYear: 'kWh/year',
      amdPerYear: 'AMD/year',
      monthlyProduction: 'Estimated monthly production',
      savings: 'Estimated annual savings',
      systemCost: 'Estimated system cost',
      refine: 'Open professional calculator',
      contact: 'Get a proposal',
      phone: 'Call an engineer',
      lead: {
        eyebrow: 'Your preliminary estimate',
        title: 'Get a proposal',
        copy: 'Leave your contact details — a short summary of this preliminary calculation is attached by default; clear the checkbox if you prefer not to send it.',
        privacyBefore: 'YOURENERGY uses your data to process this request in accordance with the ',
        privacyLink: 'Privacy Policy',
        privacyAfter: '.',
        name: 'Name',
        phone: 'Phone',
        attachCalculation: 'Attach my calculation',
        comment: 'Comment',
        submit: 'Send request',
        loading: 'Sending your request…',
        success: {
          title: 'Thank you! Your request has been sent.',
          text: 'An engineer will contact you shortly.',
          close: 'Close'
        },
        unavailable: 'Your request cannot be sent right now. Call an engineer to get a proposal.',
        invalid: 'Enter your name and a valid phone number.',
        close: 'Close'
      },
      disclaimer:
        'Preliminary regional estimate. Roof parameters can be refined in Professional mode.',
      benefitsLabel: 'Solar energy benefits',
      benefits: [
        { icon: 'leaf', title: 'Lower electricity bills', copy: 'Use clean solar energy' },
        {
          icon: 'faq-settings',
          title: 'Reduce CO₂ emissions',
          copy: 'A cleaner environment for future generations'
        },
        { icon: 'shield-check', title: 'Energy independence', copy: 'Less reliance on the grid' },
        { icon: 'support', title: 'Expert support', copy: 'We are here at every step' }
      ],
      signature: 'Clean energy. A brighter tomorrow.',
      noJs: 'With JavaScript disabled, call an engineer for a preliminary consultation.'
    },
    refine: {
      eyebrow: 'Roof refinement',
      title: 'Refine the estimate with your home point and roof',
      intro: 'Select your home, then outline the usable roof or enter a known measured area.',
      openMap: 'Choose home on map',
      confirm: 'Confirm this point',
      selected: 'Selected point',
      coordinates: 'I know the coordinates',
      latitude: 'Latitude',
      longitude: 'Longitude',
      setCoordinates: 'Use coordinates',
      roof: 'Usable roof area',
      outline: 'Outline on map',
      measured: 'I know the measured area',
      area: 'Measured roof section area',
      preliminary: 'Preliminary area from outline',
      add: 'Add point',
      undo: 'Undo last point',
      reset: 'Clear',
      calculate: 'Update estimate',
      mapNotice: 'The map outline is approximate. It does not measure local shading or structure.',
      engineering: 'Engineering parameters',
      azimuth: 'Azimuth',
      tilt: 'Tilt',
      resultTitle: 'Refined preliminary result',
      quickCapacity: 'First estimate',
      refinedCapacity: 'After roof refinement',
      back: 'Back to quick calculator',
      contact: 'Contact a specialist',
      pro: 'More engineering settings',
      invalid: 'Confirm a point and enter a valid roof area.',
      unavailable:
        'The refined calculation is unavailable right now. Your entered data remains available in this browser session.'
    },
    pro: {
      eyebrow: 'Professional mode',
      title: 'Professional Solar Calculator',
      intro:
        'Enter your address, energy use and roof details to estimate solar production, cost and payback.',
      steps: ['Location', 'Consumption', 'Roof', 'Results'],
      locationTitle: 'Location',
      locationCopy:
        'Search for an address, choose the property on the map, or use your current location.',
      searchAddress: 'Search address',
      useCurrentLocation: 'Use current location',
      addressSearchHint: 'Enter at least 3 characters of the address.',
      addressSearching: 'Searching for the address…',
      addressResults: 'Choose a matching address',
      addressNoResults: 'Address not found. Choose a point on the map.',
      addressSearchUnavailable:
        'Address search is unavailable right now. Choose a point on the map.',
      currentLocationLoading: 'Getting your current location…',
      currentLocationUnavailable:
        'Current location is unavailable. Allow location access or choose a point on the map.',
      region: 'Region',
      city: 'City / Community',
      district: 'District (optional)',
      coordinates: 'Coordinates',
      showOnMap: 'Show on map',
      environmental: {
        co2: 'Avoided CO₂ emissions',
        trees: 'Tree CO₂ absorption equivalent',
        historical: 'Latest connected verified historical factor'
      },
      results: {
        title: 'Your Solar Results',
        intro: 'Here is the preliminary solar potential of your roof based on the inputs provided.',
        restart: 'Start over',
        potential: 'Recommended solar system',
        heroLines: ['Your solar system', 'in clear numbers'],
        heroCopy:
          'Start with the key figures, then review generation, equipment and the calculation details.',
        monthlyProduction: 'Monthly solar production',
        monthlyComparison: 'Monthly consumption vs solar production',
        impactTitle: 'Your environmental impact',
        overviewEyebrow: 'Recommended solar system',
        overviewTitle: 'Home solar system',
        overviewCopy: 'Calculated from your location, roof and consumption inputs.',
        editData: 'Edit details',
        roofStatus: 'The panels fit the available area in this preliminary estimate.',
        roofReview:
          'Rows on supports on a sloped roof require an engineer’s layout. For panels mounted along the slope, choose the roof-plane option.',
        equipmentTitle: 'Recommended equipment',
        equipmentCopy: 'Preliminary selection. Final compatibility is confirmed by an engineer.',
        roofTitle: 'Roof compatibility',
        roofCopy: 'The usable roof area is sufficient for the selected system.',
        roofRecommended: 'Recommended',
        roofMaximum: 'Preliminary module capacity',
        roofArea: 'Roof area',
        usableArea: 'Usable area',
        panelsUnit: 'panels',
        upTo: 'up to',
        roofWhy: 'Why is the recommended system smaller?',
        totalAnnualProduction: 'Annual total',
        financialDisclaimer: 'This is a preliminary estimate, not a commercial offer.',
        financialTitle: 'Financial result',
        financialCopy: 'A preliminary cost, annual savings and simple payback view.',
        financial: {
          budget: 'Preliminary cost range',
          central: 'Estimated cost',
          payback: 'Payback period',
          twentyFiveYears: '25-year value'
        },
        energy: {
          title: 'Energy balance',
          solar: 'From solar',
          grid: 'Remaining from grid'
        },
        outcomesTitle: 'What this means for your home',
        potentialUnit: 'kWh/kWp per year',
        annualGenerationUnit: 'kWh/year',
        calculationTitle: 'How this estimate was calculated',
        calculationCopy:
          'We used solar-resource data, your location, electricity consumption and roof characteristics to estimate your solar potential.',
        nextTitle: 'Next steps',
        nextCopy: 'To move your project into delivery:',
        nextSteps: [
          {
            icon: 'faq-settings',
            title: 'Engineer review',
            copy: 'A site visit checks the roof and electrical conditions.'
          },
          {
            icon: 'file-text',
            title: 'Equipment confirmation',
            copy: 'Exact models, configuration and final price.'
          },
          {
            icon: 'wrench',
            title: 'Final proposal',
            copy: 'Detailed estimate, agreement and next steps.'
          }
        ],
        offer: 'Get an accurate proposal',
        downloadReport: 'Open print / PDF view',
        editCalculation: 'Edit calculation details',
        metrics: {
          roofSpecificYield: 'Estimated specific yield for your roof',
          recommendedPower: 'Recommended power',
          panelCount: 'Panel count',
          annualProduction: 'Annual production',
          annualCoverage: 'Annual consumption coverage',
          annualSavings: 'Estimated annual savings',
          co2Reduction: 'CO₂ reduction per year'
        },
        impact: { co2: 'CO₂ reduction per year', trees: 'Trees equivalent' },
        benefitsLabel: 'What powers the estimate',
        technologyTitle: 'Technologies we use',
        technologyCopy:
          'Connected data sources and tools make the preliminary estimate easier to understand and verify.',
        privacyNote: 'We do not store your personal data; your privacy matters to us.',
        benefits: [
          {
            icon: 'shield-check',
            title: 'Solar-resource data',
            copy: 'Annual and monthly solar-resource estimates'
          },
          {
            icon: 'chart-bars',
            title: 'System sizing',
            copy: 'Consumption, capacity and panel count are considered together'
          },
          {
            icon: 'leaf',
            title: 'Equipment catalogue',
            copy: 'Preliminary recommendations use real product models'
          },
          {
            icon: 'support',
            title: 'Engineering review',
            copy: 'A specialist confirms the final configuration after a site review'
          }
        ]
      },
      quick: 'Back to quick calculator'
    }
  }
};

export const calculatorModes = Object.freeze(common);
export const regionLabels = Object.freeze(regions);
