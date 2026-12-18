import handler from "../../api/guanming-podcast-audio.js";
import { runVercelCompat } from "./_shared/vercel-compat";

export default (request: Request) => runVercelCompat(handler, request);

export const config = { path: "/api/guanming-podcast-audio" };
