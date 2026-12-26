const social = {
  instagram: { name: "Instagram", url: "https://www.instagram.com/" },
  tiktok: { name: "TikTok", url: "https://www.tiktok.com/@" },
  youtube: { name: "YouTube", url: "https://www.youtube.com/@" },
  x: { name: "X", url: "https://x.com/" },
  facebook: { name: "Facebook", url: "https://www.facebook.com/" },
  linkedin: { name: "LinkedIn", url: "https://www.linkedin.com/company/" },
} as const;

type Social = keyof typeof social;
export type Channels = Record<"whatsapp" | "phone" | Social, string | null>;

/** Stops the build if a number or handle is written wrongly, so a dead link never goes live. */
export function checkChannels(c: Channels): void {
  for (const key of ["whatsapp", "phone"] as const) {
    const v = c[key];
    if (v !== null && !/^[1-9]\d{9,14}$/.test(v))
      throw new Error(`contact.ts: ${key} must be digits with the country code, like 2348012345678. Got "${v}".`);
  }
  for (const key of Object.keys(social) as Social[]) {
    const v = c[key];
    if (v !== null && !/^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9_])?$/.test(v))
      throw new Error(`contact.ts: ${key} must be the handle only, without @ or a web address. Got "${v}".`);
  }
}

export function socialLinks(c: Channels) {
  return (Object.keys(social) as Social[]).flatMap((key) => {
    const handle = c[key];
    const at = key === "facebook" || key === "linkedin" ? "" : "@";
    return handle ? [{ name: social[key].name, handle: at + handle, href: social[key].url + handle }] : [];
  });
}

/** 2348012345678 becomes +234 801 234 5678. Other countries stay unspaced. */
export function showNumber(n: string): string {
  const m = /^234(\d{3})(\d{3})(\d{4})$/.exec(n);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : `+${n}`;
}

export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export const emailLink = (to: string, subject: string, body: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;

export interface Enquiry { topic: string; name: string; message: string; quantity?: string; place?: string }

export function writeEnquiry(e: Enquiry) {
  const lines = [`Hello Blackloam, my name is ${e.name.trim()}.`, `About: ${e.topic}`];
  if (e.quantity?.trim()) lines.push(`Quantity: ${e.quantity.trim()}`);
  if (e.place?.trim()) lines.push(`Deliver to: ${e.place.trim()}`);
  return { subject: `${e.topic}: ${e.name.trim()}`, body: `${lines.join("\n")}\n\n${e.message.trim()}` };
}
