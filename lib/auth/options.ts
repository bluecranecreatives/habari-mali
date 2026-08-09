import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { PermissionKey } from "@/lib/constants";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: PermissionKey[];
};

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
          include: {
            roles: {
              include: {
                role: {
                  include: { permissions: { include: { permission: true } } },
                },
              },
            },
          },
        });
        if (!user || !user.isActive) return null;
        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        const roles = user.roles.map((r) => r.role.name);
        const permissions = Array.from(
          new Set(
            user.roles.flatMap((r) =>
              r.role.permissions.map((p) => p.permission.key as PermissionKey),
            ),
          ),
        );

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          roles,
          permissions,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as SessionUser;
        token.id = u.id;
        token.roles = u.roles;
        token.permissions = u.permissions;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as SessionUser;
        u.id = token.id as string;
        u.roles = (token.roles as string[]) ?? [];
        u.permissions = (token.permissions as PermissionKey[]) ?? [];
      }
      return session;
    },
  },
};

export function hasPermission(
  permissions: string[] | undefined,
  required: PermissionKey | PermissionKey[],
) {
  if (!permissions?.length) return false;
  const need = Array.isArray(required) ? required : [required];
  return need.every((p) => permissions.includes(p));
}
