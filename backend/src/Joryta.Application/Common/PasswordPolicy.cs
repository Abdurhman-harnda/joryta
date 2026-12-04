namespace Joryta.Application.Common;

/// Server-side password rules (the frontend mirrors them for instant feedback).
public static class PasswordPolicy
{
    private static readonly HashSet<string> Common = new(StringComparer.OrdinalIgnoreCase)
    {
        "12345678","123456789","1234567890","0123456789","87654321","987654321","11111111","00000000","22222222","88888888","12341234","12121212","11223344","123123123","147258369","123456789a",
        "password","password1","password12","password123","passw0rd","p@ssw0rd","pass1234","admin123","admin1234","administrator","welcome1","welcome123","letmein1","iloveyou","iloveyou1",
        "qwertyui","qwerty123","qwertyuiop","qwerty12","1q2w3e4r","1qaz2wsx","q1w2e3r4","asdfghjk","asdf1234","zxcvbnm1","abcd1234","abc12345","abcdefgh","abcdefg1","test1234","user1234",
        "joryta","joryta123","joryta1234","joryta12","jorytasa","جوريتا123","مرحبا123","مرحبا1234","السعودية","السعودية123","محمد1234","محمد123456","احمد1234","123456ab","a1234567","a12345678","aa123456","aaaa1111"
    };

    /// Returns null when OK, otherwise an Arabic error message.
    public static string? Validate(string? password, params string?[] personal)
    {
        if (string.IsNullOrEmpty(password) || password.Length < 8 || password.Length > 128)
            return "كلمة المرور يجب أن تكون بين 8 و128 حرفاً.";
        var p = password.Trim();
        if (Common.Contains(p) || Common.Contains(p.TrimEnd('!', '.', '@', '#')))
            return "كلمة المرور شائعة جداً وسهلة التخمين، اختر أخرى.";
        if (p.Distinct().Count() <= 2)
            return "كلمة المرور بسيطة جداً (أحرف متكررة).";
        if (p.All(char.IsDigit) && (IsSequence(p) || p.Distinct().Count() <= 3))
            return "لا تستخدم أرقاماً متسلسلة أو متكررة.";
        if (!p.Any(char.IsLetter) && !p.Any(c => !char.IsLetterOrDigit(c)))
            return "أضف حرفاً واحداً على الأقل مع الأرقام.";
        foreach (var x in personal)
        {
            var v = (x ?? "").Trim();
            var digits = new string(v.Where(char.IsDigit).ToArray());
            if (digits.Length >= 7 && p.Contains(digits[^7..])) return "لا تستخدم رقم جوالك في كلمة المرور.";
            var local = v.Contains('@') ? v[..v.IndexOf('@')] : v;
            if (local.Length >= 4 && p.Contains(local, StringComparison.OrdinalIgnoreCase)) return "لا تضع اسمك أو بريدك داخل كلمة المرور.";
        }
        return null;
    }

    private static bool IsSequence(string s)
    {
        var up = true; var down = true;
        for (var i = 1; i < s.Length; i++)
        {
            if (s[i] - s[i - 1] != 1) up = false;
            if (s[i - 1] - s[i] != 1) down = false;
        }
        return up || down;
    }
}
