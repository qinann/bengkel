# SPESIFIKASI ROLE, FITUR, DAN ISI FITUR
# Aplikasi: Fleet Spare Part & Maintenance Supply Chain Platform

## 1. Gambaran Umum Aplikasi

Aplikasi ini adalah sistem berbasis web untuk mengelola kebutuhan suku cadang kendaraan niaga, perawatan armada, gudang, procurement, purchase order, invoice, pembayaran, dan monitoring supply chain financing.

Aplikasi digunakan oleh beberapa pihak:
1. ISS sebagai platform operator dan distributor spare part.
2. Customer / Fleet Operator sebagai pemilik kendaraan dan pengguna spare part.
3. Cabang / Pabrik sebagai lokasi operasional armada.
4. Teknisi / Bengkel sebagai pelaksana maintenance.
5. Supplier sebagai penyedia spare part.
6. Bank / BPR sebagai financial hub dan pihak monitoring pembiayaan.
7. Management sebagai pihak yang memantau performa bisnis dan operasional.

Aplikasi harus mendukung multi-role, multi-cabang, multi-gudang, dan multi-transaksi.

---

# 2. Daftar Role Pengguna

## Role Utama

1. Super Admin ISS
2. Admin Operasional ISS
3. Finance ISS
4. Management ISS
5. Admin Customer Pusat
6. Admin Cabang / Pabrik
7. Teknisi / Bengkel
8. Supplier
9. Bank / BPR
10. Auditor / Viewer

---

# 3. Struktur Hak Akses Umum

| Role | Fungsi Utama |
|---|---|
| Super Admin ISS | Mengelola seluruh sistem, user, master data, role, cabang, supplier, customer, transaksi, laporan, dan konfigurasi |
| Admin Operasional ISS | Mengelola spare part, kendaraan, maintenance, PR, PO, supplier, gudang, pengiriman, dan operasional harian |
| Finance ISS | Mengelola invoice, pembayaran, biaya, margin, transaksi financing, dan laporan keuangan |
| Management ISS | Melihat dashboard eksekutif, performa bisnis, laporan penjualan, biaya, margin, dan risiko |
| Admin Customer Pusat | Mengelola data kendaraan customer, cabang, approval PR/PO, monitoring maintenance, dan laporan |
| Admin Cabang / Pabrik | Mengelola kebutuhan spare part cabang, membuat PR, melihat stok cabang, dan mencatat kebutuhan maintenance |
| Teknisi / Bengkel | Mengelola work order, catatan service, penggunaan spare part, jadwal maintenance, dan hasil pekerjaan |
| Supplier | Menerima PO, mengupdate status pesanan, mengunggah invoice, dan monitoring pembayaran |
| Bank / BPR | Melihat dashboard financing, PO approved, invoice approved, pencairan, repayment, dan risiko transaksi |
| Auditor / Viewer | Melihat data dan laporan tanpa hak edit |

---

# 4. ROLE: SUPER ADMIN ISS

## 4.1 Deskripsi Role

Super Admin ISS adalah role tertinggi dalam sistem. Role ini memiliki akses penuh terhadap seluruh fitur aplikasi, termasuk konfigurasi sistem, manajemen pengguna, master data, transaksi, laporan, dan monitoring seluruh aktivitas.

## 4.2 Menu Super Admin ISS

1. Dashboard Utama
2. Manajemen User
3. Manajemen Role & Permission
4. Master Customer
5. Master Cabang / Pabrik
6. Master Kendaraan
7. Master Spare Part
8. Master Kategori Spare Part
9. Master Supplier
10. Master Gudang
11. Inventory
12. Maintenance / Perawatan
13. Purchase Request
14. Purchase Order
15. Delivery / Pengiriman
16. Invoice
17. Pembayaran
18. Supply Chain Financing
19. Laporan
20. Audit Log
21. Pengaturan Sistem

---

## 4.3 Fitur: Dashboard Utama

### Isi Fitur

Dashboard utama menampilkan ringkasan seluruh aktivitas sistem.

### Komponen Dashboard

1. Total customer aktif
2. Total cabang / pabrik
3. Total kendaraan
4. Kendaraan aktif
5. Kendaraan sedang maintenance
6. Kendaraan nonaktif
7. Total spare part
8. Total stok tersedia
9. Total stok rendah
10. Total stok habis
11. Total PR bulan ini
12. Total PO bulan ini
13. Total invoice bulan ini
14. Total invoice belum dibayar
15. Total transaksi financing berjalan
16. Total biaya maintenance bulan ini
17. Total nilai inventory
18. Total nilai transaksi spare part
19. Grafik tren biaya maintenance
20. Grafik pemakaian spare part
21. Grafik stok per kategori
22. Grafik PO berdasarkan status
23. Grafik invoice berdasarkan status
24. Notifikasi stok kritis
25. Notifikasi kendaraan overdue maintenance
26. Notifikasi invoice jatuh tempo

### Data Dummy

- Total Customer: 1
- Total Cabang: 24
- Total Kendaraan: 800
- Kendaraan Aktif: 760
- Kendaraan Maintenance: 28
- Kendaraan Nonaktif: 12
- Total Spare Part: 250
- Stok Rendah: 38
- Stok Habis: 12
- PR Bulan Ini: 45
- PO Bulan Ini: 32
- Invoice Bulan Ini: 27
- Invoice Belum Dibayar: 9
- Financing Berjalan: Rp 500.000.000
- Biaya Maintenance Bulan Ini: Rp 185.000.000

---

## 4.4 Fitur: Manajemen User

### Isi Fitur

Digunakan untuk membuat, mengedit, menghapus, mengaktifkan, dan menonaktifkan pengguna.

### Field Data User

1. ID User
2. Nama Lengkap
3. Email
4. Nomor HP
5. Password
6. Role
7. Customer terkait
8. Cabang terkait
9. Supplier terkait
10. Bank terkait
11. Status user
12. Foto profil
13. Tanggal dibuat
14. Terakhir login

### Aksi

1. Tambah user
2. Edit user
3. Hapus user
4. Aktifkan user
5. Nonaktifkan user
6. Reset password
7. Assign role
8. Assign cabang
9. Assign customer
10. Assign supplier
11. Assign bank

### Status User

1. Active
2. Inactive
3. Pending
4. Suspended

---

## 4.5 Fitur: Manajemen Role & Permission

### Isi Fitur

Digunakan untuk mengatur hak akses setiap role.

### Permission

Setiap menu harus memiliki hak akses:

1. View
2. Create
3. Edit
4. Delete
5. Approve
6. Export
7. Import
8. Print
9. Upload
10. Download

### Contoh Permission

| Menu | Super Admin | Admin ISS | Finance ISS | Bank |
|---|---|---|---|---|
| Dashboard | View | View | View | View |
| User | Full Access | No Access | No Access | No Access |
| Spare Part | Full Access | CRUD | View | View |
| PO | Full Access | CRUD | View | View |
| Invoice | Full Access | View | CRUD | View |
| Financing | Full Access | View | CRUD | View |
| Laporan | Full Access | View | View | View |

---

## 4.6 Fitur: Master Customer

### Isi Fitur

Digunakan untuk mengelola data perusahaan customer / fleet operator.

### Field Data Customer

1. ID Customer
2. Nama Perusahaan
3. Nama PIC
4. Email PIC
5. Nomor HP PIC
6. Alamat
7. NPWP
8. Jenis Bisnis
9. Jumlah Cabang
10. Jumlah Kendaraan
11. Status Customer
12. Tanggal kerja sama
13. Catatan

### Aksi

1. Tambah customer
2. Edit customer
3. Hapus customer
4. Detail customer
5. Aktifkan/nonaktifkan customer
6. Lihat cabang customer
7. Lihat kendaraan customer
8. Lihat transaksi customer

### Data Dummy

- Nama Customer: PT Adonai Alfa Omega / Arnon Jordan Bakery
- Jenis Bisnis: Produsen roti dan distribusi
- Jumlah Cabang/Pabrik: 24
- Jumlah Kendaraan: 800
- Status: Active

---

## 4.7 Fitur: Master Cabang / Pabrik

### Isi Fitur

Digunakan untuk mengelola data lokasi operasional customer.

### Field Data Cabang

1. ID Cabang
2. Nama Cabang / Pabrik
3. Customer
4. Alamat
5. Kota
6. Provinsi
7. PIC Cabang
8. Nomor HP PIC
9. Email PIC
10. Jumlah Kendaraan
11. Gudang terkait
12. Status Cabang

### Data Dummy Cabang

1. Bandung Cibaligo
2. Bandung Batujajar
3. Tegal
4. Demak
5. Kediri
6. Banyuwangi
7. Jakarta Pusat
8. Surabaya Timur
9. Semarang
10. Yogyakarta

