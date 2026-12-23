import { resolveLoginStudent } from "../src/diary/api/login-student.util";
import type { IncomingMessage } from "node:http";
import { randomBytes } from "node:crypto";
import { diaryOrigin, loginPath, accountPath } from "../src/diary/api/routes.util";

type Session = { studentIds?: number[]; id: number; cookies: Map<string, string>; expires: number };

// Cookie остаются в памяти прокси. Браузеру передаётся только временный идентификатор.
export const sessions = new Map<string, Session>();
export const lifetime = 30 * 60_000;

const sweep = () => {
  for (const [key, session] of sessions) if (session.expires <= Date.now()) sessions.delete(key);
};

setInterval(sweep, 60_000).unref();

export class Status extends Error {
  constructor(public code: number) {
    super();
  }
}

export async function upstream(session: Session, path: string, body?: string) {
  if (!diaryOrigin) throw new Status(503);
  const cookie = Array.from(session.cookies, ([k, v]) => k + "=" + v).join("; ");
  const response = await fetch(diaryOrigin + path, {
    method: body ? "POST" : "GET",
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
    headers: {
      "Content-Type": "application/json;charset=UTF-8",
      Referer: diaryOrigin + "/",
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });
  // Keep the upstream cookie jar scoped to this session and replace expired values.
  for (const raw of response.headers.getSetCookie()) {
    const pair = raw.split(";")[0];
    const pos = pair.indexOf("=");
    if (pos <= 0) continue;
    const key = pair.slice(0, pos);
    const value = pair.slice(pos + 1);
    if (!value || /max-age=0/i.test(raw)) session.cookies.delete(key);
    else session.cookies.set(key, value);
  }
  if (!response.ok)
    throw new Status(response.status >= 300 && response.status < 400 ? 401 : response.status);
  if (response.headers.get("content-type")?.includes("text/html")) throw new Status(401);
  return response.json();
}

export async function login(req: IncomingMessage) {
  if (sessions.size >= 1000) throw new Status(503);
  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 2048) throw new Status(413);
  }
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    throw new Status(400);
  }
  if (
    typeof input?.login !== "string" ||
    !input.login.trim() ||
    typeof input.password !== "string" ||
    !/^[a-zA-Z0-9+/]{43}=$/.test(input.password)
  )
    throw new Status(400);
  const session: Session = {
    id: 0,
    cookies: new Map(),
    expires: Date.now() + lifetime,
  };
  const auth = await upstream(
    session,
    loginPath,
    JSON.stringify({
      login: input.login,
      password: input.password,
      isRemember: false,
    }),
  );
  const selection = resolveLoginStudent(auth);
  if (!selection || !session.cookies.size) throw new Status(401);
  const { tenant, student, isParent } = selection;
  session.id = student.id;
  session.studentIds = selection.students?.map((student) => student.id);
  const account = isParent ? undefined : await upstream(session, accountPath);
  const person =
    account?.persons?.find(
      (p: { orgId: string }) => p.orgId === tenant.settings?.organization?.organizationId,
    ) ?? account?.persons?.[0];
  const token = randomBytes(32).toString("hex");
  sessions.set(token, session);
  return {
    token,
    id: session.id,
    students: selection.students,
    group: student.groupName,
    firstName: student.firstName || person?.firstName || "",
    lastName: student.lastName || person?.lastName || "",
    patronymic: student.middleName || person?.middleName || "",
    college: tenant.settings?.organization?.abbreviation,
    collegeName: tenant.settings?.organization?.name || tenant.settings?.organization?.shortName,
  };
}
