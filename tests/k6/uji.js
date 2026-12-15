// tests/k6/uji.js (P10 slide 25): kriteria lulus Tabel 1 = thresholds
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 10, duration: "1m",
  thresholds: {
    http_req_duration: ["p(95)<1000"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  const r = http.get(__ENV.URL + "/");
  check(r, { "status 200": (x) => x.status === 200 });
  sleep(1);
}