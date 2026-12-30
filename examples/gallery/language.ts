import { locale as deviceLocale, UrlScheme } from "nsh";
import { zh } from "./zh.ts";

/** `?lang=en` or `?lang=zh` in the page's address, which a site that frames the gallery sets. */
const asked = UrlScheme.url()?.match(/[?&]lang=(en|zh)(?![\w-])/)?.[1];

/** The gallery's language: the address's, else the device's, with English for every language but Chinese. */
export const lang: "en" | "zh" = (asked ?? deviceLocale()).startsWith("zh") ? "zh" : "en";
/** The English text is the key, so a missing Chinese entry is a type error. */
export const t = (en: keyof typeof zh): string => lang === "en" ? en : zh[en];
