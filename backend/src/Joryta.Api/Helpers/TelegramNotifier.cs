using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;

namespace Joryta.Api.Helpers;

/// Sends a short message to the owner's Telegram chat. Never throws and never blocks the request.
/// Config: Telegram:BotToken, Telegram:ChatId (empty = disabled), optional Telegram:Proxy (e.g. http://127.0.0.1:10809).
/// Uses IPv4 only (broken IPv6 routes to Telegram are a common cause of timeouts) and retries a few times.
public class TelegramNotifier
{
    private readonly HttpClient _http;
    private readonly string? _token, _chat;
    private readonly ILogger<TelegramNotifier> _log;

    public TelegramNotifier(IConfiguration cfg, ILogger<TelegramNotifier> log)
    {
        _token = cfg["Telegram:BotToken"]?.Trim(); _chat = cfg["Telegram:ChatId"]?.Trim(); _log = log;
        var handler = new SocketsHttpHandler
        {
            ConnectTimeout = TimeSpan.FromSeconds(12),
            PooledConnectionLifetime = TimeSpan.FromMinutes(2),
            ConnectCallback = async (ctx, ct) =>
            {
                var addrs = await Dns.GetHostAddressesAsync(ctx.DnsEndPoint.Host, AddressFamily.InterNetwork, ct);
                if (addrs.Length == 0) throw new HttpRequestException($"No IPv4 address for {ctx.DnsEndPoint.Host}");
                var s = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
                try { await s.ConnectAsync(addrs, ctx.DnsEndPoint.Port, ct); return new NetworkStream(s, ownsSocket: true); }
                catch { s.Dispose(); throw; }
            }
        };
        var proxy = cfg["Telegram:Proxy"]?.Trim();
        if (!string.IsNullOrEmpty(proxy)) { handler.Proxy = new WebProxy(proxy); handler.UseProxy = true; }
        _http = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(20) };

        if (string.IsNullOrWhiteSpace(_token) || string.IsNullOrWhiteSpace(_chat))
            _log.LogWarning("Telegram is NOT configured (Telegram:BotToken / Telegram:ChatId missing) — notifications are off.");
    }

    public void Send(string text) => _ = Task.Run(async () => await SendAsync(text, 3));

    /// Returns (ok, detail). detail holds Telegram's real answer (or the network error), which is also logged.
    public async Task<(bool Ok, string Detail)> SendAsync(string text, int attempts = 2)
    {
        if (string.IsNullOrWhiteSpace(_token) || string.IsNullOrWhiteSpace(_chat))
            return (false, "Telegram:BotToken أو Telegram:ChatId غير مضبوطين على الخادم.");
        if (text.Length > 3800) text = text[..3800] + "…";

        var last = "";
        for (var i = 1; i <= attempts; i++)
        {
            try
            {
                using var res = await _http.PostAsJsonAsync($"https://api.telegram.org/bot{_token}/sendMessage", new { chat_id = _chat, text });
                var body = await res.Content.ReadAsStringAsync();
                if (res.IsSuccessStatusCode) return (true, "تم الإرسال.");
                last = $"{(int)res.StatusCode}: {body}";
                _log.LogWarning("Telegram rejected the message: {Detail}", last);
                if ((int)res.StatusCode is 400 or 401 or 403 or 404) break;   // retrying will not help (bad token / chat id)
            }
            catch (Exception ex)
            {
                last = ex.InnerException?.Message ?? ex.Message;
                _log.LogWarning("Telegram attempt {N}/{Max} failed: {Msg}", i, attempts, last);
            }
            if (i < attempts) await Task.Delay(TimeSpan.FromSeconds(i * 2));
        }
        return (false, last);
    }
}
