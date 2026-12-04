// DB roles are lowercase: "customer" | "admin" | "print_operator". Compare loosely.
type HasRole = { role?: string | null } | null | undefined;
const norm = (r?: string | null) => (r ?? "").toLowerCase().replace(/[^a-z]/g, "");
export const isAdmin = (u: HasRole) => norm(u?.role) === "admin";
export const isStaff = (u: HasRole) => isAdmin(u) || norm(u?.role) === "printoperator";
