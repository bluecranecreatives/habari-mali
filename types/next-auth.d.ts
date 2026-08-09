import type { DefaultSession } from "next-auth";
import type { PermissionKey } from "@/lib/constants";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      roles: string[];
      permissions: PermissionKey[];
    };
  }

  interface User {
    id: string;
    roles: string[];
    permissions: PermissionKey[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    roles?: string[];
    permissions?: PermissionKey[];
  }
}
