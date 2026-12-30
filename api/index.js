function sendJson(response, status, message) {
    response.statusCode = status;
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    response.end(JSON.stringify({ error: message }));
}

function getBackendOrigin() {
    const configuredOrigin = process.env.NOVA_HIVE_API_ORIGIN;
    if (!configuredOrigin) {
        return null;
    }

    try {
        const parsedOrigin = new URL(configuredOrigin);
        const isHttp = parsedOrigin.protocol === "http:" || parsedOrigin.protocol === "https:";
        const isOriginOnly = parsedOrigin.pathname === "/" && !parsedOrigin.search && !parsedOrigin.hash;
        const hasNoCredentials = !parsedOrigin.username && !parsedOrigin.password;
        const allowsInsecureProduction = process.env.VERCEL_ENV !== "production" || parsedOrigin.protocol === "https:";
        if (isHttp && isOriginOnly && hasNoCredentials && allowsInsecureProduction) {
            return parsedOrigin.origin;
        }
    } catch (error) {
        console.error("Invalid NOVA_HIVE_API_ORIGIN configuration.");
    }

    return null;
}

async function readRawBody(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buffer.length;
        if (size > 1024 * 1024) {
            const error = new Error("Request body is too large.");
            error.statusCode = 413;
            throw error;
        }
        chunks.push(buffer);
    }
    return Buffer.concat(chunks);
}

module.exports = async function handler(request, response) {
    const backendOrigin = getBackendOrigin();
    if (!backendOrigin) {
        sendJson(response, 503, "The backend API is not configured.");
        return;
    }

    const rawPath = request.query.path;
    const pathSegments = Array.isArray(rawPath) ? rawPath : typeof rawPath === "string" ? rawPath.split("/") : [];
    if (!pathSegments.length || pathSegments.some((segment) => !/^[A-Za-z0-9_-]+$/.test(segment))) {
        sendJson(response, 404, "API route not found.");
        return;
    }

    const incomingUrl = new URL(request.url, "https://vercel.invalid");
    const upstreamUrl = new URL(`/api/${pathSegments.map(encodeURIComponent).join("/")}`, backendOrigin);
    incomingUrl.searchParams.delete("path");
    upstreamUrl.search = incomingUrl.searchParams.toString();

    const forwardedHeaders = new Headers();
    for (const name of [
        "accept",
        "content-type",
        "cookie",
        "origin",
        "user-agent",
        "x-forwarded-for",
        "x-paystack-signature"
    ]) {
        const value = request.headers[name];
        if (typeof value === "string") {
            forwardedHeaders.set(name, value);
        }
    }
    forwardedHeaders.set("x-forwarded-host", request.headers["x-forwarded-host"] || request.headers.host || "");
    forwardedHeaders.set("x-forwarded-proto", request.headers["x-forwarded-proto"] || "https");

    try {
        const body = request.method !== "GET" && request.method !== "HEAD"
            ? await readRawBody(request)
            : undefined;
        const upstream = await fetch(upstreamUrl, {
            method: request.method,
            headers: forwardedHeaders,
            body,
            redirect: "manual"
        });
        response.statusCode = upstream.status;
        for (const name of ["cache-control", "content-type", "location", "retry-after"]) {
            const value = upstream.headers.get(name);
            if (value) {
                response.setHeader(name, value);
            }
        }
        const cookies = typeof upstream.headers.getSetCookie === "function"
            ? upstream.headers.getSetCookie()
            : [upstream.headers.get("set-cookie")].filter(Boolean);
        if (cookies.length) {
            response.setHeader("Set-Cookie", cookies);
        }
        response.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (error) {
        if (error.statusCode === 413) {
            sendJson(response, 413, error.message);
            return;
        }
        console.error("NovaHive API proxy request failed:", error);
        sendJson(response, 502, "The backend API is temporarily unavailable.");
    }
};

module.exports.config = { api: { bodyParser: false } };
