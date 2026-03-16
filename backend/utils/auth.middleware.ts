import { ClerkExpressWithAuth } from '@clerk/clerk-sdk-node';

// Bypass Clerk in local development if no key is provided
const hasClerkKey = !!process.env.CLERK_SECRET_KEY || !!process.env.CLERK_API_KEY;

export const requireAuth = hasClerkKey 
  ? ClerkExpressWithAuth() 
  : (req: any, res: any, next: any) => {
      // Mock auth for development
      console.log("Inside requireAuth");
      req.auth = { userId: "dev_user_123" };
      next();
    };

export const authMiddleware = (req: any, res: any, next: any) => {
  // If we are in bypass mode, this will always pass
  if (req.auth && req.auth.userId) {

    console.log("Inside authMiddleware");
    return next();
  }
  
  // Only enforce if Clerk is actually configured
  if (!hasClerkKey) {
    req.auth = { userId: "dev_user_123" };
    return next();
  }

  return res.status(401).json({ error: 'Unauthorized' });
};