---

## 4.8 Fitur: Master Kendaraan

### Isi Fitur

Digunakan untuk mengelola database kendaraan niaga.

### Field Data Kendaraan

1. ID Kendaraan
2. Nomor Polisi
3. Nomor Lambung
4. Jenis Kendaraan
5. Merek
6. Model
7. Tahun
8. Nomor Rangka
9. Nomor Mesin
10. Cabang / Pabrik
11. Kilometer terakhir
12. Tanggal servis terakhir
13. Jadwal servis berikutnya
14. Status kendaraan
15. Catatan

### Jenis Kendaraan

1. Truck
2. Engkel
3. Fuso
4. Blindvan
5. Pickup
6. Box
7. Van

### Merek / Model Dummy

1. Mitsubishi Colt Diesel
2. Mitsubishi Fuso
3. Isuzu Elf NMR
4. Daihatsu Grandmax Box
5. Suzuki Carry Box
6. Toyota Hilux
7. Hino Dutro
8. Mitsubishi L300

### Status Kendaraan

1. Aktif
2. Maintenance
3. Nonaktif
4. Rusak
5. Dijual

### Aksi

1. Tambah kendaraan
2. Edit kendaraan
3. Hapus kendaraan
4. Detail kendaraan
5. Lihat riwayat maintenance
6. Lihat penggunaan spare part
7. Update kilometer
8. Ubah status kendaraan
9. Export data kendaraan

---

## 4.9 Fitur: Master Spare Part

### Isi Fitur

Digunakan untuk mengelola data master spare part.

### Field Data Spare Part

1. ID Spare Part
2. Kode Spare Part
3. Nama Spare Part
4. Kategori
5. Merek
6. Tipe kendaraan yang cocok
7. Satuan
8. Harga beli
9. Harga jual
10. Stok minimum
11. Stok maksimum
12. Supplier utama
13. Deskripsi
14. Foto produk
15. Status spare part

### Kategori Spare Part

1. Filter Oli
2. Filter Udara
3. Filter Solar
4. Kampas Rem
5. Sistem Rem
6. Clutch Kit
7. Komponen Transmisi
8. Oli Mesin
9. Pelumas
10. Suspensi
11. Shock Absorber
12. Komponen Mesin
13. Gasket
14. Piston
15. Bearing
16. Sistem Kelistrikan
17. Aki / Battery
18. Ban Kendaraan Niaga
19. Lampu
20. Wiper
21. Radiator
22. Belt
23. Hose
24. Suku cadang lain

### Data Dummy Spare Part

| Kode | Nama | Kategori | Merek | Harga | Stok |
|---|---|---|---|---|---|
| FO-001 | Filter Oli Toyota Avanza | Filter Oli | Denso | 85000 | 45 |
| KR-012 | Kampas Rem Depan Set | Kampas Rem | Brembo | 450000 | 3 |
| AK-005 | Aki 12V 60Ah | Aki / Battery | GS Astra | 1200000 | 0 |
| BN-008 | Ban 205/65R16 | Ban Kendaraan Niaga | Bridgestone | 950000 | 24 |
| OM-003 | Oli Mesin 10W-40 4L | Oli Mesin | Shell | 320000 | 120 |
| CK-002 | Clutch Kit Isuzu Elf | Clutch Kit | Exedy | 2800000 | 2 |
| SA-007 | Shock Absorber Belakang | Shock Absorber | Kayaba | 650000 | 8 |
| FU-004 | Filter Udara Mitsubishi L300 | Filter Udara | Sakura | 125000 | 0 |
| FS-009 | Filter Solar Hino Dutro | Filter Solar | Sakura | 95000 | 15 |
| KM-010 | Gasket Head Cylinder | Komponen Mesin | NOK | 380000 | 4 |

### Status Stok

1. Tersedia
2. Rendah
3. Habis
4. Discontinued

---

## 4.10 Fitur: Master Supplier

### Isi Fitur

Digunakan untuk mengelola data supplier spare part.

### Field Data Supplier

1. ID Supplier
2. Nama Supplier
3. Nama Perusahaan
4. PIC
5. Email
6. Nomor HP
7. Alamat
8. NPWP
9. Kategori produk
10. Lead time pengiriman
11. Termin pembayaran
12. Status verifikasi
13. Rating supplier
14. Catatan

### Status Supplier

1. Verified
2. Pending
3. Suspended
4. Blacklist

### Aksi

1. Tambah supplier
2. Edit supplier
3. Hapus supplier
4. Verifikasi supplier
5. Lihat daftar produk supplier
6. Lihat riwayat PO
7. Lihat performa pengiriman
8. Lihat invoice supplier

---

## 4.11 Fitur: Master Gudang

### Isi Fitur

Digunakan untuk mengelola gudang pusat dan gudang cabang.

### Field Data Gudang

1. ID Gudang
2. Nama Gudang
3. Jenis Gudang
4. Customer
5. Cabang
6. Alamat
7. PIC Gudang
8. Nomor HP PIC
9. Status Gudang

### Jenis Gudang

1. Gudang Pusat ISS
2. Gudang Cabang
3. Gudang Customer
4. Gudang Supplier

---

## 4.12 Fitur: Inventory

### Isi Fitur

Digunakan untuk mengelola stok spare part.

### Sub-Fitur

1. Stok Tersedia
2. Stok Masuk
3. Stok Keluar
4. Transfer Stok
5. Stock Opname
6. Minimum Stock Alert
7. Mutasi Stok
8. Kartu Stok
9. Valuasi Inventory
10. Riwayat Pemakaian Spare Part

### Field Transaksi Stok Masuk

1. Nomor transaksi
2. Tanggal
3. Gudang tujuan
4. Supplier
5. Nomor PO
6. Spare part
7. Jumlah masuk
8. Harga beli
9. Total nilai
10. Petugas penerima
11. Foto/bukti penerimaan
12. Catatan

### Field Transaksi Stok Keluar

1. Nomor transaksi
2. Tanggal
3. Gudang asal
4. Cabang
5. Kendaraan terkait
6. Work order terkait
7. Spare part
8. Jumlah keluar
9. Petugas
10. Catatan

### Field Transfer Stok

1. Nomor transfer
2. Tanggal
3. Gudang asal
4. Gudang tujuan
5. Spare part
6. Jumlah
7. Status transfer
8. Pengirim
9. Penerima
10. Catatan

### Status Transfer

1. Draft
2. Dikirim
3. Diterima
4. Dibatalkan

---

## 4.13 Fitur: Maintenance / Perawatan

### Isi Fitur

Digunakan untuk mencatat semua aktivitas perawatan kendaraan.

### Sub-Fitur

1. Jadwal Maintenance
2. Work Order
3. Catatan Kerusakan
4. Riwayat Repair
5. Penggunaan Spare Part
6. Biaya Maintenance
7. Upload Dokumentasi
8. Approval Penyelesaian Maintenance

### Field Work Order

1. Nomor Work Order
2. Tanggal dibuat
3. Cabang
4. Kendaraan
5. Kilometer kendaraan
6. Jenis pekerjaan
7. Keluhan / masalah
8. Prioritas
9. Teknisi
10. Spare part yang dibutuhkan
11. Estimasi biaya
12. Status pekerjaan
13. Tanggal selesai
14. Catatan hasil pekerjaan
15. Foto sebelum
16. Foto sesudah

### Jenis Pekerjaan

1. Preventive Maintenance
2. Corrective Maintenance
3. Emergency Repair
4. Routine Service
5. Replacement Part
6. Inspection

### Status Work Order

1. Draft
2. Open
3. Assigned
4. In Progress
5. Waiting Spare Part
6. Completed
7. Approved
8. Cancelled

---

## 4.14 Fitur: Purchase Request / PR

### Isi Fitur

Digunakan untuk mengajukan kebutuhan spare part dari cabang, teknisi, atau gudang.

### Field PR

1. Nomor PR
2. Tanggal PR
3. Pemohon
4. Cabang / Pabrik
5. Gudang
6. Kendaraan terkait
7. Work order terkait
8. Daftar spare part
9. Jumlah diminta
10. Alasan permintaan
11. Prioritas
12. Estimasi biaya
13. Status approval
14. Approver
15. Catatan approval

### Prioritas

1. Normal
2. Urgent
3. Critical

### Status PR

1. Draft
2. Submitted
3. Approved
4. Rejected
5. Converted to PO
6. Cancelled

### Aksi

1. Buat PR
2. Edit PR
3. Submit PR
4. Approve PR
5. Reject PR
6. Convert PR to PO
7. Print PR
8. Export PR

---

## 4.15 Fitur: Purchase Order / PO

### Isi Fitur

Digunakan untuk membuat pesanan resmi ke supplier atau mencatat PO dari customer ke ISS.

