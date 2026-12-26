// A static page can't know today's date, so the browser reveals the quiet farm notice.
import { isQuiet } from "../lib/dates";

const notice = document.querySelector<HTMLElement>("[data-last-entry]");
if (notice?.dataset.lastEntry && isQuiet(notice.dataset.lastEntry)) notice.hidden = false;
