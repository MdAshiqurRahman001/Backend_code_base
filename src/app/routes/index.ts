import express from "express";
import { userRoutes } from "../modules/user/user.routes";
import { authRoutes } from "../modules/auth/auth.routes";
import { notificationRoutes } from "../modules/notification/notification.routes";
import { subscriptionofferRoutes } from "../modules/subscriptionoffer/subscriptionoffer.routes";
import { usersubscriptionRoutes } from "../modules/usersubscription/usersubscription.routes";

const router = express.Router();

const moduleRoutes = [
  {
    path: "/users",
    route: userRoutes,
  },

  {
    path: "/auth",
    route: authRoutes,
  },

  {
    path: "/notifications",
    route: notificationRoutes,
  },

  {
    path: "/subscriptionoffers",
    route: subscriptionofferRoutes,
  },

  {
    path: "/usersubscriptions",
    route: usersubscriptionRoutes,
  },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;