### Jenis PO

1. Customer PO
2. Supplier PO

### Field PO

1. Nomor PO
2. Tanggal PO
3. Jenis PO
4. Customer
5. Cabang
6. Supplier
7. Referensi PR
8. Daftar spare part
9. Jumlah
10. Harga satuan
11. Total harga
12. Pajak
13. Ongkir
14. Grand total
15. Termin pembayaran
16. Due date
17. Status PO
18. Lampiran dokumen
19. Catatan

### Status PO

1. Draft
2. Submitted
3. Approved
4. Sent to Supplier
5. Confirmed
6. Partially Delivered
7. Delivered
8. Invoiced
9. Paid
10. Cancelled

### Aksi

1. Buat PO
2. Edit PO
3. Approve PO
4. Kirim PO ke supplier
5. Upload dokumen PO
6. Generate PDF PO
7. Convert PO to Invoice
8. Tracking PO
9. Batalkan PO

---

## 4.16 Fitur: Delivery / Pengiriman

### Isi Fitur

Digunakan untuk memantau pengiriman barang dari supplier ke ISS atau dari ISS ke customer/cabang.

### Field Delivery

1. Nomor delivery
2. Tanggal kirim
3. Nomor PO
4. Supplier
5. Customer
6. Cabang tujuan
7. Gudang asal
8. Gudang tujuan
9. Daftar spare part
10. Jumlah dikirim
11. Nomor surat jalan
12. Ekspedisi
13. Nomor resi
14. Estimasi tiba
15. Tanggal diterima
16. Penerima
17. Foto bukti penerimaan
18. Status delivery

### Status Delivery

1. Draft
2. Prepared
3. Shipped
4. In Transit
5. Delivered
6. Received
7. Partial Received
8. Cancelled

---

## 4.17 Fitur: Invoice

### Isi Fitur

Digunakan untuk mengelola invoice dari supplier dan invoice ke customer.

### Jenis Invoice

1. Invoice Supplier
2. Invoice Customer
3. Invoice Financing

### Field Invoice

1. Nomor invoice
2. Tanggal invoice
3. Jenis invoice
4. Nomor PO terkait
5. Supplier
6. Customer
7. Cabang
8. Daftar item
9. Subtotal
10. Pajak
11. Ongkir
12. Diskon
13. Grand total
14. Due date
15. Status invoice
16. Status financing
17. Lampiran invoice
18. Catatan

### Status Invoice

1. Draft
2. Issued
3. Submitted
4. Approved
5. Waiting Payment
6. Partially Paid
7. Paid
8. Overdue
9. Cancelled

### Aksi

1. Buat invoice
2. Edit invoice
3. Upload invoice
4. Approve invoice
5. Submit to financing
6. Tandai sebagai paid
7. Cetak invoice
8. Export invoice
9. Lihat aging invoice

---

## 4.18 Fitur: Pembayaran

### Isi Fitur

Digunakan untuk mencatat pembayaran dari customer, pembayaran ke supplier, dan repayment ke bank.

### Jenis Pembayaran

1. Customer Payment
2. Supplier Payment
3. Bank Disbursement
4. Repayment to Bank
5. Partial Payment

### Field Pembayaran

1. Nomor pembayaran
2. Tanggal pembayaran
3. Jenis pembayaran
4. Nomor invoice
5. Pihak pembayar
6. Pihak penerima
7. Bank tujuan
8. Nominal invoice
9. Nominal dibayar
10. Sisa pembayaran
11. Metode pembayaran
12. Bukti pembayaran
13. Status pembayaran
14. Catatan

### Status Pembayaran

1. Pending
2. Verified
3. Partial
4. Paid
5. Failed
6. Cancelled

---

## 4.19 Fitur: Supply Chain Financing

### Isi Fitur

Digunakan untuk mengelola transaksi pembiayaan berbasis PO dan invoice.

### Sub-Fitur

1. Financing Dashboard
2. Financing Request
3. PO Underlying
4. Invoice Underlying
5. Approval Financing
6. Disbursement
7. Repayment
8. Financing Aging
9. Risk Monitoring
10. Financing Report

### Field Financing Request

1. Nomor financing
2. Tanggal pengajuan
3. Customer
4. Supplier
5. Nomor PO
6. Nomor invoice
7. Nilai invoice
8. Nilai pembiayaan diajukan
9. Tenor
10. Due date repayment
11. Margin bank
12. Status approval
13. Status pencairan
14. Status repayment
15. Lampiran PO
16. Lampiran invoice
17. Lampiran surat jalan
18. Catatan analis

### Status Financing

1. Draft
2. Submitted
3. Under Review
4. Approved
5. Rejected
6. Disbursed
7. Waiting Repayment
8. Paid
9. Overdue
10. Closed

### Aksi

1. Ajukan financing
2. Upload PO
3. Upload invoice
4. Review dokumen
5. Approve financing
6. Reject financing
7. Catat pencairan
8. Catat repayment
9. Monitoring due date
10. Generate laporan financing

---

## 4.20 Fitur: Laporan

### Isi Fitur

Digunakan untuk melihat dan mengekspor laporan sistem.

### Jenis Laporan

1. Laporan inventory
2. Laporan stok rendah
3. Laporan stok habis
4. Laporan mutasi stok
5. Laporan pemakaian spare part
6. Laporan kendaraan
7. Laporan maintenance
8. Laporan biaya maintenance
9. Laporan PR
10. Laporan PO
11. Laporan supplier
12. Laporan invoice
13. Laporan pembayaran
14. Laporan financing
15. Laporan aging invoice
16. Laporan performa cabang
17. Laporan performa supplier
18. Laporan margin spare part
19. Laporan nilai inventory
20. Laporan audit log

### Filter Laporan

1. Periode tanggal
2. Customer
3. Cabang
4. Gudang
5. Supplier
6. Kategori spare part
7. Kendaraan
8. Status transaksi
9. Status pembayaran
10. Status financing

### Export

1. PDF
2. Excel
3. CSV

---

## 4.21 Fitur: Audit Log

### Isi Fitur

Digunakan untuk mencatat semua aktivitas user dalam sistem.

### Field Audit Log

1. ID log
2. Tanggal dan waktu
3. User
4. Role
5. Modul
6. Aktivitas
7. Data sebelum
8. Data sesudah
9. IP address
10. Device/browser
11. Catatan

### Aktivitas yang Dicatat

1. Login
2. Logout
3. Tambah data
4. Edit data
5. Hapus data
6. Approve data
7. Reject data
8. Upload file
9. Download file
10. Export laporan
11. Ubah permission
12. Ubah status transaksi

---

## 4.22 Fitur: Pengaturan Sistem

### Isi Fitur

Digunakan untuk mengatur konfigurasi aplikasi.

### Konfigurasi

1. Nama aplikasi
2. Logo aplikasi
3. Warna tema
4. Data perusahaan
5. Format nomor PR
6. Format nomor PO
7. Format nomor invoice
8. Format nomor work order
9. Format nomor financing
10. Pajak
11. Mata uang
12. Satuan barang
13. Minimum stock default
14. Reminder stok rendah
15. Reminder invoice jatuh tempo
16. Reminder maintenance
17. Email notification
18. WhatsApp notification
19. Backup database
20. Restore database

---

# 5. ROLE: ADMIN OPERASIONAL ISS

## 5.1 Deskripsi Role

Admin Operasional ISS bertanggung jawab mengelola operasional harian spare part, kendaraan, maintenance, PR, PO, supplier, gudang, pengiriman, dan koordinasi customer.

## 5.2 Menu Admin Operasional ISS

1. Dashboard Operasional
2. Customer
3. Cabang / Pabrik
4. Kendaraan
5. Spare Part
6. Supplier
7. Gudang
8. Inventory
9. Maintenance
10. Purchase Request
11. Purchase Order
12. Delivery
13. Invoice
14. Laporan Operasional

---

## 5.3 Fitur Dashboard Operasional

### Isi Fitur

1. Total kendaraan aktif
2. Kendaraan maintenance
3. Stok rendah
4. Stok habis
5. PR menunggu approval
6. PO sedang berjalan
7. Delivery belum diterima
8. Work order aktif
9. Maintenance overdue
10. Spare part paling sering digunakan
11. Cabang dengan kebutuhan spare part tertinggi
12. Supplier dengan pengiriman terlambat

---

## 5.4 Fitur Kendaraan

### Hak Akses

1. View kendaraan
2. Create kendaraan
3. Edit kendaraan
4. Update status kendaraan
5. Update kilometer
6. Lihat history maintenance
7. Export data kendaraan

### Tidak Boleh

1. Menghapus kendaraan tanpa approval Super Admin
2. Mengubah data transaksi financing

---

## 5.5 Fitur Spare Part

