// Public contact channels. This is the only file to edit when one changes.
// null = we don't have it yet, so the site doesn't show it. Never put a guess here.
import type { Channels } from "../lib/contact";

export const channels: Channels = {
  // Digits only, with country code and no + or leading 0, e.g. "2348012345678".
  // Must be a number a person answers. NOT the farm agent's number, which is for staff only.
  whatsapp: null,
  phone: null,

  // Handles only: no @ and no web address.
  instagram: null,
  tiktok: null,
  x: null,
  youtube: null,
  facebook: null,
  linkedin: null, // the name after linkedin.com/company/
};
