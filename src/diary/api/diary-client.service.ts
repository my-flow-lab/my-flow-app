import { resolveLoginStudent, type StudentOption } from "./login-student.util";
import { Capacitor, CapacitorCookies, CapacitorHttp } from "@capacitor/core";
import { accountPath, diaryOrigin, loginPath, routes } from "./routes.util";
import type { UserData } from "./contracts";
import type { Person } from "./contracts/base.type";

export type Profile = StudentOption & {
  students?: StudentOption[];
  college?: string;
  collegeName?: string;
};

const native = Capacitor.isNativePlatform();

export class DiaryError extends Error {
  constructor(public status: number) {
    super(
      status === 401
        ? "Войдите в дневник заново"
        : status === 403
          ? "Дневник не разрешил доступ"
          : status === 429
            ? "Слишком много запросов. Попробуйте позже"
            : status === 422
              ? "Неожиданный формат ответа дневника"
              : "Нет соединения с дневником",
    );
  }
}

export async function passwordDigest(password: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

export type DiarySession = { login: string; digest: string; token: string; id: number };

export class DiaryClient {
  private token = "";
  private id = 0;
  private credentials?: { login: string; digest: string };
  private renewing?: Promise<void>;
  private updatedProfile?: Profile;
  private generation = 0;
  private disposed = false;
  constructor(private onRenewed?: (profile: Profile) => void) {}
  restore(session: DiarySession) {
    this.credentials = { login: session.login, digest: session.digest };
    this.id = session.id;
    this.token = session.token;
  }
  snapshot(): DiarySession | undefined {
    if (this.credentials && !this.disposed)
      return { ...this.credentials, id: this.id, token: this.token };
  }
  private async send<T>(route: string, path: string, body?: object): Promise<T> {
    const headers: Record<string, string> = { "Content-Type": "application/json;charset=UTF-8" };
    const method = body ? "POST" : "GET";
    if (native) {
      const result = await CapacitorHttp.request({
        url: diaryOrigin + path,
        method,
        headers: { ...headers, Referer: diaryOrigin + "/" },
        data: body,
        connectTimeout: 12000,
        readTimeout: 15000,
        disableRedirects: true,
      });
      if (result.status < 200 || result.status >= 300)
        throw new DiaryError(result.status < 400 ? 401 : result.status);
      if (typeof result.data === "string") {
        if (result.data.trimStart().startsWith("<")) throw new DiaryError(401);
        return JSON.parse(result.data);
      }
      return result.data;
    }
    const response = await fetch("/api/diary/" + route, {
      method,
      headers: {
        ...headers,
        "X-Potok": "1",
        ...(this.id && route !== "login" ? { "X-Potok-Student": String(this.id) } : {}),
        ...(this.token && route !== "login" ? { Authorization: "Bearer " + this.token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new DiaryError(response.status);
    return response.json();
  }

  async login(login: string, password: string): Promise<Profile> {
    const digest = await passwordDigest(password);
    const profile = await this.authenticate(login, digest);
    this.credentials = { login, digest };
    return profile;
  }

  private async authenticate(login: string, digest: string): Promise<Profile> {
    const body = { login, password: digest, isRemember: false };
    if (!native) {
      const { token, ...profile } = await this.send<Profile & { token: string }>(
        "login",
        loginPath,
        body,
      );
      if (!token) throw new DiaryError(422);
      this.token = token;
      this.id = profile.id;
      return profile;
    }
    await CapacitorCookies.clearCookies({ url: diaryOrigin });
    const auth = await this.send<UserData>("login", loginPath, body);
    const selection = resolveLoginStudent(auth);
    if (!selection) throw new DiaryError(401);
    const { tenant, student, isParent } = selection;
    const person = isParent
      ? undefined
      : (await this.send<{ persons: Person[] }>("", accountPath)).persons?.[0];
    this.id = student.id;
    return {
      id: this.id,
      students: selection.students,
      group: student.groupName,
      firstName: student.firstName || person?.firstName || "",
      lastName: student.lastName || person?.lastName || "",
      patronymic: student.middleName || person?.middleName || "",
      college: tenant.settings?.organization?.abbreviation,
      collegeName: tenant.settings?.organization?.name || tenant.settings?.organization?.shortName,
    };
  }

  private async renew() {
    const oldId = this.id,
      credentials = this.credentials;
    if (!credentials || this.disposed) throw new DiaryError(401);
    let profile: Profile;
    try {
      profile = await this.authenticate(credentials.login, credentials.digest);
    } catch (error) {
      if (error instanceof DiaryError && [400, 403].includes(error.status))
        throw new DiaryError(401);
      throw error;
    }
    const selected = profile.students?.find((student) => student.id === oldId);
    if (selected) {
      profile = { ...profile, ...selected };
      this.id = selected.id;
    }
    if (this.disposed || profile.id !== oldId || !profile.firstName || !profile.lastName) {
      await this.logout().catch(() => {});
      throw new DiaryError(401);
    }
    this.generation++;
    this.updatedProfile = profile;
  }

  async get<T>(name: keyof ReturnType<typeof routes>, start?: string, end?: string): Promise<T> {
    if (this.renewing) await this.renewing;
    if (this.disposed) throw new DiaryError(401);
    const generation = this.generation;
    const suffix = name === "lessons" ? start + "/" + end : "";
    const send = () =>
      this.send<T>(name + (suffix ? "/" + suffix : ""), routes(this.id)[name] + suffix);
    try {
      return await send();
    } catch (error) {
      if (this.disposed || !(error instanceof DiaryError) || error.status !== 401) throw error;
      if (this.generation === generation) {
        this.renewing ??= this.renew().finally(() => {
          this.renewing = undefined;
        });
        await this.renewing;
      }
      if (this.disposed) throw new DiaryError(401);
      const result = await send();
      if (!this.disposed && this.updatedProfile) {
        const profile = this.updatedProfile;
        this.updatedProfile = undefined;
        this.onRenewed?.(profile);
      }
      return result;
    }
  }

  detach() {
    this.disposed = true;
    this.credentials = undefined;
    this.updatedProfile = undefined;
  }
  async logout() {
    this.detach();
    if (native) await CapacitorCookies.clearCookies({ url: diaryOrigin });
    else if (this.token) await this.send("logout", "", {});
    this.token = "";
    this.id = 0;
  }
}
