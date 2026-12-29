# TaxFlow TH - Project Summary (E-filling)

**สถานะโปรเจกต์:** ผ่านการตรวจ `full-audit` และแก้ไขจุดสำคัญแล้ว (พร้อม Deploy บน Cloudflare Pages)
**วัตถุประสงค์ไฟล์นี้:** เพื่อส่งต่อบริบท (Context) ให้กับการสนทนาใหม่ (New Chat) เพื่อประหยัด Token ของ AI

## 1. ข้อมูลทั่วไปของแอปพลิเคชัน
- **ชื่อแอป:** TaxFlow TH (แอปคำนวณภาษีเงินได้บุคคลธรรมดาของไทย ภ.ง.ด.90)
- **Tech Stack:** React 19, TypeScript 6, Vite 8
- **การจัดสไตล์ (Styling):** Vanilla CSS (`src/index.css`) ที่ใช้ CSS Variables ในการจัดการธีม (ไม่ได้ใช้ Tailwind)
- **โครงสร้าง (Architecture):** Single Page Application (SPA) แบ่งเป็น 4 ขั้นตอนการกรอกข้อมูล (Wizard)

## 2. ฟีเจอร์หลัก (Features)
1. **Step 1: ข้อมูลส่วนตัว** - กรอกเลขผู้เสียภาษี (13 หลัก ตัวเลขล้วน), สถานภาพ (โสด/สมรส/หม้าย), รูปแบบการยื่นภาษี (แยกยื่น/ยื่นรวม), ดึงข้อมูลจาก Google Sheets และล้างข้อมูลได้
2. **Step 2: รายได้ (Income)** - ครอบคลุมเงินได้ 40(1) ถึง 40(8), ค่าใช้จ่าย 40(3)/40(5)/40(6)/40(7)/40(8) พร้อมปุ่มลัดหักเหมาตามเกณฑ์ (1-Click Quick-Fill), และภาษีหัก ณ ที่จ่าย
3. **Step 3: ลดหย่อน (Deductions)** - ครอบคลุมการลดหย่อนพื้นฐาน, กลุ่มประกัน/ลงทุน (กบข./PVD, RMF, SSF, Thai ESG, Thai ESGX), ดอกเบี้ยบ้าน, Easy E-Receipt, บริจาคการศึกษา/รพ.รัฐ (คูณ 2 อัตโนมัติ), บริจาคทั่วไป และบริจาคพรรคการเมือง
4. **Step 4: สรุปผล (Summary)** - คำนวณภาษีแบบสด (Live `useMemo`), เปรียบเทียบ **แยกยื่น vs ยื่นรวม (Tax Optimizer)** พร้อมปุ่มสลับโหมด, ตรวจ **ภาษีขั้นต่ำ 0.5% มาตรา 48(2)**, แสดง **ตารางขั้นบันไดภาษี 0%–35% + อัตราภาษีเฉลี่ย/สูงสุด + คำแนะนำลดหย่อน**, แจ้งเตือน `capNotices` และปุ่ม **พิมพ์ / บันทึก PDF**
5. **Data Export:** สามารถกดปุ่ม "บันทึกข้อมูลลง Google Sheets" ผ่าน Google Apps Script (GAS) API ได้

