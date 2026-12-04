import { cookies } from "next/headers";
import { LANG_COOKIE, isLang, translate, type Lang, type Vars } from "./translate";

/** Server components / metadata: the language the visitor picked (cookie), Arabic by default. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "ar";
}
export async function getT() {
  const lang = await getLang();
  return { lang, t: (key: string, vars?: Vars) => translate(lang, key, vars) };
}