### Hak Akses

1. View spare part
2. Create spare part
3. Edit spare part
4. Update harga
5. Update stok minimum
6. Upload foto spare part
7. Export data spare part

### Tidak Boleh

1. Menghapus spare part yang sudah memiliki transaksi
2. Mengubah data pembayaran

---

## 5.6 Fitur Inventory

### Hak Akses

1. Input stok masuk
2. Input stok keluar
3. Transfer stok
4. Stock opname
5. Lihat kartu stok
6. Lihat stok per gudang
7. Lihat alert stok rendah
8. Export inventory

---

## 5.7 Fitur Maintenance

### Hak Akses

1. Buat work order
2. Assign teknisi
3. Update status maintenance
4. Input spare part yang digunakan
5. Input biaya maintenance
6. Upload foto maintenance
7. Close work order
8. Lihat history maintenance

---

## 5.8 Fitur PR

### Hak Akses

1. Buat PR
2. Edit PR
3. Submit PR
4. Approve PR level operasional
5. Reject PR
6. Convert PR to PO

---

## 5.9 Fitur PO

### Hak Akses

1. Buat PO ke supplier
2. Edit PO
3. Kirim PO ke supplier
4. Upload dokumen PO
5. Update status PO
6. Tracking PO
7. Convert PO to delivery
8. Convert PO to invoice

---

## 5.10 Fitur Delivery

### Hak Akses

1. Buat delivery order
2. Update status pengiriman
3. Input barang diterima
4. Upload bukti penerimaan
5. Catat partial delivery
6. Lihat riwayat pengiriman

---

## 5.11 Fitur Laporan Operasional

### Laporan yang Bisa Diakses

1. Laporan kendaraan
2. Laporan maintenance
3. Laporan inventory
4. Laporan stok rendah
5. Laporan stok habis
6. Laporan PR
7. Laporan PO
8. Laporan delivery
9. Laporan supplier
10. Laporan pemakaian spare part

---

# 6. ROLE: FINANCE ISS

## 6.1 Deskripsi Role

Finance ISS bertanggung jawab terhadap invoice, pembayaran, cashflow, margin, transaksi pembiayaan, dan laporan keuangan.

## 6.2 Menu Finance ISS

1. Dashboard Finance
2. Invoice Customer
3. Invoice Supplier
4. Pembayaran Customer
5. Pembayaran Supplier
6. Supply Chain Financing
7. Repayment
8. Aging Invoice
9. Margin & Profit
10. Laporan Keuangan

---

## 6.3 Fitur Dashboard Finance

### Isi Fitur

1. Total invoice bulan ini
2. Total invoice unpaid
3. Total invoice overdue
4. Total pembayaran diterima
5. Total pembayaran ke supplier
6. Total financing berjalan
7. Total repayment jatuh tempo
8. Total margin spare part
9. Total biaya operasional
10. Estimasi cashflow
11. Aging invoice chart
12. Financing status chart

---

## 6.4 Fitur Invoice Customer

### Hak Akses

1. Buat invoice customer
2. Edit invoice
3. Upload dokumen invoice
4. Submit invoice
5. Kirim invoice
6. Update status invoice
7. Print invoice
8. Export invoice

### Field Penting

1. Customer
2. Cabang
3. Nomor PO customer
4. Nomor delivery
5. Daftar spare part
6. Total transaksi
7. Due date
8. Status pembayaran

---

## 6.5 Fitur Invoice Supplier

### Hak Akses

1. Input invoice supplier
2. Upload invoice supplier
3. Verifikasi invoice supplier
4. Cocokkan invoice dengan PO
5. Cocokkan invoice dengan barang diterima
6. Update status invoice supplier

---

## 6.6 Fitur Pembayaran Customer

### Hak Akses

1. Input pembayaran customer
2. Upload bukti pembayaran
3. Verifikasi pembayaran
4. Update status invoice
5. Catat partial payment
6. Catat overdue payment

---

## 6.7 Fitur Pembayaran Supplier

### Hak Akses

1. Melihat invoice supplier
2. Menjadwalkan pembayaran
3. Mencatat pembayaran supplier
4. Upload bukti pembayaran
5. Update status pembayaran supplier

---

## 6.8 Fitur Supply Chain Financing

### Hak Akses

1. Mengajukan invoice financing
2. Upload dokumen PO
3. Upload dokumen invoice
4. Upload bukti delivery
5. Melihat status approval bank
6. Melihat status pencairan
7. Melihat status repayment
8. Export laporan financing

---

## 6.9 Fitur Aging Invoice

### Isi Fitur

Menampilkan umur invoice yang belum dibayar.

### Kategori Aging

1. 0 - 7 hari
2. 8 - 14 hari
3. 15 - 30 hari
4. 31 - 60 hari
5. Lebih dari 60 hari

### Data yang Ditampilkan

1. Nomor invoice
2. Customer
3. Cabang
4. Tanggal invoice
5. Due date
6. Total invoice
7. Jumlah dibayar
8. Sisa tagihan
9. Umur invoice
10. Status

---

## 6.10 Fitur Margin & Profit

### Isi Fitur

1. Harga beli spare part
2. Harga jual spare part
3. Margin per item
4. Margin per PO
5. Margin per customer
6. Margin per cabang
7. Margin per supplier
8. Laba kotor
9. Biaya logistik
10. Estimasi laba bersih

---

# 7. ROLE: MANAGEMENT ISS

## 7.1 Deskripsi Role

Management ISS hanya membutuhkan dashboard dan laporan strategis untuk melihat kondisi bisnis, performa transaksi, risiko, dan peluang pertumbuhan.

## 7.2 Menu Management ISS

1. Executive Dashboard
2. Business Performance
3. Customer Performance
4. Supplier Performance
5. Inventory Value
6. Maintenance Cost
7. Financing Performance
8. Risk Monitoring
9. Reports

---

## 7.3 Fitur Executive Dashboard

### Isi Fitur

1. Total revenue
2. Total gross margin
3. Total customer
4. Total cabang aktif
5. Total kendaraan
6. Total transaksi PO
7. Total invoice
8. Total financing berjalan
9. Total overdue invoice
10. Total nilai inventory
11. Top 10 spare part terlaris
12. Top 10 cabang dengan transaksi tertinggi
13. Top 10 supplier
14. Grafik pertumbuhan transaksi
15. Grafik revenue bulanan
16. Grafik margin bulanan
17. Grafik biaya maintenance
18. Grafik inventory turnover

---

## 7.4 Fitur Business Performance

### Isi Fitur

1. Revenue per bulan
2. Revenue per customer
3. Revenue per cabang
4. Revenue per kategori spare part
5. Margin per kategori
6. Growth transaksi
7. Jumlah PO
8. Jumlah invoice
9. Jumlah delivery
10. Jumlah financing

---

## 7.5 Fitur Risk Monitoring

### Isi Fitur

1. Invoice overdue
2. Customer terlambat bayar
3. Supplier terlambat kirim
4. Stok fast moving yang habis
5. Kendaraan sering rusak
6. Cabang dengan biaya maintenance tinggi
7. Financing mendekati jatuh tempo
8. Financing overdue

---

# 8. ROLE: ADMIN CUSTOMER PUSAT

## 8.1 Deskripsi Role

Admin Customer Pusat adalah pengguna dari pihak customer / fleet operator yang mengelola armada, cabang, approval permintaan spare part, dan monitoring biaya maintenance.

## 8.2 Menu Admin Customer Pusat

1. Dashboard Customer
2. Cabang / Pabrik
3. Kendaraan
4. Spare Part Usage
5. Maintenance
6. Purchase Request
7. Purchase Order
8. Invoice
9. Laporan Customer
10. User Cabang

---

## 8.3 Fitur Dashboard Customer

### Isi Fitur

1. Total kendaraan customer
2. Kendaraan aktif
3. Kendaraan maintenance
4. Kendaraan nonaktif
5. Total cabang
6. PR menunggu approval
7. PO berjalan
8. Invoice belum dibayar
9. Biaya maintenance bulan ini
10. Spare part paling sering dipakai
11. Cabang dengan biaya tertinggi
12. Jadwal maintenance terdekat

---

## 8.4 Fitur Cabang / Pabrik

### Hak Akses

1. Melihat daftar cabang
2. Melihat detail cabang
3. Melihat kendaraan per cabang
4. Melihat PR per cabang
5. Melihat biaya maintenance per cabang
6. Melihat penggunaan spare part per cabang

---

## 8.5 Fitur Kendaraan

### Hak Akses

1. Melihat semua kendaraan customer
2. Tambah kendaraan
3. Edit kendaraan
4. Update status kendaraan
5. Melihat riwayat maintenance
6. Melihat biaya per kendaraan
7. Melihat spare part yang pernah digunakan

