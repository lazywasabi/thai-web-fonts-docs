export type Locale = 'th' | 'en';

export const DEFAULT_LOCALE: Locale = 'th';
export const LOCALES: readonly Locale[] = ['th', 'en'];

export function isLocale(value: string | undefined): value is Locale {
  return value === 'th' || value === 'en';
}

export function getAlternateLocale(locale: Locale): Locale {
  return locale === 'th' ? 'en' : 'th';
}

/**
 * Returns a localized internal path preserving trailing slash conventions.
 * Example: localizePath('en', '/fonts/kanit/') -> '/en/fonts/kanit/'
 */
export function localizePath(locale: Locale, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const stripped = normalized.replace(/^\/en(?=\/|$)/, '') || '/';
  if (locale === 'th') return stripped;
  return stripped === '/' ? '/en/' : `/en${stripped}`;
}

export const CATEGORY_LABELS_BY_LOCALE: Record<
  Locale,
  Record<string, string>
> = {
  th: {
    body: 'เนื้อหา',
    heading: 'หัวเรื่อง',
    display: 'ดิสเพลย์',
    handwriting: 'ลายมือ',
  },
  en: {
    body: 'Body',
    heading: 'Heading',
    display: 'Display',
    handwriting: 'Handwriting',
  },
};

export const LOOP_LABELS_BY_LOCALE: Record<Locale, Record<string, string>> = {
  th: {
    all: 'ทั้งหมด',
    looped: 'มีหัว',
    loopless: 'ไม่มีหัว',
  },
  en: {
    all: 'All',
    looped: 'Looped',
    loopless: 'Loopless',
  },
};

export function getCategoryLabel(category: string, locale: Locale): string {
  return CATEGORY_LABELS_BY_LOCALE[locale][category] ?? category;
}

export function getLoopLabel(loop: string, locale: Locale): string {
  return LOOP_LABELS_BY_LOCALE[locale][loop] ?? loop;
}

