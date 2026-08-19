# CR Log — Component Part / Outsource

เว็บแอปหน้าเดียว (ไม่ต้องมี server) สำหรับบันทึกและติดตาม Change Request (CR)
แยกตามกลุ่มงาน **Component Part** และ **Outsource**

## ฟีเจอร์

- เพิ่ม / แก้ไข / ลบ รายการ CR พร้อมเลขที่ CR สร้างอัตโนมัติ (`CR-2026-0001`, ...)
- แยกกลุ่มงาน Component Part / Outsource ด้วยแท็บและสีที่ต่างกัน
- ค้นหา, กรองตามสถานะ, เรียงลำดับ (วันที่ / กำหนดส่ง / ความสำคัญ)
- สรุปยอดรวม: ทั้งหมด, Open, In Progress, Done, เกินกำหนด
- ส่งออกรายการเป็นไฟล์ CSV
- บันทึกข้อมูลไว้ใน `localStorage` ของเบราว์เซอร์ (ใช้งานคนเดียว/เครื่องเดียว ไม่ต้องมี backend)

## การใช้งาน

เปิดไฟล์ `index.html` ในเบราว์เซอร์ได้เลย ไม่ต้องติดตั้งอะไรเพิ่ม
หรือจะรันผ่าน local server เล็ก ๆ ก็ได้ เช่น:

```bash
python3 -m http.server 8000
# แล้วเปิด http://localhost:8000
```

> ข้อมูลถูกเก็บใน localStorage ของเบราว์เซอร์เครื่องที่เปิดใช้งาน หากล้าง
> ข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง/เปลี่ยนเบราว์เซอร์ ข้อมูลจะไม่ตามไปด้วย
> — กด **Export CSV** เป็นระยะเพื่อสำรองข้อมูลไว้

## โครงสร้างไฟล์

```
cr-tracker/
├── index.html   โครงหน้าเว็บ
├── style.css    ดีไซน์ / ธีม
├── script.js    โลจิกแอป (CRUD, filter, export CSV, localStorage)
└── README.md
```

## Deploy ด้วย GitHub Pages

1. Push โปรเจกต์นี้ขึ้น GitHub (ดูขั้นตอนด้านล่าง)
2. ไปที่ repo → **Settings → Pages**
3. เลือก Source: `Deploy from a branch`, Branch: `main` / โฟลเดอร์ `/ (root)`
4. รอสักครู่แล้วจะได้ลิงก์ `https://<username>.github.io/<repo-name>/`

## วิธี push ขึ้น GitHub

โปรเจกต์นี้ทำ `git init` และ commit แรกไว้ให้แล้ว เหลือแค่เชื่อมกับ repo บน GitHub:

```bash
# 1. สร้าง repo ใหม่บน GitHub ก่อน (ผ่านเว็บ github.com/new) อย่าติ๊ก
#    "Initialize with README" เพื่อไม่ให้ชนกับไฟล์ที่มีอยู่แล้ว

# 2. เข้าไปที่โฟลเดอร์โปรเจกต์แล้วเชื่อมกับ remote
git remote add origin https://github.com/<username>/<repo-name>.git
git branch -M main
git push -u origin main
```

หากใช้ SSH แทน HTTPS:

```bash
git remote add origin git@github.com:<username>/<repo-name>.git
git branch -M main
git push -u origin main
```
