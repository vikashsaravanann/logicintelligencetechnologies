import { applyLook } from "../../../emails/components/email-looks";
import { oneLineName } from "@/lib/brand-name";

/** The last step for every rendered email: the colours of its design, and the company name on one line. */
export const finishEmail = (html: string): string => oneLineName(applyLook(html));
