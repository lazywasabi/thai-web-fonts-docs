---
title: การใช้งานร่วมกับ AI Agent
description: เชื่อมต่อ Thai Web Fonts กับ AI Agent ผ่าน Agent Skill, llms.txt, JSON catalog และไฟล์ Markdown เพื่อสร้างโค้ด CSS ฟอนต์ภาษาไทยอัตโนมัติ
toc: true
order: 250
---

ให้ AI Agent ของคุณใช้ฟอนต์จาก Thai Web Fonts โดยติดตั้ง Skill หรือใช้ลิงก์ข้อมูลสำหรับ Agent แทนการดึงข้อมูลผ่านหน้าเว็บ

## Agent Skill

หากใช้ AI Agent ที่รองรับมาตรฐาน [Agent Skills](https://agentskills.io/) สามารถติดตั้ง Skill เพื่อให้ AI เลือกฟอนต์ภาษาไทยที่เหมาะสม และสร้างโค้ด CSS โดยใช้ CDN ได้ถูกต้องอัตโนมัติ ติดตั้ง Skill โดยใช้คำสั่ง

```bash
npx skills add lazywasabi/thai-web-fonts
```

หรือดาวน์โหลดไฟล์ [SKILL.md](/.well-known/agent-skills/thai-web-fonts/SKILL.md) ไปใช้งานได้โดยตรง

## ดึงข้อมูลโดยตรง

หากไม่ต้องการติดตั้ง Skill สามารถให้ Agent อ่านข้อมูลฟอนต์และเอกสารผ่านลิงก์ต่อไปนี้ได้โดยตรง

- [**llms.txt**](/llms.txt) — รวมข้อมูลลิงก์เอกสารและรายชื่อฟอนต์ทั้งหมด
- [**fonts.json**](/fonts.json) — ข้อมูลฟอนต์ทั้งหมดในรูปแบบ JSON
- **ข้อมูลฟอนต์แบบ Markdown** — สามารถเติม `.md` ต่อท้าย URL ของหน้าฟอนต์หรือหน้าเอกสารเพื่ออ่านเนื้อหาแบบ Markdown ล้วนได้ เช่น [/fonts/noto-sans-thai.md](/fonts/noto-sans-thai.md)
