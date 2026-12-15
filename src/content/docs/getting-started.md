---
title: เริ่มต้นใช้งาน CDN ฟอนต์ไทย
description: คู่มือเริ่มต้นใช้งาน CDN ฟอนต์ภาษาไทยฟรีผ่าน jsDelivr รองรับไฟล์ WOFF2 ทั้งแบบ @font-face และลิงก์ CSS สำหรับเว็บไซต์ทุกประเภท
toc: true
order: 100
---

ใช้ [jsDelivr](https://www.jsdelivr.com/) เพื่อใช้งานฟอนต์ผ่าน CDN

## ไฟล์ฟอนต์

URL สำหรับไฟล์ฟอนต์

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ชื่อฟอนต์/ชื่อไฟล์.woff2
```

ทุกฟอนต์รองรับเฉพาะไฟล์ชนิด WOFF2 ดูรายชื่อไฟล์ที่ใช้งานได้ของแต่ละฟอนต์ได้ใน [หน้าข้อมูลฟอนต์](/) หรือดูรายชื่อทั้งหมดไฟล์พร้อมลิงก์ CDN ได้บน [jsDelivr](https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/)

ตัวอย่างการใช้งาน:

```css
@font-face {
  font-family: 'Noto Sans Thai';
  src: url('https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/NotoSansThai/NotoSansThai-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: normal;
  font-display: swap;
}
```

## CSS

ในหน้าข้อมูลฟอนต์จะมีโค้ดพร้อมใช้อยู่ โค้ดนี้จะรองรับฟอนต์ทุกน้ำหนัก เฉพาะรูปแบบปกติ ซึ่งครอบคลุมการใช้งานส่วนใหญ่ สามารถฝังไฟล์ CSS (`<link>`) หรือคัดลอก CSS (`@font-face` หรือ `@import`) ไปใช้งานได้เลย

ถึงโค้ดพร้อมใช้จะรองรับฟอนต์ทุกน้ำหนัก แต่เบราว์เซอร์จะโหลดไฟล์ฟอนต์เฉพาะที่จำเป็นต้องใช้เท่านั้น ทำให้ไม่ส่งผลต่อประสิทธิภาพของเว็บไซต์

สำหรับผู้ที่ต้องการใช้งานฟอนต์รูปแบบอื่นๆ หากฟอนต์นั้นรองรับ เช่น ตัวเอียง (italic) สามารถปรับแต่ง CSS ได้ด้วยตัวเอง โดยในแต่ละหน้าข้อมูลฟอนต์จะมีรายชื่อไฟล์ที่ใช้งานได้ทั้งหมดอยู่

URL สำหรับไฟล์ CSS

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ชื่อฟอนต์/ชื่อฟอนต์.css
```

ตัวอย่างการใช้งาน

```html
<link href="https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/NotoSansThai/NotoSansThai.css" rel="stylesheet" />
```

### ย่อไฟล์ CSS

jsDelivr สามารถย่อไฟล์ CSS ให้อัตโนมัติ โดยเติม `.min` ใน URL ไฟล์ CSS

ตัวอย่างไฟล์ CSS ปกติ:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/NotoSansThai/NotoSansThai.css
```

ตัวอย่างไฟล์ CSS หลังย่อ:

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/NotoSansThai/NotoSansThai.min.css
```

## การใช้งานร่วมกับ AI Agent

หากใช้ AI Agent สามารถติดตั้ง Skill ของโปรเจคนี้เพื่อให้ AI เลือกฟอนต์และสร้างโค้ด CSS โดยใช้ CDN ได้ถูกต้องอัตโนมัติ ดาวน์โหลด [SKILL.md](/.well-known/agent-skills/thai-web-fonts/SKILL.md) หรือใช้

```bash
npx skills add lazywasabi/thai-web-fonts
```

หากไม่ต้องการติดตั้ง Skill ให้ Agent ดึงข้อมูลโดยตรงได้จาก

- [**llms.txt**](/llms.txt)
- [**ข้อมูลฟอนต์ทั้งหมด (JSON)**](/fonts.json)
