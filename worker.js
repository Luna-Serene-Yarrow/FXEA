/* FXEA Worker
 * 1. 静态资源：其余路径交给 env.ASSETS 处理
 * 2. /submit：接收联系表单 POST，打印日志后 303 跳转到对应语言的感谢页
 */
const BASE = "https://fxea.i2205604638.workers.dev";
const FALLBACK_NEXT = "/thank-you.html";

function text(body, status, extraHeaders) {
  return new Response(body, {
    status: status || 200,
    headers: Object.assign(
      { "content-type": "text/plain; charset=utf-8" },
      extraHeaders || {}
    ),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/submit") {
      if (request.method === "GET") {
        return text("FXEA form endpoint is running");
      }

      if (request.method !== "POST") {
        return text("Method Not Allowed", 405, { allow: "GET, POST" });
      }

      try {
        const form = await request.formData();
        const data = Object.fromEntries(form.entries());
        console.log("New demo request:", JSON.stringify(data));

        // 只接受站内相对路径（/ 开头且不是 // 开头），否则回落到默认感谢页
        const raw = String(form.get("_next") || FALLBACK_NEXT);
        const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : FALLBACK_NEXT;

        return Response.redirect(new URL(next, BASE).toString(), 303);
      } catch (err) {
        console.error(
          "submit failed:",
          err && err.stack ? err.stack : String(err)
        );
        return text(
          "Sorry, we could not process your request. Please email sales@fxea.example instead.",
          500
        );
      }
    }

    // 绑定缺失时给出可读错误，而不是模糊的 1101
    if (!env || !env.ASSETS) {
      console.error("ASSETS binding is missing on this deployment");
      return text(
        "FXEA: static asset binding (ASSETS) is not configured for this Worker.",
        500
      );
    }

    return env.ASSETS.fetch(request);
  },
};
