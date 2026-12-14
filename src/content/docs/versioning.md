---
title: การกำหนดเลขเวอร์ชัน
description: อธิบายระบบการกำหนดเลขเวอร์ชัน (Semver) ของ Thai Web Fonts เพื่อให้ลิงก์ CDN ฟอนต์ภาษาไทยใช้งานได้อย่างเสถียรและไม่กระทบการแสดงผล
toc: true
order: 200
---

ใน URL ตัวอย่าง และในไฟล์ CSS จะมีเลขเวอร์ชันอยู่ ผมไม่แนะนำให้ลบเลขเวอร์ชันออกจาก URL หรือใช้ `latest` เพราะในกรณีที่มีการเปลี่ยนแปลงรูปแบบไฟล์ URL เดิมจะยังคงสามารถใช้งานได้ตามปกติ

โดยการกำหนดเลขเวอร์ชันผมจะใช้ระบบคล้าย [semver](https://semver.org/) คือสามารถใช้เลขเวอร์ชันหลักแรกสุดได้ โดยไม่ส่งผลต่อการแสดงผล

- หลักแรก (Major): จะปรับเมื่อมีการเปลี่ยนแปลงที่ส่งผลต่อรูปแบบ URL เช่น เปลี่ยนชื่อไฟล์ ลบฟอนต์
- หลักที่สอง (Minor): จะปรับเมื่อมีการเปลี่ยนแปลงไฟล์ที่ไม่ส่งผลต่อ URL แต่อาจส่งผลต่อการแสดงผลฟอนต์ เช่น เพิ่มฟอนต์ใหม่ หรืออัปเดตเวอร์ชันฟอนต์
- หลักที่สาม (Patch): การเปลี่ยนแปลงที่ไม่ส่งผลต่อการแสดงผลใด ๆ

<div class="not-prose my-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent-line bg-accent-soft/60 px-4 py-3.5">
  <div class="flex items-center gap-3">
    <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent-ink">
      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
    </span>
    <div>
      <div class="text-xs font-medium text-ink-muted">เวอร์ชันปัจจุบัน</div>
      <div class="text-base font-bold text-ink">v7.7.1</div>
    </div>
  </div>
  <a
    href="/docs/changelog/"
    class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-accent-line bg-surface px-3 py-1.5 text-xs font-medium text-accent-ink transition-colors hover:bg-accent-soft"
  >
    ดูบันทึกการเปลี่ยนแปลง →
  </a>
</div>

สำหรับการใช้งานทั่วไป ผมแนะนำให้ใช้เลขเวอร์ชันหลักแรกอย่างเดียวได้เลยครับ เพราะจะได้ใช้ฟอนต์เวอร์ชันล่าสุด และการันตีว่า URL ไฟล์จะไม่เปลี่ยนแปลง

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7/fonts/ชื่อฟอนต์/ชื่อไฟล์.woff2
```

หรือหากใครต้องการทำให้แน่ใจว่าจะไม่มีการส่งผลต่อการแสดงผลฟอนต์จริง ๆ เช่น มีการอัปเดตเวอร์ชันฟอนต์แล้วบางตัวอักษรมีการเปลี่ยนแปลง จะใช้หลักที่สองร่วมด้วยก็ได้

```plaintext
https://cdn.jsdelivr.net/gh/lazywasabi/thai-web-fonts@7.7/fonts/ชื่อฟอนต์/ชื่อไฟล์.woff2
```

สามารถดูวิธีกำหนดเวอร์ชันใน URL เพิ่มเติมได้ที่ [เว็บไซต์ของ jsDelivr](https://www.jsdelivr.com/features#gh) และดูข้อมูลแต่ละเวอร์ชันได้ที่ [หน้าบันทึกการเปลี่ยนแปลง](/docs/changelog/)
