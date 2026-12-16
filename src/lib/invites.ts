import { siteLink } from "./site-link";

export interface Invite {
  linkCode: string;
  name: string;
  pin: string;
}

/** What the organizer sends one person, privately. */
export function inviteText(eventName: string, invite: Invite): string {
  return [
    `【${eventName}】`,
    `${invite.name}，這是你的專屬連結：`,
    siteLink(`/j/${invite.linkCode}`),
    `密碼：${invite.pin}`,
    "連結和密碼只給你一個人，請不要轉傳。",
  ].join("\n");
}

export function allInvitesText(
  eventName: string,
  invites: readonly Invite[]
): string {
  return invites
    .map((invite) => inviteText(eventName, invite))
    .join("\n\n────────\n\n");
}
