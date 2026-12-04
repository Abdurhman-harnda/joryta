using System.Net;
using System.Net.Mail;
using System.Text;

namespace Joryta.Api.Helpers;

/// Sends branded e-mails through any SMTP server (Gmail app-password, Brevo, Resend SMTP…). Disabled when Smtp:Host is empty.
public class OrderMailer
{
    private const string Brand = "#b509af";
    private readonly IConfiguration _cfg;
    private readonly ILogger<OrderMailer> _log;
    public OrderMailer(IConfiguration cfg, ILogger<OrderMailer> log) { _cfg = cfg; _log = log; }
    public bool Enabled => !string.IsNullOrWhiteSpace(_cfg["Smtp:Host"]);
    private string Site => (_cfg["Frontend:SiteUrl"] ?? "http://localhost:3000").TrimEnd('/');
    private static string H(string? s) => WebUtility.HtmlEncode(s ?? "");

    // ---------- public API ----------
    public void SendOrder(string? to, string name, int orderNumber, IEnumerable<string> lines, decimal total, string link, string headline)
    {
        if (string.IsNullOrWhiteSpace(to)) return;
        var rows = new StringBuilder();
        foreach (var l in lines)
        {
            var parts = l.Split(" — ", 2);
            rows.Append("<tr><td style='padding:12px 0;border-bottom:1px solid #eee;font-size:15px;line-height:1.7;color:#111'>")
                .Append(H(parts[0]));
            if (parts.Length > 1) rows.Append($"<div style='font-size:12.5px;color:#777;margin-top:2px'>{H(parts[1])}</div>");
            rows.Append("</td></tr>");
        }
        var body = new StringBuilder();
        body.Append($"<p style='margin:0 0 6px;font-size:18px;font-weight:700'>هلا {H(name)} 🌷</p>");
        body.Append($"<p style='margin:0 0 20px;font-size:15px;line-height:1.8;color:#444'>{H(headline)}</p>");
        body.Append($"<div style='display:inline-block;background:#faf0fa;color:{Brand};font-weight:700;font-size:13px;padding:6px 14px;border-radius:99px;margin-bottom:8px'>طلب رقم #{orderNumber}</div>");
        body.Append($"<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='border-collapse:collapse'>{rows}</table>");
        body.Append("<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='margin-top:16px;background:#f7f7f8;border-radius:12px'><tr>");
        body.Append($"<td style='padding:16px 18px;font-size:14px;color:#555'>الإجمالي</td><td align='left' style='padding:16px 18px;font-size:22px;font-weight:800;color:#111'>{total:0.00} ر.س</td></tr></table>");
        Send(to!, $"جوريتا — طلب #{orderNumber}", Layout($"طلب #{orderNumber} — {headline}", body.ToString(), "عرض الفاتورة وتتبع الطلب", link));
    }

    public void SendPasswordReset(string to, string name, string link)
    {
        var body = $"<p style='margin:0 0 6px;font-size:18px;font-weight:700'>هلا {H(name)} 🌷</p>" +
                   "<p style='margin:0;font-size:15px;line-height:1.8;color:#444'>وصلنا طلب لإعادة تعيين كلمة مرور حسابك. اضغط الزر أدناه لاختيار كلمة مرور جديدة. الرابط صالح لمدة <b>ساعة واحدة</b> ويُستخدم مرة واحدة.</p>" +
                   "<p style='margin:18px 0 0;font-size:13px;color:#888'>إذا لم تطلب ذلك فتجاهل هذه الرسالة، حسابك بأمان.</p>";
        Send(to, "جوريتا — إعادة تعيين كلمة المرور", Layout("إعادة تعيين كلمة المرور", body, "تعيين كلمة مرور جديدة", link));
    }

