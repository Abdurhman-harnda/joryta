using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;
using Joryta.Application.Common.Interfaces;
using Joryta.Domain.Entities;
using Joryta.Application.Options;
using Joryta.Infrastructure.Storage;
using Joryta.Infrastructure.Persistence;
using Joryta.Infrastructure.Security;
using Joryta.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

// 1. Add Controllers
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// CORS for the Next.js frontend (override with Cors:AllowedOrigins in appsettings)
var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:3000" };
builder.Services.AddCors(o => o.AddPolicy("Frontend", p =>
    p.WithOrigins(corsOrigins).AllowAnyHeader().AllowAnyMethod()));

// 2. Register MySQL Database Context
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<JorytaDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// 3. Register Application Services & Security Components
builder.Services.AddScoped<IPasswordHasher, PasswordHasher>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddScoped<IAuthService, AuthService>();

// Rate limiting: protects login/register from brute force and orders/uploads from spam
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.OnRejected = async (ctx, token) =>
        await ctx.HttpContext.Response.WriteAsJsonAsync(new { message = "محاولات كثيرة، انتظر دقيقة وحاول مرة ثانية." }, token);
    o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
    {
        var ip = ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var path = ctx.Request.Path.Value ?? "";
        // Tighter limits on abuse-prone endpoints
        if (ctx.Request.Method == "POST" && path.EndsWith("/auth/login", StringComparison.OrdinalIgnoreCase))
            return RateLimitPartition.GetFixedWindowLimiter("login:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) });
        if (ctx.Request.Method == "POST" && path.Contains("/auth/otp/", StringComparison.OrdinalIgnoreCase))
            return RateLimitPartition.GetFixedWindowLimiter("otp:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 12, Window = TimeSpan.FromMinutes(10) });
        if (ctx.Request.Method == "POST" && (path.EndsWith("/auth/forgot", StringComparison.OrdinalIgnoreCase) || path.EndsWith("/auth/reset", StringComparison.OrdinalIgnoreCase)))
            return RateLimitPartition.GetFixedWindowLimiter("reset:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10) });
        if (ctx.Request.Method == "POST" && path.EndsWith("/coupons/validate", StringComparison.OrdinalIgnoreCase))
            return RateLimitPartition.GetFixedWindowLimiter("coupon:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) });
        var strict = ctx.Request.Method == "POST" &&
            (path.Contains("/auth/", StringComparison.OrdinalIgnoreCase) || path.EndsWith("/orders", StringComparison.OrdinalIgnoreCase) || path.EndsWith("/uploads", StringComparison.OrdinalIgnoreCase));
        return strict
            ? RateLimitPartition.GetFixedWindowLimiter("strict:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) })
            : RateLimitPartition.GetFixedWindowLimiter("all:" + ip, _ => new FixedWindowRateLimiterOptions { PermitLimit = 300, Window = TimeSpan.FromMinutes(1) });
    });
});

// 4. Configure Swagger / OpenAPI Documentation
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 5. Configure JWT Authentication
// No hardcoded fallback: set via user-secrets / env var (JwtSettings__SecretKey)
var jwtSecretKey = builder.Configuration["JwtSettings:SecretKey"]
    ?? throw new InvalidOperationException("JwtSettings:SecretKey is not configured.");
// Refuse to start with a weak or well-known key (anyone could forge admin tokens)
if (jwtSecretKey.Length < 32 || jwtSecretKey.Contains("Joryta_ECommerce", StringComparison.OrdinalIgnoreCase) ||
    jwtSecretKey.Contains("any-long-random", StringComparison.OrdinalIgnoreCase))
    throw new InvalidOperationException("JwtSettings:SecretKey is weak or a placeholder. Generate 64+ random characters.");
builder.Services.Configure<FileStorageOptions>(builder.Configuration.GetSection(FileStorageOptions.SectionName));

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = !builder.Environment.IsDevelopment();
    options.SaveToken = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecretKey)),
        ValidateIssuer = true,
        ValidIssuer = builder.Configuration["JwtSettings:Issuer"] ?? "JorytaApi",
        ValidateAudience = true,
        ValidAudience = builder.Configuration["JwtSettings:Audience"] ?? "JorytaClients",
        ValidateLifetime = true,
        ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 },
        ClockSkew = TimeSpan.Zero
    };
    // A valid token is not enough: the account must still exist, be active, and keep the same role
    // (so disabling a user or demoting an admin takes effect immediately, not after the token expires).
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async ctx =>
        {
            var uid = ctx.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var role = ctx.Principal?.FindFirstValue(ClaimTypes.Role);
            var db = ctx.HttpContext.RequestServices.GetRequiredService<JorytaDbContext>();
            var u = uid == null ? null : await db.Users.AsNoTracking().Where(x => x.Id == uid)
                .Select(x => new { x.IsActive, x.Role }).FirstOrDefaultAsync(ctx.HttpContext.RequestAborted);
            if (u == null || !u.IsActive || !string.Equals(u.Role, role, StringComparison.OrdinalIgnoreCase))
                ctx.Fail("Account is not valid.");
        }
    };
});

// 6. Role Authorization Policies
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireAdmin", policy => policy.RequireRole(UserRoles.Admin));
    options.AddPolicy("RequirePrintOperator", policy => policy.RequireRole(UserRoles.Admin, UserRoles.PrintOperator));
    options.AddPolicy("RequireCustomer", policy => policy.RequireRole(UserRoles.Customer, UserRoles.Admin));
});
builder.Services.AddSingleton<Joryta.Api.Helpers.TelegramNotifier>();
builder.Services.AddSingleton<Joryta.Api.Helpers.OrderMailer>();
builder.Services.AddSingleton<Joryta.Api.Helpers.SmsSender>();
builder.Services.AddSingleton<Joryta.Api.Helpers.InvoiceLinks>();
builder.Services.AddScoped<IFileStorageService, LocalStorageService>();
builder.Services.AddScoped<IFileValidationService, FileValidationService>();
// Middleware Pipeline
var app = builder.Build();

// Behind a reverse proxy (Caddy/Nginx/Cloudflare) every request would look like it comes from the proxy,
// which breaks per-IP rate limiting. Set Proxy:Trust=true in production so the real client IP is used.
if (builder.Configuration.GetValue<bool>("Proxy:Trust"))
{
    var fh = new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto };
    fh.KnownIPNetworks.Clear(); fh.KnownProxies.Clear();   // only enable when the API is NOT directly reachable from the internet
    app.UseForwardedHeaders(fh);
}

// Basic hardening headers on every API response
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "no-referrer";
    if (!app.Environment.IsDevelopment()) h["Strict-Transport-Security"] = "max-age=31536000";
    await next();
});

// CORS first so even error responses carry the headers
app.UseCors("Frontend");

// Return JSON errors (with the real reason in Development) instead of an empty 500
app.UseExceptionHandler(errApp => errApp.Run(async ctx =>
{
    var ex = ctx.Features.Get<IExceptionHandlerFeature>()?.Error;
    if (ex != null) app.Logger.LogError(ex, "Unhandled exception on {Path}", ctx.Request.Path);
    ctx.Response.StatusCode = StatusCodes.Status500InternalServerError;
    var msg = app.Environment.IsDevelopment()
        ? (ex?.InnerException?.Message ?? ex?.Message ?? "Server error")
        : "حدث خطأ في الخادم";
    await ctx.Response.WriteAsJsonAsync(new { message = msg });
}));

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();