---

## 8.6 Fitur Maintenance

### Hak Akses

1. Melihat jadwal maintenance
2. Melihat work order
3. Membuat request maintenance
4. Approve maintenance
5. Melihat biaya maintenance
6. Melihat dokumentasi maintenance

---

## 8.7 Fitur Purchase Request

### Hak Akses

1. Melihat PR dari cabang
2. Approve PR
3. Reject PR
4. Memberi catatan approval
5. Melihat status PR
6. Melihat PR yang sudah menjadi PO

---

## 8.8 Fitur Purchase Order

### Hak Akses

1. Melihat PO customer
2. Membuat PO customer ke ISS
3. Upload dokumen PO
4. Approve PO
5. Melihat status PO
6. Melihat delivery berdasarkan PO
7. Melihat invoice berdasarkan PO

---

## 8.9 Fitur Invoice

### Hak Akses

1. Melihat invoice dari ISS
2. Melihat due date invoice
3. Upload bukti pembayaran
4. Melihat status pembayaran
5. Download invoice

---

## 8.10 Fitur Laporan Customer

### Laporan

1. Laporan kendaraan
2. Laporan maintenance
3. Laporan biaya maintenance
4. Laporan penggunaan spare part
5. Laporan PR
6. Laporan PO
7. Laporan invoice
8. Laporan cabang
9. Laporan kendaraan paling sering rusak
10. Laporan spare part paling sering dipakai

---

# 9. ROLE: ADMIN CABANG / PABRIK

## 9.1 Deskripsi Role

Admin Cabang / Pabrik bertugas mengelola kebutuhan spare part dan maintenance di cabang masing-masing.

## 9.2 Menu Admin Cabang

1. Dashboard Cabang
2. Kendaraan Cabang
3. Stok Cabang
4. Request Spare Part
5. Maintenance Request
6. Work Order
7. Delivery
8. Invoice Cabang
9. Laporan Cabang

---

## 9.3 Fitur Dashboard Cabang

### Isi Fitur

1. Total kendaraan cabang
2. Kendaraan aktif
3. Kendaraan maintenance
4. Kendaraan rusak
5. Stok spare part cabang
6. Stok rendah cabang
7. Stok habis cabang
8. PR aktif
9. Work order aktif
10. Delivery menunggu diterima
11. Jadwal maintenance minggu ini
12. Biaya maintenance bulan ini

---

## 9.4 Fitur Kendaraan Cabang

### Hak Akses

1. Melihat kendaraan cabang sendiri
2. Update kilometer
3. Membuat request maintenance
4. Melihat riwayat service
5. Melihat status kendaraan

---

## 9.5 Fitur Stok Cabang

### Hak Akses

1. Melihat stok spare part cabang
2. Melihat stok rendah
3. Melihat stok habis
4. Melihat mutasi stok cabang
5. Membuat request spare part

### Tidak Boleh

1. Mengubah stok tanpa transaksi
2. Menghapus data spare part
3. Mengubah harga spare part

---

## 9.6 Fitur Request Spare Part

### Hak Akses

1. Buat PR cabang
2. Pilih spare part
3. Input jumlah kebutuhan
4. Input alasan kebutuhan
5. Pilih kendaraan terkait
6. Submit PR
7. Melihat status PR
8. Melihat catatan approval

---

## 9.7 Fitur Maintenance Request

### Hak Akses

1. Membuat request maintenance
2. Pilih kendaraan
3. Input keluhan
4. Input prioritas
5. Upload foto kerusakan
6. Submit request
7. Melihat status request

---

## 9.8 Fitur Delivery

### Hak Akses

1. Melihat delivery masuk
2. Konfirmasi barang diterima
3. Input jumlah diterima
4. Upload foto bukti penerimaan
5. Catat barang kurang/rusak
6. Update status delivery

---

## 9.9 Fitur Laporan Cabang

### Laporan

1. Laporan kendaraan cabang
2. Laporan stok cabang
3. Laporan pemakaian spare part cabang
4. Laporan maintenance cabang
5. Laporan PR cabang
6. Laporan delivery cabang
7. Laporan biaya cabang

---

# 10. ROLE: TEKNISI / BENGKEL

## 10.1 Deskripsi Role

Teknisi / Bengkel bertugas menjalankan pekerjaan maintenance, mencatat kerusakan, menggunakan spare part, dan menyelesaikan work order.

## 10.2 Menu Teknisi

1. Dashboard Teknisi
2. Work Order Saya
3. Jadwal Maintenance
4. Kendaraan
5. Penggunaan Spare Part
6. Catatan Service
7. Dokumentasi
8. Riwayat Pekerjaan

---

## 10.3 Fitur Dashboard Teknisi

### Isi Fitur

1. Work order baru
2. Work order in progress
3. Work order menunggu spare part
4. Work order selesai
5. Jadwal maintenance hari ini
6. Jadwal maintenance minggu ini
7. Kendaraan prioritas
8. Notifikasi pekerjaan urgent

---

## 10.4 Fitur Work Order Saya

### Hak Akses

1. Melihat work order yang ditugaskan
2. Update status pekerjaan
3. Input hasil pemeriksaan
4. Input spare part yang digunakan
5. Input estimasi biaya
6. Upload foto sebelum
7. Upload foto sesudah
8. Submit pekerjaan selesai

### Status yang Bisa Diubah Teknisi

1. Assigned
2. In Progress
3. Waiting Spare Part
4. Completed

---

## 10.5 Fitur Jadwal Maintenance

### Hak Akses

1. Melihat jadwal maintenance
2. Melihat kendaraan yang harus diservis
3. Melihat detail pekerjaan
4. Mulai pekerjaan maintenance

---

## 10.6 Fitur Penggunaan Spare Part

### Hak Akses

1. Pilih spare part dari stok tersedia
2. Input jumlah digunakan
3. Hubungkan spare part dengan kendaraan
4. Hubungkan spare part dengan work order
5. Tambahkan catatan penggunaan

### Validasi

1. Tidak bisa menggunakan spare part jika stok kosong
2. Jika stok rendah, tampilkan peringatan
3. Penggunaan spare part otomatis mengurangi stok

---

## 10.7 Fitur Catatan Service

### Field Catatan Service

1. Kendaraan
2. Kilometer
3. Keluhan
4. Diagnosa
5. Tindakan perbaikan
6. Spare part diganti
7. Rekomendasi lanjutan
8. Status kendaraan setelah service
9. Nama teknisi
10. Tanggal service

---

## 10.8 Fitur Dokumentasi

### Hak Akses

1. Upload foto kerusakan
2. Upload foto proses perbaikan
3. Upload foto hasil perbaikan
4. Upload dokumen pendukung
5. Beri catatan dokumentasi

---

# 11. ROLE: SUPPLIER

## 11.1 Deskripsi Role

Supplier adalah pihak penyedia spare part yang menerima PO dari ISS, mengirim barang, dan mengunggah invoice.

## 11.2 Menu Supplier

1. Dashboard Supplier
2. Purchase Order
3. Delivery
4. Invoice
5. Produk Supplier
6. Pembayaran
7. Laporan Supplier
8. Profil Supplier

---

## 11.3 Fitur Dashboard Supplier

### Isi Fitur

1. Total PO diterima
2. PO menunggu konfirmasi
3. PO sedang diproses
4. PO sudah dikirim
5. Invoice belum dibayar
6. Invoice paid
7. Pengiriman terlambat
8. Total transaksi bulan ini

---

## 11.4 Fitur Purchase Order

### Hak Akses

1. Melihat PO dari ISS
2. Konfirmasi PO
3. Reject PO dengan alasan
4. Update estimasi pengiriman
5. Download PO
6. Upload dokumen pendukung

### Status PO Supplier

1. Received
2. Confirmed
3. Processing
4. Ready to Ship
5. Shipped
6. Delivered
7. Rejected

---

## 11.5 Fitur Delivery

### Hak Akses

1. Buat delivery dari PO
2. Input nomor surat jalan
3. Input ekspedisi
4. Input nomor resi
5. Upload surat jalan
6. Update status pengiriman

---

## 11.6 Fitur Invoice Supplier

### Hak Akses

1. Buat invoice berdasarkan PO
2. Upload invoice PDF
3. Submit invoice
4. Melihat status approval invoice
5. Melihat status pembayaran

---

## 11.7 Fitur Produk Supplier

### Hak Akses

1. Melihat produk sendiri
2. Tambah produk spare part
3. Edit harga produk
4. Update ketersediaan produk
5. Upload foto produk
6. Nonaktifkan produk

---

## 11.8 Fitur Pembayaran

### Hak Akses

1. Melihat invoice yang sudah dibayar
2. Melihat invoice belum dibayar
3. Melihat due date pembayaran
4. Download bukti pembayaran

