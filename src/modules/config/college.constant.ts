// Only these public values are shared between the web bundle and the local proxy.
const origin = process.env.PUBLIC_DIARY_ORIGIN?.trim() ?? "";
const community = process.env.PUBLIC_VK_GROUP_URL?.trim() ?? "";
const owner = Number(process.env.PUBLIC_VK_OWNER_ID);

export const diaryOrigin = /^https:\/\/[a-z\d.-]+(:\d+)?\/?$/i.test(origin)
  ? new URL(origin).origin
  : "";
export const collegeTimeZone = process.env.PUBLIC_COLLEGE_TIMEZONE || "UTC";
export const wallOwner = Number.isSafeInteger(owner) && owner < 0 ? owner : null;
export const groupUrl =
  wallOwner && /^https:\/\/(?:www\.)?vk\.(?:ru|com)\/[\w.-]+\/?$/i.test(community) ? community : "";
