import jwt from 'jsonwebtoken';

export const protect = (req, res, next) => {
  const auth = req.headers.authorization || req.headers.Authorization
  if (!auth) return res.status(401).json({ success: false, message: 'Not authorized to access this route' })

  const parts = auth.split(' ')
  if (parts.length !== 2) return res.status(401).json({ success: false, message: 'Not authorized to access this route' })

  const scheme = parts[0]
  const token = parts[1]
  if (!/^Bearer$/i.test(scheme)) return res.status(401).json({ success: false, message: 'Not authorized to access this route' })

  try {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET not configured')
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.userId = decoded.id || decoded.userId || decoded._id
    return next()
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' })
  }
}