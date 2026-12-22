export { diaryOrigin } from "../../modules/config/college.constant";
export const loginPath = "/services/security/login";
export const accountPath = "/services/security/account-settings";

export function routes(id: number) {
  return {
    performance: "/services/reports/current/performance/" + id,
    finals: "/services/students/" + id + "/attestation",
    statement: "/services/reports/curator/group-attestation-for-student/" + id,
    news: "/services/people/organization/news/last/10",
    organization: "/services/people/organization",
    lessons: "/services/students/" + id + "/lessons/",
  };
}
