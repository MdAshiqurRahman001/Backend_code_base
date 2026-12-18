import crypto from "crypto";
import { Secret } from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { OAuth2Client } from "google-auth-library";
import config from "../../../config";
import { jwtHelpers } from "../../../helpars/jwtHelpers";

export type IAuthTokenPayload = {
    id: string;
    email: string;
    role: UserRole;
}

export type TSocialCallbackProvider = "google" | "facebook";

// generate a 4-digit OTP (range unchanged, see QA-14)
export const generateOtp = () => Number(crypto.randomInt(1000, 9999));

// OTP expiry date `minutes` from now
export const getOtpExpiry = (minutes: number) => new Date(Date.now() + minutes * 60 * 1000);

// sign the access token returned by every login flow
export const generateAuthToken = (payload: IAuthTokenPayload) =>
    jwtHelpers.generateToken(
        payload,
        config.jwt.jwt_secret as Secret,
        config.jwt.expires_in as string
    );

// Google OAuth client (web callback and mobile id-token login)
export const googleClient = new OAuth2Client(
    config.google_client_id,
    config.google_client_secret,
    config.google_callback_url
);

// frontend page that receives the token after a web social login
export const buildSocialCallbackUrl = (provider: TSocialCallbackProvider, token: string) =>
    `${config.frontend_base_url}/auth/${provider}/callback?token=${token}`;