## 3. งานล่าสุดที่เพิ่งทำเสร็จ (Recent Updates — Full Audit & Professional Upgrades)
- **Professional Tax Features (รอบล่าสุด):**
  - **Joint vs Separate Tax Optimizer:** คำนวณเทียบภาษี "แยกยื่น vs ยื่นรวม" อัตโนมัติเมื่อสถานภาพเป็น `สมรส`, แนะนำวิธีที่ประหยัดสุดพร้อมส่วนต่างเป็นบาท และมีปุ่มสลับวิธีได้ทันทีในหน้าสรุป
  - **ภาษีขั้นต่ำ 0.5% (มาตรา 48(2)):** เพิ่ม `calculateMinimumTax05()` เทียบวิธีที่ 2 กับวิธีขั้นบันไดสำหรับเงินได้ประเภทอื่นนอกจาก 40(1) (> 1,000,000 บาท) พร้อมป้ายเตือนและคำอธิบาย
  - **Tax Bracket Visualizer & Insights:** เพิ่ม `calculateTaxBrackets()` แสดงแถบ/ตารางขั้นบันไดภาษี 0%–35%, `อัตราภาษีเฉลี่ย`, `ฐานภาษีสูงสุด`, และยอดประหยัดภาษีสูงสุดเมื่อลดหย่อนเพิ่ม
  - **แยกกลุ่มลดหย่อนปี 2568 ครบขึ้น:** เพิ่ม `thaiEsgX` (วงเงินแยก 30% / 300k), `educationDonations` (2 เท่า สูงสุด 10% คำนวณก่อนบริจาคทั่วไป), และ `politicalDonation` (สูงสุด 10k แยกจากเพดาน 10%) โดยรองรับข้อมูลเก่าที่ไม่เคยมีฟิลด์เหล่านี้ผ่าน `normalizeFormData`
  - **ปุ่มลัดหักค่าใช้จ่ายเหมา (Quick-Fill):** เพิ่มปุ่มคลิกเดียวใน Step 2 สำหรับ 40(3) (50% สูงสุด 1 แสน), 40(5) (10/20/30%), 40(6) (30%/60%), 40(7) (60%), และ 40(8) (60%)
  - **Print / Save PDF Summary:** เพิ่มหัวกระดาษสำหรับพิมพ์ (`.print-only-header`), ปุ่ม "พิมพ์ / บันทึก PDF", และสไตล์ `@media print` ขนาด A4
  - **Unit Tests:** ขยาย `tests/taxCalculator.test.ts` เป็น 14 เทสต์ครอบคลุมขั้นบันได, มาตรา 48(2), Thai ESGX/บริจาค และ Tax Optimizer
- **Preserve Public Assets:** คัดลอก `logo.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `favicon.png` จาก `dist/` เข้ามาเก็บใน `public/` แล้ว เพื่อไม่ให้หายตอน `npm run build`
- **Security & Pre-Deploy Hardening:**
  - ลบ dev script `http://localhost:8400/live.js` ออกจาก `index.html`, เปลี่ยน `lang="th"`, และปลดล็อกซูมใน viewport เพื่อรองรับ WCAG
  - เพิ่ม `public/_headers` (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) สำหรับ Cloudflare Pages
  - สร้าง `.gitignore`, `.env.example`, และรวม `GAS_URL` ไว้จุดเดียวที่ `src/config.ts` (อ่าน `import.meta.env.VITE_GAS_URL` พร้อม fallback)
  - ปรับ `"lint": "oxlint src"` ใน `package.json` ไม่ให้สแกน `node_modules`
  - เข้ารหัส `encodeURIComponent(taxId)` และบังคับตรวจเลข 13 หลักก่อนยิง `fetch`
  - **หมายเหตุสำคัญ (ต้องทำเองฝั่ง Server):** ควรเพิ่ม Token/PIN auth และป้องกัน Formula Injection ใน Google Apps Script (`doGet`/`doPost`)
- **Tax Calculation & Formula Fixes (`src/utils/taxCalculator.ts`):**
  - แก้บั๊ก `withholdingTax` ที่เคยถูกบวกแบบ String concatenation (`"10000" + "5000"`) ด้วย `getNum` ทุกฟิลด์ (กัน `NaN`, `Infinity`, ค่าติดลบ)
  - เพิ่มเพดานค่าใช้จ่ายไม่เกินเงินได้แต่ละมาตรา และบังคับเพดานลดหย่อนตามกฎหมาย (ประกันชีวิต/สุขภาพรวม 100k, สุขภาพพ่อแม่ 15k, ดอกเบี้ยบ้าน 100k, กลุ่มเกษียณ PVD+RMF+SSF 500k, Thai ESG 300k/30%, บริจาค 10%) พร้อมแจ้งเตือนผ่าน `capNotices`
  - แก้กรณี `โสด`/`หม้าย` ไม่ให้แสดงการ์ดคู่สมรสหรือคำนวณแบบ `รวมคำนวณ` ค้าง
  - กันหักลดหย่อนส่วนตัว + คู่สมรสซ้ำซ้อนเกิน 120,000 บาทในโหมด `รวมคำนวณ`
  - แยก `calculateProgressiveTax` เป็นฟังก์ชันกลาง และเขียนชุดทดสอบ `tests/taxCalculator.test.ts` (รันด้วย `node --test`)