---

# 12. ROLE: BANK / BPR

## 12.1 Deskripsi Role

Bank / BPR bertugas sebagai financial hub yang memonitor transaksi supply chain financing berbasis PO dan invoice.

## 12.2 Menu Bank / BPR

1. Dashboard Bank
2. Customer / Buyer
3. Supplier
4. PO Approved
5. Invoice Approved
6. Financing Request
7. Disbursement
8. Repayment
9. Risk Monitoring
10. Laporan Bank

---

## 12.3 Fitur Dashboard Bank

### Isi Fitur

1. Total financing request
2. Total financing approved
3. Total financing rejected
4. Total pencairan
5. Total outstanding financing
6. Total repayment diterima
7. Total repayment jatuh tempo
8. Total overdue repayment
9. Total PO sebagai underlying
10. Total invoice sebagai repayment source
11. Grafik financing bulanan
12. Grafik repayment bulanan
13. Daftar invoice jatuh tempo
14. Daftar transaksi berisiko

---

## 12.4 Fitur Customer / Buyer

### Hak Akses

1. Melihat daftar customer
2. Melihat profil customer
3. Melihat transaksi customer
4. Melihat PO customer
5. Melihat invoice customer
6. Melihat repayment customer

### Tidak Boleh

1. Mengubah data customer
2. Mengubah data kendaraan
3. Mengubah stok

---

## 12.5 Fitur Supplier

### Hak Akses

1. Melihat daftar supplier
2. Melihat supplier terverifikasi
3. Melihat invoice supplier
4. Melihat transaksi supplier
5. Melihat status pembayaran supplier

---

## 12.6 Fitur PO Approved

### Isi Fitur

Bank dapat melihat PO yang sudah disetujui sebagai underlying transaksi pembiayaan.

### Data yang Ditampilkan

1. Nomor PO
2. Tanggal PO
3. Customer
4. Supplier
5. Nilai PO
6. Status PO
7. Dokumen PO
8. Status delivery
9. Status invoice

---

## 12.7 Fitur Invoice Approved

### Isi Fitur

Bank dapat melihat invoice yang sudah disetujui untuk pembiayaan.

### Data yang Ditampilkan

1. Nomor invoice
2. Tanggal invoice
3. Customer
4. Supplier
5. Nomor PO
6. Nilai invoice
7. Due date
8. Status invoice
9. Dokumen invoice
10. Status repayment

---

## 12.8 Fitur Financing Request

### Hak Akses

1. Melihat pengajuan financing
2. Review dokumen PO
3. Review dokumen invoice
4. Review dokumen delivery
5. Approve financing
6. Reject financing
7. Beri catatan analis
8. Tentukan nilai pencairan
9. Tentukan tenor
10. Tentukan margin

### Field Review

1. Validitas PO
2. Validitas invoice
3. Validitas supplier
4. Validitas customer
5. Bukti delivery
6. Nilai pembiayaan
7. Tenor
8. Due date
9. Catatan risiko

---

## 12.9 Fitur Disbursement

### Isi Fitur

Digunakan untuk mencatat pencairan dana pembiayaan.

### Field Disbursement

1. Nomor disbursement
2. Nomor financing
3. Tanggal pencairan
4. Penerima dana
5. Bank penerima
6. Nomor rekening
7. Nominal pencairan
8. Bukti pencairan
9. Status pencairan
10. Catatan

### Status Disbursement

1. Pending
2. Approved
3. Disbursed
4. Failed
5. Cancelled

---

## 12.10 Fitur Repayment

### Isi Fitur

Digunakan untuk memonitor pembayaran kembali dari buyer/customer kepada bank.

### Field Repayment

1. Nomor repayment
2. Nomor financing
3. Nomor invoice
4. Customer
5. Due date
6. Nominal tagihan
7. Nominal dibayar
8. Sisa tagihan
9. Tanggal pembayaran
10. Status repayment
11. Bukti pembayaran

### Status Repayment

1. Waiting Payment
2. Partial Paid
3. Paid
4. Overdue
5. Closed

---

## 12.11 Fitur Risk Monitoring

### Isi Fitur

1. Invoice mendekati jatuh tempo
2. Invoice overdue
3. Financing overdue
4. Customer terlambat bayar
5. Supplier belum kirim barang
6. PO belum menjadi invoice
7. Invoice tanpa bukti delivery
8. Nilai financing melebihi limit
9. Aging repayment
10. Riwayat keterlambatan customer

---

## 12.12 Fitur Laporan Bank

### Laporan

1. Laporan financing request
2. Laporan financing approved
3. Laporan disbursement
4. Laporan repayment
5. Laporan outstanding financing
6. Laporan overdue repayment
7. Laporan PO underlying
8. Laporan invoice underlying
9. Laporan supplier financing
10. Laporan customer transaction
11. Laporan risiko transaksi

---

# 13. ROLE: AUDITOR / VIEWER

## 13.1 Deskripsi Role

Auditor / Viewer hanya memiliki hak lihat data dan laporan. Role ini tidak boleh membuat, mengubah, menghapus, atau menyetujui data.

## 13.2 Menu Auditor / Viewer

1. Dashboard View
2. Customer
3. Cabang
4. Kendaraan
5. Spare Part
6. Inventory
7. Maintenance
8. PR
9. PO
10. Invoice
11. Financing
12. Laporan
13. Audit Log

---

## 13.3 Hak Akses

### Boleh

1. Melihat data
2. Melihat detail data
3. Filter data
4. Export laporan jika diberi izin
5. Melihat audit log

### Tidak Boleh

1. Tambah data
2. Edit data
3. Hapus data
4. Approve data
5. Reject data
6. Upload file
7. Mengubah status transaksi
8. Mengubah konfigurasi

---

# 14. FLOW UTAMA SISTEM

## 14.1 Flow Inventory dan Maintenance

1. Admin cabang atau teknisi melihat kebutuhan spare part.
2. Jika kebutuhan terkait kendaraan, teknisi membuat maintenance request.
3. Sistem membuat work order.
4. Teknisi mengecek kendaraan.
5. Teknisi memilih spare part yang dibutuhkan.
6. Jika stok tersedia, spare part digunakan.
7. Stok otomatis berkurang.
8. Biaya maintenance otomatis tercatat.
9. Work order diselesaikan.
10. Riwayat maintenance kendaraan tersimpan.

---

## 14.2 Flow Request Spare Part

1. Admin cabang membuat Purchase Request.
2. PR berisi spare part, jumlah, kendaraan terkait, dan alasan kebutuhan.
3. Admin customer pusat atau Admin ISS melakukan approval.
4. Jika disetujui, PR dikonversi menjadi PO.
5. Jika ditolak, PR kembali ke pemohon dengan catatan.

---

## 14.3 Flow Purchase Order ke Supplier

1. Admin ISS membuat PO ke supplier berdasarkan PR.
2. Supplier menerima PO.
3. Supplier mengkonfirmasi PO.
4. Supplier menyiapkan barang.
5. Supplier mengirim barang.
6. Admin ISS atau Admin Cabang menerima barang.
7. Stok bertambah.
8. Supplier mengunggah invoice.
9. Finance ISS memverifikasi invoice.

---

## 14.4 Flow Invoice Customer

1. ISS mengirim barang/spare part ke customer/cabang.
2. Sistem membuat invoice customer.
3. Customer menerima invoice.
4. Customer membayar invoice sesuai due date.
5. Finance ISS memverifikasi pembayaran.
6. Status invoice menjadi paid.

---

## 14.5 Flow Supply Chain Financing

1. Customer membuat PO ke ISS.
2. ISS membuat PO ke supplier.
3. Supplier mengirim barang dan invoice.
4. Finance ISS mengajukan invoice/PO ke Bank.
5. Bank melakukan review PO dan invoice.
6. Bank approve financing.
7. Bank mencairkan dana ke supplier atau sesuai skema.
8. Customer membayar invoice ke rekening Bank pada due date.
9. Bank mencatat repayment.
10. Status financing menjadi closed.

---

# 15. STRUKTUR MENU SIDEBAR PER ROLE

## 15.1 Super Admin ISS

- Dashboard
- User Management
  - Users
  - Roles
  - Permissions
- Master Data
  - Customer
  - Cabang / Pabrik
  - Kendaraan
  - Spare Part
  - Kategori Spare Part
  - Supplier
  - Gudang
- Inventory
  - Stok Tersedia
  - Stok Masuk
  - Stok Keluar
  - Transfer Stok
  - Stock Opname
  - Kartu Stok
- Maintenance
  - Jadwal Maintenance
  - Work Order
  - History Maintenance
  - Biaya Maintenance
- Procurement
  - Purchase Request
  - Purchase Order
  - Delivery
