import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/api.js";

const realFetch = globalThis.fetch;
test.afterEach(() => {
  globalThis.fetch = realFetch;
});

function mockFetch(status, body) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return {
      status,
      ok: status >= 200 && status < 300,
      text: async () => (body === undefined ? "" : body),
    };
  };
  return calls;
}

test("GET trả về JSON đã parse", async () => {
  const calls = mockFetch(200, JSON.stringify([{ id: 1 }]));
  const data = await api("/courses");
  assert.deepEqual(data, [{ id: 1 }]);
  assert.match(calls[0].url, /\/courses$/);
  assert.equal(calls[0].options.method, "GET");
});

test("POST gửi JSON body và header Content-Type", async () => {
  const calls = mockFetch(201, JSON.stringify({ ok: true }));
  await api("/enrollments", { method: "POST", body: { student_id: 1 } });
  assert.equal(calls[0].options.body, JSON.stringify({ student_id: 1 }));
  assert.equal(calls[0].options.headers["Content-Type"], "application/json");
});

test("DELETE 204 trả null, không đọc JSON", async () => {
  mockFetch(204);
  const data = await api("/enrollments/1/2", { method: "DELETE" });
  assert.equal(data, null);
});

test("404 trả lỗi có status và detail", async () => {
  mockFetch(404, JSON.stringify({ detail: "Sinh viên không tồn tại" }));
  await assert.rejects(api("/students/9/enrollments"), (err) => {
    assert.equal(err.status, 404);
    assert.match(err.message, /Sinh viên không tồn tại/);
    return true;
  });
});

test("409 hết chỗ giữ nguyên status 409", async () => {
  mockFetch(409, JSON.stringify({ detail: "Lớp đã hết chỗ" }));
  await assert.rejects(
    api("/enrollments", { method: "POST", body: {} }),
    (err) => err.status === 409 && /hết chỗ/.test(err.message)
  );
});

test("422 gộp các msg của detail dạng mảng", async () => {
  mockFetch(
    422,
    JSON.stringify({ detail: [{ msg: "field required" }, { msg: "invalid" }] })
  );
  await assert.rejects(api("/enrollments", { method: "POST", body: {} }), (err) => {
    assert.equal(err.status, 422);
    assert.match(err.message, /field required; invalid/);
    return true;
  });
});

test("phản hồi không phải JSON báo lỗi rõ ràng", async () => {
  mockFetch(200, "<html>oops</html>");
  await assert.rejects(api("/courses"), /không phải JSON/);
});

test("lỗi mạng trả thông báo thân thiện", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };
  await assert.rejects(api("/courses"), /Không nhận được phản hồi API/);
});

test("AbortError được ném lại nguyên vẹn", async () => {
  globalThis.fetch = async () => {
    const e = new Error("aborted");
    e.name = "AbortError";
    throw e;
  };
  await assert.rejects(api("/courses"), (err) => err.name === "AbortError");
});
