/* Existing country and language configuration, shared by all entrances. */
(function () {
const INDIA_CLIENTS = [
  "SUN PHARMA",
  "AUROBINDO",
  "DR. REDDY'S",
  "CIPLA",
  "LUPIN",
  "ZYDUS LIFESCIENCES",
  "BIOCON",
  "ALKEM LABORATORIES",
  "DIVI'S LABORATORIES",
  "IPCA LABORATORIES",
  "LAURUS LABS",
  "HETERO",
  "GRANULES INDIA",
  "AARTI DRUGS",
  "NEULAND LABS",
  "JUBILANT PHARMOVA",
  "GLAND PHARMA",
  "ALEMBIC PHARMA",
  "OTSUKA CHEMICAL INDIA",
  "AQUATIC REMEDIES",
  "VIRCHOW PETRO CHEMICAL",
  "ANUH PHARMA",
  "LABORATE PHARMACEUTICALS",
  "INNOVA CAPTAB",
  "DALAS BIOTECH",
  "MICRO LABS LTD",
  "MACLEODS PHARMACEUTICALS"
];
window.DAILY_COUNTRIES = {
"zh": {
    india: {
      flag: "🇮🇳",
      title: "印度医药日报",
      titleEn: "India Pharma Daily",
      filePattern: /印度医药日报_(\d{8})\.md$/,
      sub: '政府医药政策（制药司 / CDSCO / 商工部MOCI / 化学品部 / DGTR 等）· 医药行业动态（ET Pharma / Express Pharma / USFDA 等）· {clientCount} 家重点客户动态<br>定时更新，实际日期以已发布日报为准 · 汇率性质、报价时间及换算口径以每期日报标注为准 · 每条新闻附可点击来源链接',
      clients: INDIA_CLIENTS
    },
    russia: {
      flag: "🇷🇺",
      title: "俄罗斯医药日报",
      titleEn: "Российский ФармДайли",
      filePattern: /俄罗斯医药日报_(\d{8})\.md$/,
      sub: '政府医药政策（Minzdrav / Roszdravnadzor / Minpromtorg / FAS / FCS / EEC 欧亚经济委员会等）· 医药行业动态（Vademecum / Pharmvestnik / REMEDIUM 等）· 32 家重点客户动态<br>定时更新，实际日期以已发布日报为准 · 汇率性质、报价时间及换算口径以每期日报标注为准 · 每条新闻附可点击来源链接',
      clients: [
        "ACTIVE COMPONENT","ADAMS KEMIKALS","AKRIKHIN","GEDEON RICHTER RUS","BEZEN MANUFEKCHURING RUS",
        "BINNOFARM","BRIGHT WAY","FARMASINTEZ","FIRMA AVGUST","GEROPHARM",
        "GLOBALVIT","ХимРар (CHEMRAR)","KANONFARMA PRODAKSHN","KORMOVIT","КРКА-РУС (KRKA)",
        "MEGAMIKS","ЭНДОФАРМ","МАТЕРИА МЕДИКА","NITA-FARM","NIZHFARM (STADA)",
        "ОЗОН ФАРМ","PFK OBNOVLENIE","PROTEK","RESURS-YUG","SHANS ENTERPRAJZ",
        "VALENTA PHARMA","VELFARM","VEROPHARM","VERTEKS","VETLINE",
        "VITOMEK","NORTHERN STAR"
      ]
    },
    brazil: {
      flag: "🇧🇷",
      title: "巴西医药日报",
      titleEn: "Diário Farmacêutico Brasil",
      filePattern: /巴西医药日报_(\d{8})\.md$/,
      sub: '政府医药政策（ANVISA / 卫生部 / MDIC / CAMEX-SECEX / MAPA / INPI 等）· 医药行业动态（Valor Econômico / Sindusfarma / PróGenéricos 等）· 22 家重点客户动态<br>定时更新，实际日期以已发布日报为准 · 汇率性质、报价时间及换算口径以每期日报标注为准 · 每条新闻附可点击来源链接',
      clients: [
        "FARMABASE SAUDE ANIMAL","MULTILAB","MOMENTA FARMACEUTICA","SAUVET","DES (DESVET)",
        "BRAINFARMA","CIMED","PRATI DONADUZZI","UNIAO QUIMICA","TEUTO BRASILEIRO",
        "EMS","CSPC WEISHENG BRASIL","BLAU","AUROBINDO PHARMA BRASIL","ACHE",
        "JA SAUDE ANIMAL","SANOFI MEDLEY","VIRBAC DO BRASIL","ANTIBIOTICOS DO BRASIL","SM EMPREENDIMENTOS",
        "IPANEMA","ALAMAR"
      ]
    },
    uscn: {
      flag: "🇺🇸",
      title: "美国对华合规与医药监管日报",
      titleEn: "US–China Compliance & Pharma Regulatory Daily",
      filePattern: /美国对华合规与医药监管日报_(\d{8})\.md$/,
      sub: '① 对华合规/制裁（DHS·UFLPA / CBP / BIS / DoD 1260H / OFAC / FinCEN / DOJ / 白宫 / 国会 / OMB）· ② 双反·关税·337（USTR / ITA / USITC / CBP）· ③ 美国医药监管（FDA 含警告信与进口警报 / NIH / CDC / HHS）· ④ 欧盟板块（EMA / DG SANTE·关键药物联盟 CMA）<br>定时更新，实际日期以已发布日报为准 · 仅保留医药企业（药品/API/生物医药/CDMO-CXO/器械）相关公告 · 每条附原文链接',
      clientsTitle: "重点监测机构",
      clients: [
        "DHS·UFLPA","CBP","BIS","DoD·1260H","OFAC","FinCEN",
        "DOJ","白宫","国会","OMB","USTR","ITA",
        "USITC","FDA","NIH","CDC","HHS","EMA",
        "DG SANTE·CMA"
      ]
    }
  },
"en": {
    india: {
      flag: "🇮🇳",
      title: "India Pharma Daily",
      titleZh: "印度医药日报",
      filePattern: /India_Pharma_Daily_(\d{8})\.md$/,
      sub: 'Government pharma policy (Dept. of Pharmaceuticals / CDSCO / MOCI / Chemicals & Fertilizers / DGTR etc.) · Industry news (ET Pharma / Express Pharma / USFDA etc.) · {clientCount} key client updates<br>Scheduled updates; dates follow published reports · Exchange-rate type, quote time and conversion basis are specified in each report · Clickable source links on every item',
      clients: INDIA_CLIENTS
    },
    russia: {
      flag: "🇷🇺",
      title: "Russia Pharma Daily",
      titleZh: "Российский ФармДайли",
      filePattern: /Russia_Pharma_Daily_(\d{8})\.md$/,
      sub: 'Government pharma policy (Minzdrav / Roszdravnadzor / Minpromtorg / FAS / FCS / EEC etc.) · Industry news (Vademecum / Pharmvestnik / REMEDIUM etc.) · 32 key client updates<br>Scheduled updates; dates follow published reports · Exchange-rate type, quote time and conversion basis are specified in each report · Clickable source links on every item',
      clients: [
        "ACTIVE COMPONENT","ADAMS KEMIKALS","AKRIKHIN","GEDEON RICHTER RUS","BEZEN MANUFEKCHURING RUS",
        "BINNOFARM","BRIGHT WAY","FARMASINTEZ","FIRMA AVGUST","GEROPHARM",
        "GLOBALVIT","ChemRar (ХимРар)","KANONFARMA PRODAKSHN","KORMOVIT","KRKA-RUS",
        "MEGAMIKS","ENDOPHARM","MATERIA MEDICA","NITA-FARM","NIZHFARM (STADA)",
        "OZON PHARM","PFK OBNOVLENIE","PROTEK","RESURS-YUG","SHANS ENTERPRAJZ",
        "VALENTA PHARMA","VELFARM","VEROPHARM","VERTEKS","VETLINE",
        "VITOMEK","NORTHERN STAR"
      ]
    },
    brazil: {
      flag: "🇧🇷",
      title: "Brazil Pharma Daily",
      titleZh: "Diário Farmacêutico Brasil",
      filePattern: /Brazil_Pharma_Daily_(\d{8})\.md$/,
      sub: 'Government pharma policy (ANVISA / Ministry of Health / MDIC / CAMEX-SECEX / MAPA / INPI etc.) · Industry news (Valor Econômico / Sindusfarma / PróGenéricos etc.) · 22 key client updates<br>Scheduled updates; dates follow published reports · Exchange-rate type, quote time and conversion basis are specified in each report · Clickable source links on every item',
      clients: [
        "FARMABASE SAUDE ANIMAL","MULTILAB","MOMENTA FARMACEUTICA","SAUVET","DES (DESVET)",
        "BRAINFARMA","CIMED","PRATI DONADUZZI","UNIAO QUIMICA","TEUTO BRASILEIRO",
        "EMS","CSPC WEISHENG BRASIL","BLAU","AUROBINDO PHARMA BRASIL","ACHE",
        "JA SAUDE ANIMAL","SANOFI MEDLEY","VIRBAC DO BRASIL","ANTIBIOTICOS DO BRASIL","SM EMPREENDIMENTOS",
        "IPANEMA","ALAMAR"
      ]
    },
    uscn: {
      flag: "🇺🇸",
      title: "US–China Compliance & Pharma Regulatory Daily",
      titleZh: "美国对华合规与医药监管日报",
      filePattern: /美国对华合规与医药监管日报_(\d{8})\.md$/,
      sub: '(1) China compliance & sanctions (DHS/UFLPA / CBP / BIS / DoD 1260H / OFAC / FinCEN / DOJ / White House / Congress / OMB) · (2) AD-CVD, tariffs & Section 337 (USTR / ITA / USITC / CBP) · (3) US pharma regulation (FDA incl. warning letters & import alerts / NIH / CDC / HHS) · (4) EU track (EMA / DG SANTE · Critical Medicines Alliance)<br>Scheduled updates; dates follow published reports · Pharma-related notices only · Source link on every item · Chinese edition',
      clientsTitle: "Monitored Agencies",
      clients: [
        "DHS·UFLPA","CBP","BIS","DoD·1260H","OFAC","FinCEN",
        "DOJ","White House","Congress","OMB","USTR","ITA",
        "USITC","FDA","NIH","CDC","HHS","EMA",
        "DG SANTE·CMA"
      ]
    }
  }
};

})();
