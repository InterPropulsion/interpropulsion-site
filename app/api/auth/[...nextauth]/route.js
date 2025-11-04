import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

const authOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
};

// ✅ Explicit App Router handlers
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

// ✅ Optional: export for server utilities
export { authOptions };