- Finance
  - Invoice Customer
  - Invoice Supplier
  - Pembayaran
  - Aging Invoice
- Supply Chain Financing
  - Financing Request
  - Disbursement
  - Repayment
  - Risk Monitoring
- Reports
- Audit Log
- Settings

---

## 15.2 Admin Operasional ISS

- Dashboard
- Customer
- Cabang / Pabrik
- Kendaraan
- Spare Part
- Supplier
- Gudang
- Inventory
  - Stok Tersedia
  - Stok Masuk
  - Stok Keluar
  - Transfer Stok
  - Stock Opname
- Maintenance
  - Work Order
  - Jadwal Maintenance
  - History Maintenance
- Procurement
  - Purchase Request
  - Purchase Order
  - Delivery
- Reports

---

## 15.3 Finance ISS

- Dashboard Finance
- Invoice
  - Invoice Customer
  - Invoice Supplier
- Pembayaran
  - Pembayaran Customer
  - Pembayaran Supplier
- Supply Chain Financing
  - Financing Request
  - Disbursement
  - Repayment
- Aging Invoice
- Margin & Profit
- Reports Finance

---

## 15.4 Management ISS

- Executive Dashboard
- Business Performance
- Customer Performance
- Supplier Performance
- Inventory Value
- Maintenance Cost
- Financing Performance
- Risk Monitoring
- Reports

---

## 15.5 Admin Customer Pusat

- Dashboard Customer
- Cabang / Pabrik
- Kendaraan
- Maintenance
- Spare Part Usage
- Purchase Request
- Purchase Order
- Invoice
- Reports

---

## 15.6 Admin Cabang / Pabrik

- Dashboard Cabang
- Kendaraan Cabang
- Stok Cabang
- Request Spare Part
- Maintenance Request
- Work Order
- Delivery
- Reports Cabang

---

## 15.7 Teknisi / Bengkel

- Dashboard Teknisi
- Work Order Saya
- Jadwal Maintenance
- Kendaraan
- Penggunaan Spare Part
- Catatan Service
- Dokumentasi
- Riwayat Pekerjaan

---

## 15.8 Supplier

- Dashboard Supplier
- Purchase Order
- Delivery
- Invoice
- Produk Supplier
- Pembayaran
- Reports
- Profil Supplier

---

## 15.9 Bank / BPR

- Dashboard Bank
- Buyer / Customer
- Supplier
- PO Approved
- Invoice Approved
- Financing Request
- Disbursement
- Repayment
- Risk Monitoring
- Reports Bank

---

## 15.10 Auditor / Viewer

- Dashboard
- Master Data View
- Inventory View
- Maintenance View
- Procurement View
- Invoice View
- Financing View
- Reports
- Audit Log

---

# 16. DATA DUMMY AWAL YANG HARUS DIBUAT

## 16.1 Dummy Customer

| Nama Customer | Jenis Bisnis | Jumlah Cabang | Jumlah Kendaraan | Status |
|---|---|---:|---:|---|
| PT Adonai Alfa Omega / Arnon Jordan Bakery | Produsen Roti & Distribusi | 24 | 800 | Active |

---

## 16.2 Dummy Cabang

| Nama Cabang | Kota | Provinsi | Jumlah Kendaraan |
|---|---|---|---:|
| Bandung Cibaligo | Bandung | Jawa Barat | 45 |
| Bandung Batujajar | Bandung Barat | Jawa Barat | 38 |
| Tegal | Tegal | Jawa Tengah | 32 |
| Demak | Demak | Jawa Tengah | 30 |
| Kediri | Kediri | Jawa Timur | 36 |
| Banyuwangi | Banyuwangi | Jawa Timur | 28 |
| Jakarta Pusat | Jakarta | DKI Jakarta | 50 |
| Surabaya Timur | Surabaya | Jawa Timur | 42 |
| Semarang | Semarang | Jawa Tengah | 35 |
| Yogyakarta | Yogyakarta | DI Yogyakarta | 25 |

---

## 16.3 Dummy Kendaraan

| Nomor Kendaraan | Tipe | Merek / Model | Tahun | Cabang | Status |
|---|---|---|---:|---|---|
| B-9928-XF | Truck | Mitsubishi Colt Diesel | 2020 | Jakarta Pusat | Aktif |
| L-4412-AB | Van | Isuzu Elf NMR | 2021 | Surabaya Timur | Maintenance |
| D-7721-CD | Pickup | Toyota Hilux | 2019 | Bandung Cibaligo | Aktif |
| B-1155-EF | Truck | Hino Dutro | 2022 | Jakarta Pusat | Nonaktif |
| L-8899-GH | Van | Mitsubishi L300 | 2018 | Surabaya Timur | Aktif |
| D-2201-KL | Box | Daihatsu Grandmax Box | 2021 | Bandung Batujajar | Aktif |
| E-3302-MN | Box | Suzuki Carry Box | 2020 | Tegal | Aktif |
| H-5521-OP | Truck | Mitsubishi Fuso | 2019 | Demak | Maintenance |

---

## 16.4 Dummy Spare Part

| Kode | Nama | Kategori | Merek | Harga | Stok |
|---|---|---|---|---:|---:|
| FO-001 | Filter Oli Toyota Avanza | Filter Oli | Denso | 85000 | 45 |
| KR-012 | Kampas Rem Depan Set | Kampas Rem | Brembo | 450000 | 3 |
| AK-005 | Aki 12V 60Ah | Aki / Battery | GS Astra | 1200000 | 0 |
| BN-008 | Ban 205/65R16 | Ban Kendaraan Niaga | Bridgestone | 950000 | 24 |
| OM-003 | Oli Mesin 10W-40 4L | Oli Mesin | Shell | 320000 | 120 |
| CK-002 | Clutch Kit Isuzu Elf | Clutch Kit | Exedy | 2800000 | 2 |
| SA-007 | Shock Absorber Belakang | Shock Absorber | Kayaba | 650000 | 8 |
| FU-004 | Filter Udara Mitsubishi L300 | Filter Udara | Sakura | 125000 | 0 |
| FS-009 | Filter Solar Hino Dutro | Filter Solar | Sakura | 95000 | 15 |
| KM-010 | Gasket Head Cylinder | Komponen Mesin | NOK | 380000 | 4 |

---

## 16.5 Dummy Supplier

| Nama Supplier | Kategori Produk | Lead Time | Status |
|---|---|---:|---|
| PT Dirgaputra Ekapratama | Kampas Rem, Clutch, Ban, Accu | 3 Hari | Verified |
| Sakura Parts Distributor | Filter Oli, Filter Udara, Filter Solar | 2 Hari | Verified |
| GS Astra Partner | Aki / Battery | 4 Hari | Verified |
| Shell Lubricant Distributor | Oli Mesin & Pelumas | 2 Hari | Verified |
| Kayaba Spare Part Center | Shock Absorber & Suspensi | 5 Hari | Verified |

---

## 16.6 Dummy Work Order

| Nomor WO | Kendaraan | Cabang | Jenis Pekerjaan | Status |
|---|---|---|---|---|
| WO-2026-0001 | L-4412-AB | Surabaya Timur | Corrective Maintenance | In Progress |
| WO-2026-0002 | H-5521-OP | Demak | Preventive Maintenance | Assigned |
| WO-2026-0003 | B-9928-XF | Jakarta Pusat | Routine Service | Completed |

---

## 16.7 Dummy Purchase Request

| Nomor PR | Cabang | Item | Jumlah | Status |
|---|---|---|---:|---|
| PR-2026-0001 | Surabaya Timur | Kampas Rem Depan Set | 4 | Approved |
| PR-2026-0002 | Bandung Cibaligo | Filter Oli | 20 | Submitted |
| PR-2026-0003 | Demak | Aki 12V 60Ah | 5 | Draft |

---

## 16.8 Dummy Purchase Order

| Nomor PO | Supplier | Total | Status |
|---|---|---:|---|
| PO-2026-0001 | PT Dirgaputra Ekapratama | 15000000 | Sent to Supplier |
| PO-2026-0002 | Sakura Parts Distributor | 8500000 | Confirmed |
| PO-2026-0003 | GS Astra Partner | 12000000 | Delivered |

---

## 16.9 Dummy Invoice

| Nomor Invoice | Jenis | Pihak | Total | Due Date | Status |
|---|---|---|---:|---|---|
| INV-2026-0001 | Customer | Arnon Jordan Bakery | 25000000 | 2026-04-30 | Waiting Payment |
| INV-2026-0002 | Supplier | PT Dirgaputra Ekapratama | 15000000 | 2026-04-20 | Approved |
| INV-2026-0003 | Customer | Arnon Jordan Bakery | 18000000 | 2026-04-25 | Paid |

---

## 16.10 Dummy Financing

