# UI States - Registration & Participation Evidence

Trạng thái: IMPLEMENTATION-COMPLETE at approved scope.

## Activity Detail (cập nhật)

- Anon: nút "Đăng ký" hiển thị nhưng bấm vào chuyển tới login, hoặc nút disabled kèm chú thích cần đăng nhập.
- Student chưa đăng ký + còn hạn: nút "Đăng ký".
- Student đã đăng ký (`registered`): hiển thị badge "Đã đăng ký" + nút "Hủy đăng ký" + nút "Đánh dấu đã tham gia".
- Student đã hủy (`cancelled`) + activity vẫn published và còn hạn: hiển thị badge "Đã hủy" + nút "Đăng ký lại".
- Student đã hủy (`cancelled`) + activity hết hạn hoặc không còn published: hiển thị badge "Đã hủy", không cho đăng ký lại.
- Student đã đánh dấu `attended`: badge "Đã tham gia (cá nhân)", ẩn nút hủy.
- Hết hạn đăng ký: nút disabled, hiển thị "Đã đóng đăng ký".
- Activity chưa published: không hiển thị khối đăng ký.

## Khu vực minh chứng (trên detail hoặc tab riêng)

- Chỉ hiện khi student đã đăng nhập và activity published; không yêu cầu student đã đăng ký trước.
- Copy luôn nói đây là "minh chứng cá nhân để tự lưu/đối chiếu", không nói "đã xác nhận", "đã duyệt", hoặc "điểm danh chính thức".
- Empty: "Chưa có minh chứng cá nhân" + nút upload.
- Có minh chứng: danh sách file (tên, loại, kích thước, ngày upload), nút xem (signed URL), nút xóa.
- Upload: chọn file, validate client-side (loại, kích thước), hiển thị lỗi nếu sai.
- Vượt giới hạn: "Đã đạt tối đa 3 file cho hoạt động này" hoặc "Bạn đã dùng hết 100MB dung lượng minh chứng".
- Đang upload: progress indicator hoặc spinner.
- Upload thành công: thêm file vào danh sách, toast nhẹ.
- Upload lỗi: thông báo rõ (file quá lớn, sai loại, hết quota, lỗi mạng).

## Route /registrations (sinh viên)

- Loading: skeleton danh sách.
- Empty: "Bạn chưa đăng ký hoạt động nào" + link tới feed.
- Có dữ liệu: mỗi item gồm tiêu đề, tổ chức, thời gian, trạng thái (Đã đăng ký / Đã hủy / Đã tham gia), link detail, số minh chứng đã upload.
- Permission: anon được chuyển tới login.

## Nguyên tắc

- Mobile-first, tái dùng design system hiện có.
- Không animation thừa.
- Lỗi luôn rõ ràng, không rơi về localStorage trong production.
- Minh chứng là khu vực riêng tư của sinh viên; không ghi nhận "admin đã xem" hoặc "đã duyệt".
- Minh chứng cá nhân không xác nhận việc tham gia chính thức và không thay thế điểm danh/training-point của trường.
