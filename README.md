# VEX GO Sim
Chạy: `python3 -m http.server 8000` trong thư mục này rồi mở http://localhost:8000 (cần internet cho CDN).
- index.html: simulator (lập trình khối + sân 3D)
- assembler.html + parts.vexlib: xưởng lắp ráp (nhập STEP, hít khớp, lưu dự án, xuất GLB/STL). Thư viện 75 linh kiện tự nạp lần đầu.
- data/parts-roles-guess.json: vai trò linh kiện đoán theo ảnh, cần xác nhận
