import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { authenticate } from "../../middleware/authenticate";
import { authorizeRoles } from "../../middleware/authorizeRoles";
import { UserModel } from "../users/user.model";

export const authRouter = Router();

authRouter.post("/login", async (request: Request, response: Response) => {
  const body = request.body as { email?: unknown; password?: unknown };
  if (typeof body.email !== "string" || typeof body.password !== "string") {
    response.status(400).json({ message: "Email and password are required" });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    response.status(500).json({ message: "Authentication is not configured" });
    return;
  }

  try {
    const user = await UserModel.findOne({ email: body.email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !user.isActive || !(await bcrypt.compare(body.password, user.passwordHash))) {
      response.status(401).json({ message: "Email or password is incorrect" });
      return;
    }

    const expiresIn = (process.env.JWT_EXPIRES_IN ?? "8h") as SignOptions["expiresIn"];
    const token = jwt.sign({ role: user.role }, secret, { subject: user.id, expiresIn });

    response.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch {
    response.status(500).json({ message: "Unable to complete login" });
  }
});

authRouter.get("/me", authenticate, (request, response) => {
  response.json({ user: request.authUser });
});

authRouter.get("/admin-check", authenticate, authorizeRoles("admin"), (_request, response) => {
  response.json({ authorized: true, role: "admin" });
});
