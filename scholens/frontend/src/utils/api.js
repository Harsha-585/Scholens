import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 120000, // 2 minutes for AI analysis
});

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

export async function submitReview({ text, domain, venue, dimensions, paperTitle }) {
  const res = await api.post("/review", { text, domain, venue, dimensions, paperTitle });
  return res.data;
}

export async function fetchHistory() {
  const res = await api.get("/history");
  return res.data;
}

export async function fetchReview(id) {
  const res = await api.get(`/history/${id}`);
  return res.data;
}

export async function deleteReview(id) {
  const res = await api.delete(`/history/${id}`);
  return res.data;
}

export async function clearHistory() {
  const res = await api.delete("/history");
  return res.data;
}

export async function checkHealth() {
  const res = await api.get("/health");
  return res.data;
}
