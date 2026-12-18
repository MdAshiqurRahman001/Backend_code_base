// Notification.routes: Module file for the Notification.routes functionality.
import express from 'express';
import { notificationController } from './notification.controller';
import auth from '../../middlewares/auth';
import { UserRole } from '@prisma/client';




import validateRequest from "../../middlewares/validateRequest";
import { notificationValidation } from "./notification.validation";

const router = express.Router();

//Send Notification
router.post('/send-noti', validateRequest(notificationValidation.createSchema), notificationController.sendNotificationToUser);

// Get all notifications
router.get('/all-noti', auth(), notificationController.getAllNotificationsController);

// Get notifications by user ID
router.get('/get-noti', auth(), notificationController.getNotificationByUserIdController);

// Get unread notifications by user ID
router.get('/unread-noti', auth(), notificationController.getAllUnreadNotificationsByUser);

// Mark notifications as read by user ID
router.patch('/read-noti', auth(), notificationController.readNotificationByUserIdController);

//Send Group Notification
router.post('/send-group-noti', auth(UserRole.ADMIN), notificationController.sendNotificationToGroup);

//Delete Notification
router.delete('/delete-noti/:id', auth(), notificationController.deleteNotification);

export const notificationRoutes = router;