const BASE = "/api";

export async function api(path, { method = "GET", body, token } = {}) {
    const headers = {};
    let payload;

    if (body instanceof FormData) {
        payload = body; // file upload: the browser sets the multipart header itself
    } else if (body) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const err = new Error(data.message || "Something went wrong");
        err.status = res.status;
        throw err;
    }
    return data;
}