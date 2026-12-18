import { handleConsoleGet } from "../../../lib/owner-console.js";

export default async function handler(req, res) {
  return handleConsoleGet(req, res);
}
