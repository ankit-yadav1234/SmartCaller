"use client";

import { SignIn } from "@clerk/nextjs";

export default function SsoCallbackPage() {
  return <SignIn path="/sso-callback" routing="path" />;
}
