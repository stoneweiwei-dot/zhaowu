import { handleConsoleDecide } from "../../../lib/owner-console.js";

export default async function handler(req, res) {
  return handleConsoleDecide(req, res);
}
