import * as cookie from "cookie";

import { UnauthorizedError } from "@/infra/errors";
import { authentication } from "@/models/authentication";
import { session } from "@/models/session";
import { UserInputValues } from "@/models/user";

export async function POST(req: Request) {
  try {
    const userInputValues: UserInputValues = await req.json();

    const authenticatedUser = await authentication.getAuthenticatedUser(
      userInputValues.email,
      userInputValues.password,
    );

    const newSession = await session.create(authenticatedUser.id);

    const setCookie = cookie.serialize("session_id", newSession.token, {
      path: "/",
      maxAge: session.EXPIRATION_IN_MILLISECONDS / 1000,
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
    });

    return Response.json(newSession, {
      status: 201,
      headers: { "Set-Cookie": setCookie },
    });
  } catch (error) {
    // console.error("[sessions POST]:", error);

    if (error instanceof UnauthorizedError) {
      return Response.json(error, { status: error.statusCode });
    }

    return Response.json(
      { error: "Failed to create session" },
      { status: 500 },
    );
  }
}