export const UI_TEXT = {
  th: {
    siteDescription:
      'รวมฟอนต์ภาษาไทยใช้ฟรี พร้อมลิงก์ CDN ผ่าน jsDelivr และดาวน์โหลดไฟล์ฟอนต์ ทดลองพิมพ์ได้ทันที ใช้เชิงพาณิชย์ได้ฟรีไม่มีค่าใช้จ่าย',
    nav: {
      mainAriaLabel: 'เมนูหลัก',
      mobileAriaLabel: 'เมนูมือถือ',
      fonts: 'ฟอนต์',
      docs: 'คู่มือการใช้งาน',
      openMenu: 'เปิดเมนู',
      closeMenu: 'ปิดเมนู',
      themeLabel: 'ธีมสี',
      languageLabel: 'ภาษา',
      switchLanguageLabel: 'Switch to English',
      switchLanguageShort: 'EN',
    },
    theme: {
      groupLabel: 'ธีมสี',
      light: 'โหมดสว่าง',
      dark: 'โหมดมืด',
      system: 'ตามระบบ',
      cycleTitle: (current: string, next: string) =>
        `ธีม: ${current} (คลิกเพื่อเปลี่ยนเป็น${next})`,
    },
    footer: {
      sourceCode: 'ซอร์สโค้ดเว็บนี้',
    },
    home: {
      pageTitle: (count: number) =>
        `Thai Web Fonts — รวมฟอนต์ไทยใช้ฟรี ${count} ฟอนต์ พร้อม CDN`,
      pageDescription: (count: number) =>
        `รวมฟอนต์ภาษาไทยใช้ฟรี ${count} ฟอนต์ ใช้เชิงพาณิชย์ได้ ดาวน์โหลดไฟล์หรือใช้เว็บฟอนต์พร้อม CDN ทั้งมีหัว ไม่มีหัว เนื้อหา หัวเรื่อง ลายมือ Variable Font ดูตัวอย่างและทดลองพิมพ์ได้ทันที`,
      alternateName: 'รวมฟอนต์ภาษาไทยใช้ฟรี',
      heading: 'รวมฟอนต์ภาษาไทยใช้ฟรี',
      subtitle: 'ใช้งานเชิงพาณิชย์ได้ • เว็บฟอนต์พร้อม CDN • ดาวน์โหลดไฟล์ฟอนต์',
      newFontsCount: (count: number) => `${count} ฟอนต์ใหม่`,
      newFontsTitle: 'แสดงเฉพาะฟอนต์ใหม่',
      hitsPerMonth: (compact: string) => `${compact} hits/เดือน`,
      hitsTitle: (full: string) => `${full} hits/เดือน บน jsDelivr`,
      breadcrumbHome: 'หน้าแรก',
    },
    directory: {
      searchPlaceholder: 'ค้นหาฟอนต์...',
      searchAriaLabel: 'ค้นหาฟอนต์',
      clearSearch: 'ล้างคำค้นหา',
      filters: 'ตัวกรอง',
      display: 'การแสดงผล',
      previewPlaceholder: 'พิมพ์ข้อความที่นี่...',
      previewAriaLabel: 'ข้อความตัวอย่าง',
      shuffleTitle: 'สุ่มข้อความ',
      shuffleAriaLabel: 'สุ่มข้อความตัวอย่าง',
      size: 'ขนาด',
      newOnly: 'ฟอนต์ใหม่',
      clearNewFilter: 'ล้างตัวกรองฟอนต์ใหม่',
      sort: 'เรียงลำดับ',
      sortAriaLabel: 'การเรียงลำดับฟอนต์',
      sortPopular: 'ยอดนิยม',
      sortPopularTitle: 'เรียงตามความนิยม (ยอดใช้งานผ่าน CDN)',
      sortAZ: 'A–Z',
      sortAZTitle: 'เรียงตามตัวอักษร A–Z',
      view: 'มุมมอง',
      viewAriaLabel: 'รูปแบบการแสดงผล',
      viewGrid: 'ตาราง',
      viewGridTitle: 'มุมมองแบบตาราง',
      viewList: 'รายการ',
      viewListTitle: 'มุมมองแบบรายการ',
      thaiScriptStyle: 'รูปแบบอักษรไทย',
      styleAll: 'รูปแบบ: ทั้งหมด',
      styleOne: (label: string) => `รูปแบบ: ${label}`,
      styleCount: (count: number) => `รูปแบบ (${count})`,
      styleDialogLabel: 'เลือกรูปแบบฟอนต์',
      category: 'หมวดหมู่',
      type: 'ประเภท',
      clearStyleFilter: 'ล้างตัวกรองรูปแบบ',
      resetFilters: 'ล้างตัวกรอง',
      showingPrefix: 'แสดง',
      showingMid: 'จาก',
      showingSuffix: 'ฟอนต์',
      noResultsTitle: 'ไม่พบฟอนต์ที่ตรงกับเงื่อนไข',
      noResultsSubtitle: 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง',
      showAllFonts: 'แสดงฟอนต์ทั้งหมด',
      by: 'โดย',
      weights: (count: number) => `${count} น้ำหนัก`,
    },
    presets: {
      label: 'ชุดข้อความตัวอย่าง',
      selectAriaLabel: 'เลือกชุดข้อความตัวอย่าง',
      custom: 'กำหนดเอง',
      thai: 'ภาษาไทย',
      english: 'ภาษาอังกฤษ',
      mixed: 'ผสม',
      'thai-alphabet': 'ก - ฮ',
      'english-alphabet': 'A - Z',
      numbers: 'ตัวเลข',
      'similar-chars': 'อักษรคล้ายกัน',
    },
    articleLang: {
      panelLabel: 'ภาษาของบทความ',
      selectAriaLabel: 'เลือกภาษาของบทความ',
      thai: 'ภาษาไทย',
      english: 'ภาษาอังกฤษ',
      mixed: 'ผสม',
    },
    fontDetail: {
      pageTitle: (title: string, titleThai: string, external: boolean) =>
        external
          ? `ฟอนต์ ${title} (${titleThai}) — ดาวน์โหลดฟรี`
          : `ฟอนต์ ${title} (${titleThai}) — ดาวน์โหลด & CDN ฟรี`,
      styleSummary: (
        categoryLabel: string,
        typeLabel: string,
        loopLabel: string,
      ) =>
        categoryLabel
          ? `ฟอนต์${categoryLabel} แบบ ${typeLabel} ${loopLabel}`
          : `ฟอนต์ ${typeLabel} ${loopLabel}`,
      pageDescription: (
        title: string,
        titleThai: string,
        author: string,
        styleSummary: string,
        weightsCount: number,
        hasVariable: boolean,
        external: boolean,
      ) =>
        external
          ? `ฟอนต์ ${title} (${titleThai}) โดย ${author} — ${styleSummary} ${weightsCount} น้ำหนัก${hasVariable ? ' รองรับ Variable Font' : ''} ดาวน์โหลดใช้งานฟรี ใช้เชิงพาณิชย์ได้ ทดลองพิมพ์ ดูตัวอย่าง`
          : `ฟอนต์ ${title} (${titleThai}) โดย ${author} — ${styleSummary} ${weightsCount} น้ำหนัก${hasVariable ? ' รองรับ Variable Font' : ''} เว็บฟอนต์พร้อม CDN ดาวน์โหลดฟรี ใช้เชิงพาณิชย์ได้ ทดลองพิมพ์ ดูตัวอย่าง`,
      by: 'โดย',
      weights: (count: number) => `${count} น้ำหนัก`,
      website: 'เว็บไซต์',
      websiteArchived: 'เว็บไซต์ (Archived)',
      source: 'ซอร์สโค้ด',
      thaifaces: 'ไทยเฟซ',
      licenseGeneric: 'สัญญาอนุญาต',
      licensePrefix: (label: string) => `สัญญาอนุญาต: ${label}`,
      getWebCode: 'รับโค้ดสำหรับเว็บ',
      downloadFont: 'ดาวน์โหลดฟอนต์',
      tabsAriaLabel: 'มุมมองข้อมูลฟอนต์',
      tabSpecimen: 'ตัวอย่าง',
      tabGlyphs: 'อักขระ',
      tabUsage: 'การใช้งาน',
      moreFromAuthor: (author: string) => `ฟอนต์อื่นโดย ${author}`,
      viewAll: 'ดูทั้งหมด',
      viewAllByAuthor: (count: number) => `ดูทั้งหมด (${count} ฟอนต์)`,
      similarFonts: 'ฟอนต์ที่คล้ายกัน',
    },
    specimen: {
      modeAriaLabel: 'โหมดการแสดงผล',
      modeEditor: 'ทดลองพิมพ์',
      modeArticle: 'บทความ',
      size: 'ขนาด',
      weight: 'น้ำหนัก',
      width: 'ความกว้าง',
      lineHeight: 'ระยะบรรทัด',
      shuffle: 'สุ่ม',
      shuffleTitle: 'สุ่มข้อความตัวอย่าง',
      shuffleDisabledTitle: 'ชุดข้อความนี้ไม่สามารถสุ่มได้',
      format: 'ปรับรูปแบบ',
      formatAriaLabel: 'ปรับรูปแบบตัวอักษร',
      closeFormat: 'ปิดหน้าต่างปรับรูปแบบ',
      reset: 'รีเซ็ต',
      resetTitle: 'รีเซ็ตค่าตัวอักษร',
      textareaAriaLabel: 'ทดลองพิมพ์ข้อความ',
      textareaPlaceholder: 'พิมพ์ข้อความที่นี่...',
      waterfallTitle: 'เปรียบเทียบขนาด',
      weightsTitle: (count: number) => `เปรียบเทียบน้ำหนัก (${count} น้ำหนัก)`,
    },
    glyphs: {
      searchPlaceholder: 'ค้นหาอักขระหรือรหัส (เช่น ก, 0E01, U+0E01)...',
      totalCountPrefix: 'รองรับทั้งหมด',
      totalCountSuffix: 'อักขระ',
      loading: 'กำลังโหลดตารางอักขระ...',
      errorPrefix: 'เกิดข้อผิดพลาด:',
      loadErrorFallback: 'ไม่สามารถโหลดข้อมูลอักขระได้',
      empty: 'ไม่พบอักขระที่ตรงกับคำค้นหา',
      detailAriaLabel: 'รายละเอียดอักขระ',
      closeDetailAriaLabel: 'ปิดรายละเอียดอักขระ',
      prevGlyph: 'อักขระก่อนหน้า',
      nextGlyph: 'อักขระถัดไป',
      copyChar: 'คัดลอกตัวอักษร',
      copiedChar: (char: string) => `คัดลอกตัวอักษร "${char}" แล้ว`,
      groups: {
        thai: 'อักษรไทย (Thai)',
        latin: 'ละตินพื้นฐาน (Basic Latin)',
        numbers: 'ตัวเลข (Numbers)',
        punctuation: 'เครื่องหมายวรรคตอน (Punctuation)',
        'latin-ext': 'ละตินเพิ่มเติม (Latin Extended)',
        symbols: 'สัญลักษณ์ (Symbols)',
        other: 'อื่น ๆ (Other)',
      },
    },
    usage: {
      externalNotice:
        'ฟอนต์นี้ไม่มีลิงก์ CDN เนื่องจากข้อจำกัดของสัญญาอนุญาต หากต้องการใช้งาน กรุณาดาวน์โหลดไฟล์ฟอนต์จากผู้พัฒนาโดยตรงจากปุ่มดาวน์โหลดด้านบน',
      snippetFormatAriaLabel: 'รูปแบบโค้ด',
      fontKindAriaLabel: 'ประเภทฟอนต์',
      fontFamilyHeading: 'ใช้ CSS ด้านล่างนี้เพื่อกำหนดฟอนต์',
      filesHeading: 'รายชื่อไฟล์ WOFF2 ทั้งหมด',
      filesCount: (count: number) => `(${count} ไฟล์)`,
      copyUrl: 'คัดลอก URL',
      copiedUrl: 'คัดลอกแล้ว',
      copyUrlAria: (file: string) => `คัดลอก URL ของ ${file}`,
      copyCode: 'คัดลอกโค้ด',
      copy: 'คัดลอก',
      copied: 'คัดลอกแล้ว',
    },
    common: {
      close: 'ปิด',
      closeDialog: 'ปิดหน้าต่าง',
      copy: 'คัดลอก',
      copied: 'คัดลอกแล้ว',
      copyCode: 'คัดลอกโค้ด',
    },
    docs: {
      openNav: 'เปิดเมนูเอกสาร',
      closeNav: 'ปิดเมนูเอกสาร',
      navDialogLabel: 'เมนูเอกสาร',
      navTitle: 'คู่มือการใช้งาน',
      sidebarAriaLabel: 'เอกสารประกอบ',
      toc: 'สารบัญ',
      onThisPage: 'เนื้อหาในหน้านี้',
      pagerAriaLabel: 'เปลี่ยนหน้าเอกสาร',
      prev: 'ก่อนหน้า',
      next: 'ถัดไป',
      copyCode: 'คัดลอกโค้ด',
      copy: 'คัดลอก',
      copied: 'คัดลอกแล้ว',
    },
    notFound: {
      title: 'ไม่พบหน้าเว็บ',
      description: 'ไม่พบหน้าที่คุณต้องการใน Thai Web Fonts',
      heading: 'ไม่พบหน้าที่ต้องการ',
      message: 'หน้าเว็บนี้อาจถูกย้ายหรือไม่มีอยู่แล้ว',
      backHome: 'กลับหน้าแรก',
    },
  },
  en: {
    siteDescription:
      'Curated directory of free-to-use Thai web fonts with jsDelivr CDN links and direct downloads. Free for commercial use with instant live preview.',
    nav: {
      mainAriaLabel: 'Main navigation',
      mobileAriaLabel: 'Mobile navigation',
      fonts: 'Fonts',
      docs: 'Docs',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      themeLabel: 'Theme',
      languageLabel: 'Language',
      switchLanguageLabel: 'สลับเป็นภาษาไทย',
      switchLanguageShort: 'ไทย',
    },
    theme: {
      groupLabel: 'Color theme',
      light: 'Light',
      dark: 'Dark',
      system: 'System',
      cycleTitle: (current: string, next: string) =>
        `Theme: ${current} (click to switch to ${next})`,
    },
    footer: {
      sourceCode: 'Source code',
    },
    home: {
      pageTitle: (count: number) =>
        `Thai Web Fonts — ${count} Free Thai Fonts with CDN`,
      pageDescription: (count: number) =>
        `Browse ${count} free-to-use Thai web fonts ready for commercial use. Download archives or embed via jsDelivr CDN. Filter by looped, loopless, category, and Variable Fonts with live preview.`,
      alternateName: 'Free Thai Fonts',
      heading: 'Free Thai Fonts',
      subtitle: 'Free for commercial use • Ready-to-use CDN • Direct downloads',
      newFontsCount: (count: number) =>
        `${count} new ${count === 1 ? 'font' : 'fonts'}`,
      newFontsTitle: 'Show only new fonts',
      hitsPerMonth: (compact: string) => `${compact} hits/mo`,
      hitsTitle: (full: string) => `${full} hits/month on jsDelivr`,
      breadcrumbHome: 'Home',
    },
    directory: {
      searchPlaceholder: 'Search fonts...',
      searchAriaLabel: 'Search fonts',
      clearSearch: 'Clear search',
      filters: 'Filters',
      display: 'Display',
      previewPlaceholder: 'Type preview text here...',
      previewAriaLabel: 'Preview text',
      shuffleTitle: 'Shuffle text',
      shuffleAriaLabel: 'Shuffle preview text',
      size: 'Size',
      newOnly: 'New fonts',
      clearNewFilter: 'Clear new fonts filter',
      sort: 'Sort',
      sortAriaLabel: 'Sort fonts',
      sortPopular: 'Popular',
      sortPopularTitle: 'Sort by popularity (CDN usage)',
      sortAZ: 'A–Z',
      sortAZTitle: 'Sort alphabetically A–Z',
      view: 'View',
      viewAriaLabel: 'View mode',
      viewGrid: 'Grid',
      viewGridTitle: 'Grid view',
      viewList: 'List',
      viewListTitle: 'List view',
      thaiScriptStyle: 'Thai script style',
      styleAll: 'Style: All',
      styleOne: (label: string) => `Style: ${label}`,
      styleCount: (count: number) => `Style (${count})`,
      styleDialogLabel: 'Choose font style',
      category: 'Category',
      type: 'Type',
      clearStyleFilter: 'Clear style filters',
      resetFilters: 'Reset filters',
      showingPrefix: 'Showing',
      showingMid: 'of',
      showingSuffix: 'fonts',
      noResultsTitle: 'No matching fonts found',
      noResultsSubtitle: 'Try changing your search or clearing filters',
      showAllFonts: 'Show all fonts',
      by: 'by',
      weights: (count: number) =>
        count === 1 ? '1 weight' : `${count} weights`,
    },
    presets: {
      label: 'Preview presets',
      selectAriaLabel: 'Select preview preset',
      custom: 'Custom',
      thai: 'Thai',
      english: 'English',
      mixed: 'Mixed',
      'thai-alphabet': 'ก - ฮ',
      'english-alphabet': 'A - Z',
      numbers: 'Numbers',
      'similar-chars': 'Lookalikes',
    },
    articleLang: {
      panelLabel: 'Article language',
      selectAriaLabel: 'Select article language',
      thai: 'Thai',
      english: 'English',
      mixed: 'Mixed',
    },
    fontDetail: {
      pageTitle: (title: string, titleThai: string, external: boolean) =>
        external
          ? `${title} (${titleThai}) — Free Thai Font Download`
          : `${title} (${titleThai}) — Free Thai Font & CDN`,
      styleSummary: (
        categoryLabel: string,
        typeLabel: string,
        loopLabel: string,
      ) =>
        categoryLabel
          ? `${categoryLabel} ${typeLabel} (${loopLabel})`
          : `${typeLabel} (${loopLabel})`,
      pageDescription: (
        title: string,
        titleThai: string,
        author: string,
        styleSummary: string,
        weightsCount: number,
        hasVariable: boolean,
        external: boolean,
      ) =>
        external
          ? `${title} (${titleThai}) by ${author} — ${styleSummary}, ${weightsCount} ${weightsCount === 1 ? 'weight' : 'weights'}${hasVariable ? ', Variable Font' : ''}. Free for commercial use with live preview and download.`
          : `${title} (${titleThai}) by ${author} — ${styleSummary}, ${weightsCount} ${weightsCount === 1 ? 'weight' : 'weights'}${hasVariable ? ', Variable Font' : ''}. Ready-to-use CDN, free download, and live preview.`,
      by: 'by',
      weights: (count: number) =>
        count === 1 ? '1 weight' : `${count} weights`,
      website: 'Website',
      websiteArchived: 'Website (Archived)',
      source: 'Source',
      thaifaces: 'ThaiFaces',
      licenseGeneric: 'License',
      licensePrefix: (label: string) => `License: ${label}`,
      getWebCode: 'Get Web Code',
      downloadFont: 'Download Font',
      tabsAriaLabel: 'Font details views',
      tabSpecimen: 'Specimen',
      tabGlyphs: 'Glyphs',
      tabUsage: 'Usage',
      moreFromAuthor: (author: string) => `More by ${author}`,
      viewAll: 'View all',
      viewAllByAuthor: (count: number) => `View all (${count} fonts)`,
      similarFonts: 'Similar Fonts',
    },
    specimen: {
      modeAriaLabel: 'Display mode',
      modeEditor: 'Type Tester',
      modeArticle: 'Article',
      size: 'Size',
      weight: 'Weight',
      width: 'Width',
      lineHeight: 'Line height',
      shuffle: 'Shuffle',
      shuffleTitle: 'Shuffle preview text',
      shuffleDisabledTitle: 'This preset cannot be shuffled',
      format: 'Format',
      formatAriaLabel: 'Format typography',
      closeFormat: 'Close format sheet',
      reset: 'Reset',
      resetTitle: 'Reset typography settings',
      textareaAriaLabel: 'Type preview text',
      textareaPlaceholder: 'Type preview text here...',
      waterfallTitle: 'Size Waterfall',
      weightsTitle: (count: number) =>
        `Weights (${count} ${count === 1 ? 'weight' : 'weights'})`,
    },
    glyphs: {
      searchPlaceholder: 'Search character or code (e.g. ก, 0E01, U+0E01)...',
      totalCountPrefix: 'Total',
      totalCountSuffix: 'glyphs',
      loading: 'Loading glyphs...',
      errorPrefix: 'Error:',
      loadErrorFallback: 'Failed to load glyph data',
      empty: 'No glyphs match your search',
      detailAriaLabel: 'Glyph details',
      closeDetailAriaLabel: 'Close glyph details',
      prevGlyph: 'Previous glyph',
      nextGlyph: 'Next glyph',
      copyChar: 'Copy character',
      copiedChar: (char: string) => `Copied "${char}"`,
      groups: {
        thai: 'Thai',
        latin: 'Basic Latin',
        numbers: 'Numbers',
        punctuation: 'Punctuation',
        'latin-ext': 'Latin Extended',
        symbols: 'Symbols',
        other: 'Other',
      },
    },
    usage: {
      externalNotice:
        'This font has no CDN link due to license restrictions. Please download it directly from the author using the download button above.',
      snippetFormatAriaLabel: 'Code format',
      fontKindAriaLabel: 'Font type',
      fontFamilyHeading: 'Use the CSS below to apply this font',
      filesHeading: 'All WOFF2 Files',
      filesCount: (count: number) => `(${count} files)`,
      copyUrl: 'Copy URL',
      copiedUrl: 'Copied',
      copyUrlAria: (file: string) => `Copy URL for ${file}`,
      copyCode: 'Copy code',
      copy: 'Copy',
      copied: 'Copied',
    },
    common: {
      close: 'Close',
      closeDialog: 'Close dialog',
      copy: 'Copy',
      copied: 'Copied',
      copyCode: 'Copy code',
    },
    docs: {
      openNav: 'Open docs menu',
      closeNav: 'Close docs menu',
      navDialogLabel: 'Docs menu',
      navTitle: 'Documentation',
      sidebarAriaLabel: 'Documentation',
      toc: 'On this page',
      onThisPage: 'On this page',
      pagerAriaLabel: 'Docs navigation',
      prev: 'Previous',
      next: 'Next',
      copyCode: 'Copy code',
      copy: 'Copy',
      copied: 'Copied',
    },
    notFound: {
      title: 'Page not found',
      description: 'The page you are looking for could not be found.',
      heading: 'Page not found',
      message: 'This page may have been moved or no longer exists.',
      backHome: 'Back to Home',
    },
  },
} as const;
