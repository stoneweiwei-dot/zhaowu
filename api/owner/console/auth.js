import { handleConsoleAuth } from "../../../lib/owner-console.js";

export default async function handler(req, res) {
  return handleConsoleAuth(req, res);
}
