export function verifyAuth(req) {
  const authorization = req.header.get("Authorization");
  if(!authorization || !authorization.startsWith('Bearer '))
}
