/* FXEA Worker
 * 1. 静态资源：其余路径交给 env.ASSETS 处理
 * 2. /submit：接收联系表单 POST，打印日志后 303 跳转到对应语言的感谢页
 */
const BASE = "https://fxea.dpdns.org";
const FALLBACK_NEXT = "/thank-you.html";

// 落库：写入 D1 的 demo_requests 表；绑定缺失或失败时只记录日志，不影响用户跳转
async function saveToD1(env, row) {
  if (!env || !env.DB) {
    console.error("D1 binding (DB) is missing");
    return false;
  }
  try {
    await env.DB.prepare(
      "INSERT INTO demo_requests (company, name, email, interest, message, page, country, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        row.company,
        row.name,
        row.email,
        row.interest,
        row.message,
        row.page,
        row.country,
        row.user_agent
      )
      .run();
    return true;
  } catch (err) {
    console.error("D1 insert failed:", err && err.stack ? err.stack : String(err));
    return false;
  }
}

// 表单下拉项的中文名，用于邮件正文
function interestLabel(value) {
  const map = {
    crm: "经纪商 CRM",
    bridge: "流动性桥接",
    both: "CRM + 桥接（完整方案）",
    other: "其他 / 定制需求",
  };
  return map[value] || (value || "-");
}

// 邮件提醒：通过 Resend API 发到管理员邮箱
// 需要变量 RESEND_API_KEY（Secret）与 NOTIFY_TO（收件邮箱），缺任一项则跳过发信
async function notifyByEmail(env, row, saved) {
  const key = env && env.RESEND_API_KEY;
  const to = env && env.NOTIFY_TO;

  if (!key) {
    console.error("RESEND_API_KEY is missing, email notification skipped");
    return false;
  }
  if (!to) {
    console.error("NOTIFY_TO is missing, email notification skipped");
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: "Bearer " + key,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        // 未验证自有域名时，Resend 只允许向账号邮箱发送，发件人固定为 onboarding@resend.dev
        from: (env.NOTIFY_FROM || "FXEA Website") + " <onboarding@resend.dev>",
        to: [to],
        subject: "新演示申请 - " + (row.company || row.email || "未知"),
        text: [
          "公司 / 经纪商：" + (row.company || "-"),
          "联系人：" + (row.name || "-"),
          "工作邮箱：" + (row.email || "-"),
          "感兴趣：" + interestLabel(row.interest),
          "",
          "需求描述：",
          row.message || "（未填写）",
          "",
          "来源页面：" + (row.page || "-"),
          "访问地区：" + (row.country || "-"),
          "已存入数据库：" + (saved ? "是" : "否（请查看 Worker 日志）"),
        ].join("\n"),
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      console.error("resend failed:", res.status, detail.slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error("email send failed:", err && err.stack ? err.stack : String(err));
    return false;
  }
}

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

    if (url.pathname === "/healthz") {
      // 运行时自检：确认 ASSETS 绑定是否真的注入成功
      const assetsOk = !!(env && env.ASSETS && typeof env.ASSETS.fetch === "function");
      return new Response(
        JSON.stringify({
          ok: true,
          assets: assetsOk,
          db: !!(env && env.DB),
          email: !!(env && env.RESEND_API_KEY),
          notify_to: !!(env && env.NOTIFY_TO),
          method: request.method,
        }),
        { headers: { "content-type": "application/json; charset=utf-8" } }
      );
    }

    if (url.pathname === "/mail-test") {
      // 临时诊断接口：直接返回 Resend 的原始响应，调试完成后可删除
      const key = env && env.RESEND_API_KEY;
      const to = env && env.NOTIFY_TO;
      if (!key || !to) {
        return new Response(
          JSON.stringify({ ok: false, reason: "missing variable", has_key: !!key, has_to: !!to }),
          { status: 500, headers: { "content-type": "application/json; charset=utf-8" } }
        );
      }
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: "Bearer " + key, "content-type": "application/json" },
          body: JSON.stringify({
            from: "FXEA Website <onboarding@resend.dev>",
            to: [to],
            subject: "测试邮件 - FXEA Worker",
            text: "这是一封来自 Cloudflare Worker 的测试邮件，收到即代表通知链路正常。",
          }),
        });
        const bodyText = await res.text();
        return new Response(
          JSON.stringify({ ok: res.ok, status: res.status, to: to, body: bodyText.slice(0, 500) }),
          { headers: { "content-type": "application/json; charset=utf-8" } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ ok: false, reason: "fetch failed", error: String(err) }),
          { status: 500, headers: { "content-type": "application/json; charset=utf-8" } }
        );
      }
    }

    if (url.pathname === "/submit-ping") {
      if (request.method !== "POST") {
        return text("Use POST here", 405, { allow: "POST" });
      }
      // 完全不读取 body：只验证 POST 能否到达 Worker
      return text("POST OK (body not read)");
    }

    if (url.pathname === "/submit-raw") {
      if (request.method !== "POST") {
        return text("Use POST here", 405, { allow: "POST" });
      }
      // 只读原始文本，不解析 formData：用于区分「读 body 失败」与「解析失败」
      try {
        const raw = await request.text();
        return text("POST OK (body bytes: " + raw.length + ")");
      } catch (err) {
        console.error("raw body read failed:", err && err.stack ? err.stack : String(err));
        return text("Body read failed: " + String(err), 500);
      }
    }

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

        // 只接受站内相对路径（/ 开头且不是 // 开头），否则回落到默认感谢页
        const raw = String(form.get("_next") || FALLBACK_NEXT);
        const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : FALLBACK_NEXT;

        // 蜜罐命中：视为机器人，静默跳转，不落库也不发信
        if (data._gotcha) {
          return Response.redirect(new URL(next, BASE).toString(), 303);
        }

        const pick = (key, max) => String(form.get(key) || "").trim().slice(0, max);
        const row = {
          company: pick("company", 120),
          name: pick("name", 120),
          email: pick("email", 200),
          interest: pick("interest", 40),
          message: pick("message", 2000),
          page: next,
          country: (request.cf && request.cf.country) || "",
          user_agent: String(request.headers.get("user-agent") || "").slice(0, 300),
        };

        console.log("New demo request:", JSON.stringify(row));

        const saved = await saveToD1(env, row);
        await notifyByEmail(env, row, saved);

        if (!saved) {
          return text(
            "Sorry, we could not save your request. Please email us directly.",
            500
          );
        }

        return Response.redirect(new URL(next, BASE).toString(), 303);
      } catch (err) {
        console.error(
          "submit failed:",
          err && err.stack ? err.stack : String(err)
        );
        return text(
          "Sorry, we could not process your request. Please email sales@fxea.dpdns.org instead.",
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
