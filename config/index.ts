import type { Config } from "@/.cool/types";

export const isDev = process.env.NODE_ENV == "development";
export const ignoreTokens: string[] = [];
export const config = {
	name: "小小记账",
	locale: "zh-cn",
	website: "",
	showDarkButton: false,
	isCustomTabBar: false,
	backTop: false,
	host: "",
	baseUrl: "",
	wx: { debug: false }
} as Config;
