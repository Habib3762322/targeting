export type NavItem = {
  key: string;
  href: string;
  children?: NavItem[];
};

export const navConfig: NavItem[] = [
  { key: 'dashboard', href: '/' },
  {
    key: 'sources',
    href: '/sources',
    children: [
      {
        key: 'library',
        href: '/sources/library',
        children: [
          {
            key: 'tafsir',
            href: '/sources/library/tafsir',
            children: [
              { key: 'shiaTafsir', href: '/sources/library/tafsir/shia' },
              { key: 'sunniTafsir', href: '/sources/library/tafsir/sunni' },
              { key: 'literaryTafsir', href: '/sources/library/tafsir/literary' },
              { key: 'tafsirResearch', href: '/sources/library/tafsir/research' },
            ],
          },
          {
            key: 'arabicLit',
            href: '/sources/library/arabic-lit',
            children: [
              {
                key: 'sarf',
                href: '/sources/library/arabic-lit/sarf',
                children: [
                  { key: 'sourceBooks', href: '/sources/library/arabic-lit/sarf/source-books' },
                  { key: 'sarfArticles', href: '/sources/library/arabic-lit/sarf/articles' },
                  {
                    key: 'implementation',
                    href: '/sources/library/arabic-lit/sarf/implementation',
                    children: [
                      { key: 'zakkiJafari', href: '/sources/library/arabic-lit/sarf/implementation/zakki-jafari' },
                    ],
                  },
                ],
              },
              {
                key: 'balagha',
                href: '/sources/library/arabic-lit/balagha',
                children: [
                  { key: 'balaghaPhilosophy', href: '/sources/library/arabic-lit/balagha/philosophy' },
                ],
              },
            ],
          },
          {
            key: 'penalFiqh',
            href: '/sources/library/penal-fiqh',
            children: [
              { key: 'qisasRef', href: '/sources/library/penal-fiqh/qisas' },
              { key: 'diyatRef', href: '/sources/library/penal-fiqh/diyat' },
              { key: 'hodud', href: '/sources/library/penal-fiqh/hodud' },
            ],
          },
          {
            key: 'qadaFiqh',
            href: '/sources/library/qada-fiqh',
            children: [
              {
                key: 'sourceTexts',
                href: '/sources/library/qada-fiqh/source-texts',
                children: [
                  { key: 'quranVerses', href: '/sources/library/qada-fiqh/source-texts/quran' },
                  {
                    key: 'fourBooks',
                    href: '/sources/library/qada-fiqh/source-texts/four-books',
                    children: [
                      { key: 'kafi', href: '/sources/library/qada-fiqh/source-texts/four-books/kafi' },
                      { key: 'manLaYahduruhu', href: '/sources/library/qada-fiqh/source-texts/four-books/man-la-yahduruhu' },
                      { key: 'tahdhib', href: '/sources/library/qada-fiqh/source-texts/four-books/tahdhib' },
                      { key: 'istibsar', href: '/sources/library/qada-fiqh/source-texts/four-books/istibsar' },
                      { key: 'wasail', href: '/sources/library/qada-fiqh/source-texts/four-books/wasail' },
                      { key: 'wafi', href: '/sources/library/qada-fiqh/source-texts/four-books/wafi' },
                    ],
                  },
                ],
              },
              {
                key: 'fiqhSources',
                href: '/sources/library/qada-fiqh/fiqh-sources',
                children: [
                  { key: 'masalik', href: '/sources/library/qada-fiqh/fiqh-sources/masalik' },
                  { key: 'luma', href: '/sources/library/qada-fiqh/fiqh-sources/luma' },
                  { key: 'tabsira', href: '/sources/library/qada-fiqh/fiqh-sources/tabsira' },
                  { key: 'sharayi', href: '/sources/library/qada-fiqh/fiqh-sources/sharayi' },
                ],
              },
              {
                key: 'najafSchool',
                href: '/sources/library/qada-fiqh/najaf-school',
                children: [
                  { key: 'akhund', href: '/sources/library/qada-fiqh/najaf-school/akhund' },
                  { key: 'ansari', href: '/sources/library/qada-fiqh/najaf-school/ansari' },
                  { key: 'khoei', href: '/sources/library/qada-fiqh/najaf-school/khoei' },
                ],
              },
              {
                key: 'qomSchool',
                href: '/sources/library/qada-fiqh/qom-school',
                children: [
                  { key: 'borujerdi', href: '/sources/library/qada-fiqh/qom-school/borujerdi' },
                  { key: 'khomeini', href: '/sources/library/qada-fiqh/qom-school/khomeini' },
                  { key: 'javadi', href: '/sources/library/qada-fiqh/qom-school/javadi' },
                  { key: 'montazeri', href: '/sources/library/qada-fiqh/qom-school/montazeri' },
                ],
              },
              {
                key: 'hawzaResearch',
                href: '/sources/library/qada-fiqh/hawza-research',
                children: [
                  {
                    key: 'kharij',
                    href: '/sources/library/qada-fiqh/hawza-research/kharij',
                    children: [
                      { key: 'habibiTabar', href: '/sources/library/qada-fiqh/hawza-research/kharij/habibi-tabar' },
                      { key: 'alidoust', href: '/sources/library/qada-fiqh/hawza-research/kharij/alidoust' },
                      { key: 'shahidi', href: '/sources/library/qada-fiqh/hawza-research/kharij/shahidi' },
                    ],
                  },
                ],
              },
              { key: 'scientificArticles', href: '/sources/library/qada-fiqh/articles' },
              {
                key: 'legalTexts',
                href: '/sources/library/qada-fiqh/legal-texts',
                children: [
                  { key: 'quasiJudicialBooks', href: '/sources/library/qada-fiqh/legal-texts/quasi-judicial' },
                  { key: 'civilProcedure', href: '/sources/library/qada-fiqh/legal-texts/civil-procedure' },
                  { key: 'criminalProcedure', href: '/sources/library/qada-fiqh/legal-texts/criminal-procedure' },
                  { key: 'legalBooks', href: '/sources/library/qada-fiqh/legal-texts/legal-books' },
                ],
              },
              {
                key: 'legalResearch',
                href: '/sources/library/qada-fiqh/legal-research',
                children: [
                  { key: 'quasiJudicialArticles', href: '/sources/library/qada-fiqh/legal-research/quasi-judicial-articles' },
                  { key: 'procedureArticles', href: '/sources/library/qada-fiqh/legal-research/procedure-articles' },
                ],
              },
              { key: 'legalPhilosophy', href: '/sources/library/qada-fiqh/legal-philosophy' },
            ],
          },
        ],
      },
      {
        key: 'specialization',
        href: '/sources/specialization',
        children: [
          { key: 'thesis', href: '/sources/specialization/thesis' },
          { key: 'articleThesis', href: '/sources/specialization/article-thesis' },
          { key: 'fiqhQada', href: '/sources/specialization/fiqh-qada' },
          { key: 'qisas', href: '/sources/specialization/qisas' },
          { key: 'diyat', href: '/sources/specialization/diyat' },
          { key: 'confiscation', href: '/sources/specialization/confiscation' },
          { key: 'quasiJudicial', href: '/sources/specialization/quasi-judicial' },
        ],
      },
      {
        key: 'arabicLit',
        href: '/sources/arabic-lit',
        children: [
          { key: 'zawqSalim', href: '/sources/arabic-lit/zawq-salim' },
          { key: 'sharhTasrif', href: '/sources/arabic-lit/sharh-tasrif' },
          { key: 'wahiTranslation', href: '/sources/arabic-lit/wahi-translation' },
          { key: 'salsabil', href: '/sources/arabic-lit/salsabil' },
        ],
      },
      {
        key: 'otherFields',
        href: '/sources/other-fields',
        children: [
          { key: 'velayatFaqih', href: '/sources/other-fields/velayat-faqih' },
        ],
      },
      { key: 'process', href: '/sources/process' },
      { key: 'findings', href: '/sources/findings' },
    ],
  },
  {
    key: 'search',
    href: '/search',
    children: [
      { key: 'semanticSearch', href: '/search/semantic' },
      { key: 'keywordSearch', href: '/search/keyword' },
      { key: 'hybridSearch', href: '/search/hybrid' },
      { key: 'traceSearch', href: '/search/trace' },
      { key: 'knowledgeGraph', href: '/search/knowledge-graph' },
      { key: 'outputStudio', href: '/search/output-studio' },
      { key: 'citationGraph', href: '/search/citation-graph' },
    ],
  },
  {
    key: 'chat',
    href: '/chat',
    children: [
      { key: 'chatRag', href: '/chat/rag' },
      { key: 'chatDeepSeek', href: '/chat/deepseek' },
    ],
  },
  { key: 'citations', href: '/citations' },
  { key: 'guide', href: '/guide' },
  { key: 'settings', href: '/settings' },
];