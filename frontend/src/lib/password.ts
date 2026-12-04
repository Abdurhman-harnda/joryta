/** Mirrors the server rules (PasswordPolicy.cs) so users get instant feedback. The server is the real check. */
const COMMON = new Set([
  "12345678","123456789","1234567890","0123456789","87654321","987654321","11111111","00000000","22222222","88888888","12341234","12121212","11223344","123123123","147258369","123456789a",
  "password","password1","password12","password123","passw0rd","p@ssw0rd","pass1234","admin123","admin1234","administrator","welcome1","welcome123","letmein1","iloveyou","iloveyou1",
  "qwertyui","qwerty123","qwertyuiop","qwerty12","1q2w3e4r","1qaz2wsx","q1w2e3r4","asdfghjk","asdf1234","zxcvbnm1","abcd1234","abc12345","abcdefgh","abcdefg1","test1234","user1234",
  "joryta","joryta123","joryta1234","joryta12","jorytasa","جوريتا123","مرحبا123","مرحبا1234","السعودية","السعودية123","محمد1234","محمد123456","احمد1234","123456ab","a1234567","a12345678","aa123456","aaaa1111",
]);

const isSeq = (s: string) => {
  let up = true, down = true;
  for (let i = 1; i < s.length; i++) { const d = s.charCodeAt(i) - s.charCodeAt(i - 1); if (d !== 1) up = false; if (d !== -1) down = false; }
  return up || down;
};

/** null = OK, otherwise an Arabic message. */
export function passwordProblem(pw: string, personal: string[] = []): string | null {
  if (pw.length < 8) return "8 أحرف على الأقل";
  if (pw.length > 128) return "طويلة جداً (الحد 128)";
  const p = pw.trim();
  const lower = p.toLowerCase();
  if (COMMON.has(lower) || COMMON.has(lower.replace(/[!.@#]+$/, ""))) return "كلمة المرور شائعة جداً، اختر أخرى";
  if (new Set(p).size <= 2) return "بسيطة جداً (أحرف متكررة)";
  if (/^\d+$/.test(p) && (isSeq(p) || new Set(p).size <= 3)) return "لا تستخدم أرقاماً متسلسلة أو متكررة";
  if (!/\p{L}/u.test(p) && /^[\p{L}\p{N}]+$/u.test(p)) return "أضف حرفاً واحداً على الأقل مع الأرقام";
  for (const x of personal) {
    const v = (x ?? "").trim();
    const digits = v.replace(/\D/g, "");
    if (digits.length >= 7 && p.includes(digits.slice(-7))) return "لا تستخدم رقم جوالك في كلمة المرور";
    const local = v.includes("@") ? v.slice(0, v.indexOf("@")) : v;
    if (local.length >= 4 && lower.includes(local.toLowerCase())) return "لا تضع اسمك أو بريدك داخل كلمة المرور";
  }
  return null;
}

/** 0..4 rough strength for the meter (only meaningful when passwordProblem is null). */
export function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/\p{L}/u.test(pw) && /\d/.test(pw)) s++;
  if (/[^\p{L}\d]/u.test(pw) || (/\p{Lu}/u.test(pw) && /\p{Ll}/u.test(pw))) s++;
  return Math.min(4, s);
}

/** Three simple rules shown as a checklist while typing. */
export function passwordChecks(pw: string, personal: string[] = []) {
  const len = pw.length >= 8;
  const mix = /\p{L}/u.test(pw) && (/\d/.test(pw) || /[^\p{L}\d]/u.test(pw));
  const problem = passwordProblem(pw, personal);
  const safe = len && (problem === null || problem.startsWith("أضف حرفاً"));
  return { len, mix, safe };
}