    public void SendOtp(string to, string name, string code)
    {
        var digits = string.Join("", code.Select(c => $"<span style='display:inline-block;width:42px;height:54px;line-height:54px;margin:0 3px;background:#faf0fa;border:1px solid #ecc8ea;border-radius:10px;font-size:28px;font-weight:800;color:{Brand}'>{c}</span>"));
        var body = $"<p style='margin:0 0 6px;font-size:18px;font-weight:700'>هلا {H(name)} 👋</p>" +
                   "<p style='margin:0 0 22px;font-size:15px;line-height:1.8;color:#444'>رمز الدخول إلى حسابك في جوريتا:</p>" +
                   $"<div dir='ltr' style='text-align:center;margin:0 0 22px'>{digits}</div>" +
                   "<p style='margin:0;font-size:14px;line-height:1.8;color:#555;text-align:center'>صالح لمدة <b>5 دقائق</b>. لا تشاركه مع أي أحد، فريقنا لن يطلبه منك أبداً.</p>";
        Send(to, $"{code} — رمز الدخول إلى جوريتا", Layout($"رمز الدخول {code}", body));
    }

    // ---------- shared layout ----------
    private string Layout(string preheader, string bodyHtml, string? ctaText = null, string? ctaUrl = null)
    {
        var logo = Site.StartsWith("https://") ? $"<img src='{Site}/icons/icon-192.png' width='34' height='34' alt='' style='vertical-align:middle;border-radius:8px;margin-left:10px'>" : "";
        var cta = ctaText != null && ctaUrl != null
            ? $"<table role='presentation' cellpadding='0' cellspacing='0' style='margin:26px 0 0'><tr><td style='background:{Brand};border-radius:99px'><a href='{H(ctaUrl)}' style='display:inline-block;padding:14px 30px;color:#fff;font-size:15px;font-weight:700;text-decoration:none'>{H(ctaText)} ←</a></td></tr></table>"
            : "";
        var siteLabel = H(Site.Replace("https://", "").Replace("http://", ""));
        var wa = _cfg["Store:Whatsapp"];
        var contact = string.IsNullOrWhiteSpace(wa) ? "" : $" • <a href='https://wa.me/{H(wa)}' style='color:#999'>واتساب</a>";
        return $@"<!doctype html><html dir='rtl' lang='ar'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>{H(preheader)}</title></head>
<body style='margin:0;padding:0;background:#f1f1f3;font-family:Tahoma,Arial,sans-serif;direction:rtl'>
<div style='display:none;max-height:0;overflow:hidden;opacity:0'>{H(preheader)}</div>
<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background:#f1f1f3'><tr><td align='center' style='padding:28px 12px'>
 <table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='max-width:560px'>
  <tr><td style='background:#000;border-radius:18px 18px 0 0;padding:22px 28px;color:#fff;font-size:22px;font-weight:800'>{logo}جوريتا<span style='color:{Brand}'>.</span></td></tr>
  <tr><td style='height:4px;background:{Brand};font-size:0;line-height:0'>&nbsp;</td></tr>
  <tr><td style='background:#fff;padding:30px 28px 32px;color:#111;font-size:15px;border-radius:0 0 18px 18px'>{bodyHtml}{cta}</td></tr>
  <tr><td style='padding:18px 10px;text-align:center;font-size:12px;line-height:1.9;color:#999'>جوريتا — مطويات • توزيعات • طباعة خلال 24 ساعة • تبوك<br><a href='{Site}' style='color:#999'>{siteLabel}</a>{contact}</td></tr>
 </table>
</td></tr></table></body></html>";
    }

    private void Send(string to, string subject, string html)
    {
        if (!Enabled) return;
        _ = Task.Run(async () =>
        {
            try
            {
                using var client = new SmtpClient(_cfg["Smtp:Host"], int.TryParse(_cfg["Smtp:Port"], out var p) ? p : 587)
                {
                    EnableSsl = _cfg["Smtp:EnableSsl"] != "false",
                    Credentials = new NetworkCredential(_cfg["Smtp:User"], _cfg["Smtp:Password"]),
                    Timeout = 15000
                };
                var from = _cfg["Smtp:From"] ?? _cfg["Smtp:User"]!;
                using var msg = new MailMessage(new MailAddress(from, "جوريتا"), new MailAddress(to))
                { Subject = subject, Body = html, IsBodyHtml = true, SubjectEncoding = Encoding.UTF8, BodyEncoding = Encoding.UTF8 };
                await client.SendMailAsync(msg);
            }
            catch (Exception ex) { _log.LogWarning(ex, "E-mail to {To} failed", to); }
        });
    }
}
