const CivicFixAPI = (() => {

    const BASE_URL = "/api";

    async function request(path, options = {}) {

        const method = (options.method || "GET").toUpperCase();

        const headers = new Headers(options.headers || {});

        let body = options.body;

        if (body != null &&
            !(body instanceof FormData) &&
            typeof body !== "string") {

            headers.set("Content-Type", "application/json");
            body = JSON.stringify(body);
        }

        if (!["GET", "HEAD", "OPTIONS"].includes(method)) {

            const csrfResponse = await fetch(
                `${BASE_URL}/auth/csrf`,
                { credentials: "same-origin", cache: "no-store" }
            );

            if (!csrfResponse.ok) {
                throw new Error("Unable to establish a secure session.");
            }

            const csrf = await csrfResponse.json();

            headers.set(csrf.headerName, csrf.token);
        }

        const response = await fetch(`${BASE_URL}${path}`, {
            ...options,
            method,
            headers,
            body,
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 204) {
            return null;
        }

        const contentType =
            response.headers.get("content-type") || "";

        const result = contentType.includes("json")
            ? await response.json()
            : await response.text();

        if (!response.ok || result?.success === false) {

            const fallback = {
                400: "Please check the submitted information.",
                401: "Authentication failed or session expired.",
                403: "You do not have permission for this action.",
                404: "Requested resource was not found.",
                409: "This record already exists."
            };

            const error = new Error(
                result?.message ||
                result?.detail ||
                fallback[response.status] ||
                "Request failed. Please try again."
            );

            error.status = response.status;
            throw error;
        }

        return result;
    }

    return {
        request,

        get: path => request(path),

        post: (path, body) =>
            request(path, { method: "POST", body }),

        put: (path, body) =>
            request(path, { method: "PUT", body }),

        patch: (path, body) =>
            request(path, { method: "PATCH", body }),

        delete: path =>
            request(path, { method: "DELETE" }),

        login: (email, password) =>
            request("/auth/login", {
                method: "POST",
                body: { email, password }
            }),

        register: data =>
            request("/auth/register", {
                method: "POST",
                body: data
            }),

        me: () => request("/auth/me"),

        logout: () =>
            request("/auth/logout", { method: "POST" })
    };

})();

window.CivicFixAPI = CivicFixAPI;