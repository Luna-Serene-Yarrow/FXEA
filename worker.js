/* FXEA Worker
 * 1. 静态资源：其余路径交给 env.ASSETS 处理
 * 2. /submit：接收联系表单 POST，打印日志后 303 跳转到对应语言的感谢页
 */
const BASE = "https://fxea.i2205604638.workers.dev";
const FALLBACK_NEXT = "/thank-you.html";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/submit") {
      if (request.method === "GET") {
        return new Response("FXEA form endpoint is running", {
          status: 200,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      if (request.method !== "POST") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { allow: "GET, POST" },
        });
      }

      const form = await request.formData();
      const data = Object.fromEntries(form.entries());
      console.log("New demo request:", JSON.stringify(data));

      // 只接受站内相对路径（/ 开头且不是 // 开头），否则回落到默认感谢页
      const raw = String(form.get("_next") || FALLBACK_NEXT);
      const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : FALLBACK_NEXT;

      return Response.redirect(new URL(next, BASE).toString(), 303);
    }

    return env.ASSETS.fetch(request);
  },
};
