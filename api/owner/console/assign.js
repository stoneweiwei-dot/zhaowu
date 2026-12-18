import { handleConsoleAssign } from "../../../lib/owner-console.js";

export default async function handler(req, res) {
  return handleConsoleAssign(req, res);
}
