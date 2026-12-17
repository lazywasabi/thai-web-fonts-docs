---
title: เริ่มต้นใช้งาน
description: คู่มือเริ่มต้นใช้งาน CDN ฟอนต์ภาษาไทยฟรีผ่าน jsDelivr รองรับไฟล์ WOFF2 ทั้งแบบ @font-face และลิงก์ CSS สำหรับเว็บไซต์ทุกประเภท
toc: true
order: 100
---

Thai Web Fonts เป็นโปรเจกต์ที่รวมฟอนต์ภาษาไทยที่สามารถใช้เชิงพาณิชย์งานได้ฟรี ในรูปแบบเว็บฟอนต์พร้อมใช้งาน เพื่อเป็นอีกหนึ่งทางเลือกในการใช้ฟอนต์ไทยบนเว็บเพิ่มเติมจาก [Google Fonts](https://fonts.google.com/) และ [Foutsource](https://fontsource.org/) ไฟล์ฟอนต์เผยแพร่อยู่บน [GitHub](https://github.com/lazywasabi/thai-web-fonts)

## CDN

ใช้ [jsDelivr](https://www.jsdelivr.com/) เพื่อใช้งานฟอนต์ผ่าน CDN

URL สำหรับไฟล์ฟอนต์

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/ชื่อฟอนต์/ชื่อไฟล์.woff2
```

ทุกฟอนต์รองรับเฉพาะไฟล์ชนิด WOFF2 ดูรายชื่อไฟล์ที่ใช้งานได้ในหน้าข้อมูลของแต่ละฟอนต์ หรือดูรายชื่อไฟล์ทั้งหมดพร้อมลิงก์ CDN ได้บน [jsDelivr](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/) (สามารถปรับเลขเวอร์ชัน `@{{TWF_VERSION_MAJOR}}` เป็นเวอร์ชันย่อยได้ ดูรายละเอียดที่ [การกำหนดเลขเวอร์ชัน](/docs/versioning/))

ตัวอย่างการใช้งาน:

```css
@font-face {
  font-family: 'Noto Sans Thai';
  src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
```

## CSS

ในหน้าข้อมูลฟอนต์จะมีโค้ดพร้อมใช้อยู่ โค้ดนี้จะรองรับฟอนต์ทุกน้ำหนัก เฉพาะรูปแบบปกติ ซึ่งครอบคลุมการใช้งานส่วนใหญ่ สามารถฝังไฟล์ CSS (`<link>`) หรือคัดลอก CSS (`@font-face` หรือ `@import`) ไปใช้งานได้เลย

ถึงโค้ดพร้อมใช้จะรองรับฟอนต์ทุกน้ำหนัก แต่เบราว์เซอร์จะโหลดไฟล์ฟอนต์เฉพาะที่จำเป็นต้องใช้เท่านั้น ทำให้ไม่ส่งผลต่อประสิทธิภาพของเว็บไซต์

สำหรับผู้ที่ต้องการใช้งานฟอนต์รูปแบบอื่นๆ หากฟอนต์นั้นรองรับ เช่น ตัวเอียง (italic) สามารถปรับแต่ง CSS ได้ด้วยตัวเอง โดยในแต่ละหน้าข้อมูลฟอนต์จะมีรายชื่อไฟล์ที่ใช้งานได้ทั้งหมดอยู่

URL สำหรับไฟล์ CSS

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/ชื่อฟอนต์/ชื่อฟอนต์.css
```

ตัวอย่างการใช้งาน

```html
<link href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css" rel="stylesheet" />
```

### Variable Fonts

ฟอนต์หลายตัวรองรับ [**Variable Fonts**](/?variable=1) (รวมถึงบางฟอนต์ที่มีเฉพาะรูปแบบ Variable เท่านั้น) ซึ่งรวมทุกน้ำหนักไว้ในไฟล์เดียว ทำให้ปรับน้ำหนักได้อย่างละเอียดและลดจำนวนไฟล์ที่ต้องโหลด โดยไฟล์จะอยู่ในโฟลเดอร์ `var/` เช่น

```html
<link href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/var/NotoSansThai[wght].css" rel="stylesheet" />
```

สามารถดูและคัดลอกโค้ดแบบ Variable ของฟอนต์ที่รองรับได้จากแท็บ **การใช้งาน** ในหน้าข้อมูลฟอนต์นั้นๆ

### ย่อหรือรวมไฟล์ CSS

jsDelivr สามารถย่อไฟล์ CSS ให้อัตโนมัติ โดยเติม `.min` ใน URL ไฟล์ CSS

- [ตัวอย่างไฟล์ CSS ปกติ](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css)
- [ตัวอย่างไฟล์ CSS หลังย่อ](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.min.css)

นอกจากนี้ ยังสามารถรวมไฟล์ CSS หลายไฟล์เข้าด้วยกันเป็นไฟล์เดียวได้ ดูรายละเอียดเพิ่มเติมบน[เอกสารของ jsDelivr](https://www.jsdelivr.com/documentation#id-combine-multiple-files)

- [ตัวอย่างการรวมไฟล์ CSS ฟอนต์ Noto Sans Thai และ Noto Sans Thai Looped](https://cdn.jsdelivr.net/combine/gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThai/NotoSansThai.css,gh/lazywasabi/thai-web-fonts@{{TWF_VERSION_MAJOR}}/fonts/NotoSansThaiLooped/NotoSansThaiLooped.css)

## ดาวน์โหลดฟอนต์

ดาวน์โหลดไฟล์ฟอนต์ได้จากปุ่มดาวน์โหลดในหน้าข้อมูลของแต่ละฟอนต์ นอกจากไฟล์ WOFF2 แล้ว ฟอนต์เกือบทั้งหมดจะมีไฟล์รูปแบบ TTF หรือ OTF รวมไว้อยู่ด้วย สำหรับนำไปติดตั้งหรือใช้งานรูปแบบอื่นๆ นอกจากเว็บฟอนต์

เนื่องจากเงื่อนไขในสัญญาอนุญาต ในบางฟอนต์อาจไม่สามารถดาวน์โหลดไฟล์ได้โดยตรง แต่จะเป็นการเปิดลิงก์หน้าดาวน์โหลดบนเว็บไซต์ของผู้พัฒนาฟอนต์แทน
