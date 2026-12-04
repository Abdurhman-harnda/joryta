using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Joryta.Api.Helpers;

/// Sends SMS through a Saudi provider (Taqnyat by default). Disabled until Sms:ApiKey is set.
/// Config: Sms:Provider = "taqnyat", Sms:ApiKey, Sms:Sender (sender name approved by the provider / CST).
public class SmsSender
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(15) };
    private readonly IConfiguration _cfg;
    private readonly ILogger<SmsSender> _log;
    public SmsSender(IConfiguration cfg, ILogger<SmsSender> log) { _cfg = cfg; _log = log; }
    public bool Enabled => !string.IsNullOrWhiteSpace(_cfg["Sms:ApiKey"]) && !string.IsNullOrWhiteSpace(_cfg["Sms:Sender"]);

    /// phone in "+9665XXXXXXXX" form
    public async Task<bool> SendAsync(string phone, string text)
    {
        if (!Enabled) return false;
        try
        {
            var to = phone.TrimStart('+');
            using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.taqnyat.sa/v1/messages");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _cfg["Sms:ApiKey"]);
            req.Content = new StringContent(JsonSerializer.Serialize(new { recipients = new[] { to }, body = text, sender = _cfg["Sms:Sender"] }), Encoding.UTF8, "application/json");
            using var res = await Http.SendAsync(req);
            if (!res.IsSuccessStatusCode) _log.LogWarning("SMS failed: {Status} {Body}", (int)res.StatusCode, await res.Content.ReadAsStringAsync());
            return res.IsSuccessStatusCode;
        }
        catch (Exception ex) { _log.LogWarning(ex, "SMS send failed"); return false; }
    }
}
