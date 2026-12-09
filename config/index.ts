import type { Config } from "@/.cool/types";

export const isDev = process.env.NODE_ENV == "development";
export const ignoreTokens: string[] = [
	"/app/user/login/password",
	"/app/user/login/phone",
	"/app/user/login/smsCode",
	"/app/user/login/captcha",
	"/app/user/login/refreshToken",
	"/app/user/login/registerSmsCode",
	"/app/user/login/register",
	"/app/user/login/resetCode",
	"/app/user/login/resetPassword"
];
export const config = {
	name: "拾账记",
	locale: "zh-cn",
	website: "",
	showDarkButton: false,
	isCustomTabBar: false,
	backTop: false,
	host: "http://localhost:8001",
	baseUrl: "http://localhost:8001",
	wx: { debug: false }
} as Config;
