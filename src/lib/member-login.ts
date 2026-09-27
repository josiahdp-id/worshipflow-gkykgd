export const LOGIN_EMAIL_DOMAIN = "members.worshipflow.app";

export function loginSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
}

export function syntheticEmail(loginName: string) {
  return `${loginSlug(loginName)}@${LOGIN_EMAIL_DOMAIN}`;
}

export type LoginMember = {
  id: string;
  display_name: string;
  login_name: string;
  needs_email_login: boolean;
  must_set_password: boolean;
  password_reset_pending: boolean;
};
