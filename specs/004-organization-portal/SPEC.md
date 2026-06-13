# Spec 004 - Organization Portal

Trang thai: DRAFT / FUTURE. Chua duoc phe duyet de implement.

## Goal

Cho phep cac don vi da duoc phe duyet (khoa, vien, CLB, Doan, lien chi hoi, hoi sinh vien, hoac don vi khac) tu tao va quan ly ban nhap hoat dong cua chinh minh, sau do gui cho admin he thong review/publish.

Muc tieu san pham la giam tai cho admin tong hop thu cong sau khi public discovery loop da on dinh. Phase 4 khong thay the vai tro admin trong viec kiem soat chat luong noi dung public.

## Users

- System admin: quan ly tat ca hoat dong, phe duyet/gop y/gioi han quyen to chuc.
- Organizer / organization admin: tao, sua, gui review hoat dong cua don vi minh.
- Public visitor / student: chi xem hoat dong da `published`; khong thay ban nhap noi bo.

## User Stories

- La organizer, toi muon tao ban nhap hoat dong cho don vi minh, de khong phai gui thong tin thu cong qua admin.
- La organizer, toi muon sua ban nhap chua duyet, de cap nhat thoi gian, dia diem, link dang ky, source link.
- La organizer, toi muon gui ban nhap sang trang thai `pending`, de admin co the review.
- La admin, toi muon approve hoat dong hop le, de no xuat hien tren bang tin public.
- La admin, toi muon reject/tra ve ban nhap can sua, de noi dung public khong sai hoac thieu nguon.

## In Scope

- Organization dashboard rieng cho organizer.
- Create/edit own organization activity drafts.
- Submit for review (`pending`).
- Admin approve/publish or reject/return to draft.
- Basic organization profile view/edit for safe public metadata if approved later.
- RLS: organizer chi thao tac activity co `organization_id = profiles.organization_id`; admin full scope.
- Public feed van chi doc `published`.

## Non-Goals

- Khong QR/check-in.
- Khong diem danh chinh thuc.
- Khong quan ly danh sach tham gia, capacity, waitlist, export.
- Khong tinh diem ren luyen chinh thuc.
- Khong evidence review mo rong ngoai Phase 7 scope nho.
- Khong crawler/Facebook scraping/Facebook API.
- Khong auto-publish.
- Khong self-register organizer/admin tu public form.
- Khong complex multi-level approval tree.

## Open Product Decisions

- Ten role cuoi cung: tiep tuc dung `organizer` hay them `organization_admin`.
- Reject model: dung `draft` + private note, hay them status `rejected`.
- Sau khi activity da published, organizer duoc sua truc tiep hay phai gui pending lai.
- Organization profile fields nao duoc public va ai duoc sua.
- Organizer co duoc dung assisted import hay chi admin dung.
- Quy trinh assign organizer account trong Supabase/manual admin.

## Implementation Boundary

Do not implement until the open decisions above are closed and this spec moves from `DRAFT / FUTURE` to an approved active state.