| Nomor Financing | Invoice | Nilai | Tenor | Status |
|---|---|---:|---:|---|
| FIN-2026-0001 | INV-2026-0001 | 25000000 | 14 Hari | Submitted |
| FIN-2026-0002 | INV-2026-0002 | 15000000 | 14 Hari | Approved |
| FIN-2026-0003 | INV-2026-0003 | 18000000 | 14 Hari | Closed |

---

# 17. REQUIREMENT TEKNIS UNTUK TRAE AI

## 17.1 Stack yang Digunakan

Frontend:
- Next.js
- React
- TypeScript
- Tailwind CSS
- Shadcn/UI
- TanStack Table
- Recharts untuk grafik
- React Hook Form
- Zod Validation

Backend:
- Node.js
- Express.js
- TypeScript
- Prisma ORM

Database:
- MySQL

Authentication:
- JWT Authentication
- Role Based Access Control

File Upload:
- Local storage untuk development
- Bisa dikembangkan ke S3-compatible storage

---

## 17.2 Prinsip UI

1. Tampilan profesional enterprise dashboard.
2. Gunakan sidebar berdasarkan role.
3. Gunakan tema dark mode modern.
4. Gunakan card dashboard.
5. Gunakan tabel dengan search, filter, pagination, sorting.
6. Gunakan badge warna untuk status.
7. Gunakan modal form untuk tambah/edit data.
8. Gunakan detail page untuk data penting seperti kendaraan, PO, invoice, dan financing.
9. Gunakan chart untuk dashboard.
10. Semua halaman harus responsive.

---

## 17.3 Komponen UI yang Dibutuhkan

1. AppLayout
2. Sidebar
3. Topbar
4. DashboardCard
5. DataTable
6. StatusBadge
7. SearchInput
8. FilterDropdown
9. DateRangePicker
10. FormModal
11. ConfirmDialog
12. DetailPageHeader
13. UploadField
14. ChartCard
15. NotificationDropdown
16. RoleGuard
17. PermissionGuard
18. Breadcrumb
19. Pagination
20. EmptyState

---

## 17.4 API Endpoint Utama

### Auth

- POST /api/auth/login
- POST /api/auth/register
- POST /api/auth/logout
- GET /api/auth/me

### Users

- GET /api/users
- POST /api/users
- GET /api/users/:id
- PUT /api/users/:id
- DELETE /api/users/:id
- PUT /api/users/:id/status
- PUT /api/users/:id/reset-password

### Roles

- GET /api/roles
- POST /api/roles
- PUT /api/roles/:id
- DELETE /api/roles/:id
- PUT /api/roles/:id/permissions

### Customers

- GET /api/customers
- POST /api/customers
- GET /api/customers/:id
- PUT /api/customers/:id
- DELETE /api/customers/:id

### Branches

- GET /api/branches
- POST /api/branches
- GET /api/branches/:id
- PUT /api/branches/:id
- DELETE /api/branches/:id

### Vehicles

- GET /api/vehicles
- POST /api/vehicles
- GET /api/vehicles/:id
- PUT /api/vehicles/:id
- DELETE /api/vehicles/:id
- GET /api/vehicles/:id/maintenance-history
- GET /api/vehicles/:id/part-usage

### Spare Parts

- GET /api/spare-parts
- POST /api/spare-parts
- GET /api/spare-parts/:id
- PUT /api/spare-parts/:id
- DELETE /api/spare-parts/:id
- GET /api/spare-parts/low-stock
- GET /api/spare-parts/out-of-stock

### Suppliers

- GET /api/suppliers
- POST /api/suppliers
- GET /api/suppliers/:id
- PUT /api/suppliers/:id
- DELETE /api/suppliers/:id

### Warehouses

- GET /api/warehouses
- POST /api/warehouses
- GET /api/warehouses/:id
- PUT /api/warehouses/:id
- DELETE /api/warehouses/:id

### Inventory

- GET /api/inventory
- POST /api/inventory/stock-in
- POST /api/inventory/stock-out
- POST /api/inventory/transfer
- POST /api/inventory/stock-opname
- GET /api/inventory/mutations
- GET /api/inventory/card/:sparePartId

### Maintenance

- GET /api/maintenance/work-orders
- POST /api/maintenance/work-orders
- GET /api/maintenance/work-orders/:id
- PUT /api/maintenance/work-orders/:id
- PUT /api/maintenance/work-orders/:id/status
- POST /api/maintenance/work-orders/:id/parts
- POST /api/maintenance/work-orders/:id/photos

### Purchase Request

- GET /api/purchase-requests
- POST /api/purchase-requests
- GET /api/purchase-requests/:id
- PUT /api/purchase-requests/:id
- PUT /api/purchase-requests/:id/submit
- PUT /api/purchase-requests/:id/approve
- PUT /api/purchase-requests/:id/reject
- POST /api/purchase-requests/:id/convert-to-po

### Purchase Order

- GET /api/purchase-orders
- POST /api/purchase-orders
- GET /api/purchase-orders/:id
- PUT /api/purchase-orders/:id
- PUT /api/purchase-orders/:id/approve
- PUT /api/purchase-orders/:id/status
- POST /api/purchase-orders/:id/convert-to-invoice

### Delivery

- GET /api/deliveries
- POST /api/deliveries
- GET /api/deliveries/:id
- PUT /api/deliveries/:id
- PUT /api/deliveries/:id/status
- POST /api/deliveries/:id/receive

### Invoice

- GET /api/invoices
- POST /api/invoices
- GET /api/invoices/:id
- PUT /api/invoices/:id
- PUT /api/invoices/:id/approve
- PUT /api/invoices/:id/status
- POST /api/invoices/:id/submit-financing

### Payments

- GET /api/payments
- POST /api/payments
- GET /api/payments/:id
- PUT /api/payments/:id/verify

### Financing

- GET /api/financing
- POST /api/financing
- GET /api/financing/:id
- PUT /api/financing/:id/review
- PUT /api/financing/:id/approve
- PUT /api/financing/:id/reject
- POST /api/financing/:id/disbursement
- POST /api/financing/:id/repayment

### Reports

- GET /api/reports/inventory
- GET /api/reports/maintenance
- GET /api/reports/purchase-requests
- GET /api/reports/purchase-orders
- GET /api/reports/invoices
- GET /api/reports/payments
- GET /api/reports/financing
- GET /api/reports/customer-performance
- GET /api/reports/supplier-performance

---

# 18. CATATAN IMPLEMENTASI

## 18.1 Prioritas MVP

Fase pertama harus fokus pada fitur berikut:

1. Login dan role based access
2. Dashboard
3. Master customer
4. Master cabang
5. Master kendaraan
6. Master spare part
7. Master supplier
8. Inventory stok masuk dan stok keluar
9. Maintenance work order
10. Purchase request
11. Purchase order
12. Invoice
13. Financing dashboard sederhana
14. Laporan dasar

---

## 18.2 Fase Pengembangan Lanjutan

Fase kedua:

1. Delivery tracking
2. Stock opname
3. Transfer stok antar cabang
4. Aging invoice
5. Repayment monitoring
6. Supplier portal
7. Bank portal
8. Upload dokumen
9. Export PDF/Excel
10. Audit log

Fase ketiga:

1. Mobile responsive teknisi
2. QR code spare part
3. Barcode scan
4. Preventive maintenance otomatis berdasarkan kilometer
5. Notifikasi WhatsApp/email
6. Advanced analytics
7. Multi-customer SaaS
8. Marketplace spare part
9. Integrasi payment gateway / virtual account
10. Integrasi bank API

---

# 19. OUTPUT YANG HARUS DIBUAT OLEH TRAE AI

Trae AI harus membuat aplikasi dengan:

1. Struktur project frontend Next.js.
2. Struktur project backend Node.js Express.
3. Database schema Prisma untuk MySQL.
4. Seed data dummy sesuai dokumen ini.
5. Login multi-role.
6. Sidebar dinamis berdasarkan role.
7. CRUD untuk semua master data.
8. Dashboard sesuai role.
9. Tabel data dengan search, filter, pagination.
10. Form tambah/edit data.
11. Status badge untuk setiap transaksi.
12. Flow PR ke PO.
13. Flow PO ke invoice.
14. Flow invoice ke financing.
15. Flow maintenance yang mengurangi stok spare part.
16. Laporan dasar.
17. Dokumentasi cara install dan menjalankan aplikasi.

---

# 20. NAMA APLIKASI SEMENTARA

Gunakan nama aplikasi:

FleetPart SCM

Dengan subtitle:

Fleet Spare Part, Maintenance & Supply Chain Financing Platform

Alternatif nama:
- SpareChain
- FleetCare SCM
- ISS Fleet Supply Platform
- Fleet Maintenance & Spare Part System
