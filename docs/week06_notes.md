# Buổi 6 - Docker, Testing, CI

## Môi trường
- OS: Windows 11
- Docker version: 29.9.2
- Python / Node version: Python 3.14.7 (local), 3.12 (CI) / Node v26.13.0 (local), 22.12.0 (CI)

## Kết quả local
- pytest backend/tests -q: 2 passed (cũng pass trong venv sạch cài từ requirements-dev.txt)
- npm test: 9 passed (frontend/tests/api.test.mjs, mock fetch)
- npm run build: thành công (31 modules, JS 150 kB / gzip 49 kB)
- docker compose up --build: backend healthy, frontend Up; 8080 trả 200

## Một luồng tích hợp đã kiểm tra
- Request: GET http://127.0.0.1:8080/api/courses và /api/sections (qua Nginx -> FastAPI)
- HTTP status: 200; GET /api/students/99999999/enrollments -> 404
- SQL xác nhận: (chưa thực hiện luồng đăng ký/hủy + đối chiếu SQL - cần làm tay)

## Debug / AI
- Lỗi gặp phải:
  1. /api/courses qua Nginx trả 404: proxy_pass dùng biến nên không bỏ tiền tố /api/ -> thêm rewrite.
  2. Bundle gọi thẳng 127.0.0.1:8000: image build thiếu VITE_API_BASE_URL=/api -> thêm ARG/ENV + build args.
  3. CI sẽ đỏ vì test dùng TestClient cần httpx2; đổi sang app.openapi() như tài liệu.
  4. requirements.txt ghi psycopg nhưng database.py dùng pg8000 -> container crash ModuleNotFoundError.
- Bằng chứng đã xem: docker compose logs backend, curl qua 8080, venv sạch mô phỏng CI.
- Nếu dùng AI: gợi ý đã dùng và xác minh bằng chạy lại lệnh tương đương local (pytest, npm test/build, docker compose up).

## Pull Request / CI
- PR: (chưa tạo)
- Reviewer: (chưa có)
- CI run: (chưa chạy)
