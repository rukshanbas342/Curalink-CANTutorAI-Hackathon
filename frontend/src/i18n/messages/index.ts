import type { InterfaceLanguage } from "../languages";
import { en, type MessageKey, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { hi } from "./hi";
import { pa } from "./pa";
import { ta } from "./ta";

export type { MessageKey, Messages };

export const messages: Record<InterfaceLanguage, Messages> = { en, fr, es, pa, hi, ta };
