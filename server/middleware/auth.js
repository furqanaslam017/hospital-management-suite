const jwt = require('jsonwebtoken');

/**
 * Verify JWT middleware.
 * 
 * SECURITY: JWT_SECRET is REQUIRED. Server will not start without it.
 * Development bypass via x-user-id is DISABLED for security.
 * Lab anonymous access is DISABLED by default.
 */
const verifyJWT = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        // JWT_SECRET is required - no fallback
        if (!process.env.JWT_SECRET) {
          console.error('[auth] JWT_SECRET environment variable is not set');
          return res.status(500).json({ message: 'Server configuration error' });
        }
        
        // Check if JWT_SECRET is weak (e.g., "secret", "password", etc.)
        const weakSecrets = ['secret', 'password', '123456', 'admin', 'changeme', 'default'];
        if (weakSecrets.includes(process.env.JWT_SECRET.toLowerCase())) {
          console.error('[auth] JWT_SECRET is too weak. Use a strong random secret.');
          return res.status(500).json({ message: 'Server configuration error' });
        }
        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        req.userData = decoded;
        return next();
      } catch (e) {
        // Hide internal error details from client
        return res.status(401).json({ message: 'Invalid or expired token' });
      }
    }

    return res.status(401).json({ message: 'Authentication required' });
  } catch (err) {
    console.error('[auth] JWT verification error:', err.message);
    return res.status(401).json({ message: 'Authentication failed' });
  }
};

/**
 * Role-based authorization middleware.
 * Usage: router.use(verifyJWT, authorizeRoles(['admin', 'doctor']))
 */
const authorizeRoles = (allowedRoles = []) => (req, res, next) => {
  const role = req.user?.role || req.userData?.role;
  if (!role) return res.status(403).json({ message: 'Forbidden' });
  if (!allowedRoles.includes(role)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};

module.exports = {
  verifyJWT,
  authorizeRoles,
};