- **UI, State & Accessibility Improvements:**
  - สร้าง `src/components/NumericInput.tsx` (คุม draft/commit, กัน `-`, `+`, `e`, `E`, รองรับ `inputMode="decimal"`)
  - เพิ่มช่องกรอก `expense40_5` ที่ขาดหายไปใน `Step2Income.tsx`
  - สร้าง `src/utils/formData.ts` (`normalizeFormData`) สำหรับ sanitize ข้อมูลจาก `localStorage` และ Google Sheets
  - อัปเกรด `CustomSelect.tsx` ให้เป็นปุ่ม `combobox` รองรับคีย์บอร์ด (`ArrowUp/Down`, `Enter`, `Space`, `Escape`), ARIA roles และ `touchstart` โดยคงดีไซน์ AI-Style เดิมครบถ้วน
  - อัปเกรดตัวบอกขั้นตอน (Wizard indicator) ใน `App.tsx` เป็นปุ่มกดย้ายหน้าได้ พร้อมคำนวณ `summary` แบบสดด้วย `useMemo`
  - ล้าง `setTimeout` ของ Toast ใน `Step1Personal.tsx` ตอน unmount, แก้ markdown `**...**` ดิบใน `Step3Deduction.tsx`, และเพิ่มสถานะ "ไม่มีภาษีที่ต้องชำระเพิ่มเติม" ใน `Step4Summary.tsx`
- **งานเดิมที่ยังคงอยู่:** AI-Style `CustomSelect`, ข้อความ "ยื่นรวม", Solid Card palette (Deep Navy `#1e3a8a` / Teal `#0d9488`), PWA fullscreen + SafeArea, และการ Deploy ผ่าน Cloudflare Pages (`npm run build` -> `dist`)

## 4. โครงสร้างไฟล์ที่สำคัญ (File Structure)
- `src/App.tsx`: จัดการ State, `localStorage` (พร้อม `normalizeFormData`), `useMemo` คำนวณ `summary` สด และปุ่มนำทาง Wizard
- `src/config.ts`: ศูนย์รวม `GAS_URL` (รองรับ `VITE_GAS_URL`)
- `src/types/index.ts`: TypeScript interfaces ของ `TaxFormData` และ `IndividualTaxSummary` (เพิ่ม optional `capNotices`)
- `src/utils/taxCalculator.ts`: Logic คำนวณภาษีขั้นบันได, เพดานลดหย่อน และรวม/แยกยื่น
- `src/utils/formData.ts`: ค่าเริ่มต้นและ `normalizeFormData` สำหรับข้อมูลเก่า/ข้อมูลจาก API
- `src/components/Step1Personal.tsx` - `Step4Summary.tsx`: UI ของแต่ละหน้า
- `src/components/CustomSelect.tsx`: ดรอปดาวน์แบบ Custom (AI-Style + Keyboard/ARIA)
- `src/components/NumericInput.tsx`: ช่องกรอกตัวเลขแบบปลอดภัยสำหรับรายได้และค่าลดหย่อน
- `src/components/Tooltip.tsx` / `Tooltip.css`: คอมโพเนนต์คำอธิบายเสริม
- `src/index.css`: ไฟล์ CSS หลัก และ CSS Variables ทั้งหมด
- `public/`: `manifest.json`, `_headers`, `logo.svg`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`
- `tests/taxCalculator.test.ts`: Unit tests สำหรับสูตรภาษีและ edge cases (`node --test tests/taxCalculator.test.ts`)
- `.gitignore`, `.env.example`, `index.html`, `vite.config.ts`, `package.json`

## 5. คำสั่งตรวจสอบหลัก (Verification Commands)
- Unit tests: `node --test tests/taxCalculator.test.ts`
- Lint: `npm run lint`
- Build: `npm run build`

## 6. แผนงานต่อไปที่แนะนำ (Next Steps)
- **สำคัญ:** เสริมความปลอดภัยฝั่ง Google Apps Script (`doGet`/`doPost`) ด้วย Token/PIN และกัน Formula Injection
- **ฟีเจอร์เพิ่มเติมแนะนำ:** ระบบเปรียบเทียบ "แยกยื่น vs ยื่นรวม" อัตโนมัติ (Tax Optimizer), ภาษีขั้นต่ำ 0.5% ตามมาตรา 48(2), กราฟแสดงขั้นบันไดภาษี (Bracket Visualizer), ส่งออก PDF/พิมพ์สรุป และอัปเดตเงื่อนไขลดหย่อนปีภาษี 2568–2569
