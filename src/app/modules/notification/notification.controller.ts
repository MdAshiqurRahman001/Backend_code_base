// Notification.controller: Module file for the Notification.controller functionality.
import { notificationService } from './notification.service';
import httpStatus from 'http-status';
import { Request, Response } from 'express';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import pick from '../../../shared/pick';

// send Notification to one user
const sendNotificationToUser = catchAsync(async (req: Request, res: Response) => {
  await notificationService.sendNotification(req.body.title, req.body.body, req.body.userId, req.body.deviceToken);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Notification sent successfully',
    data: null,
  });
});

// get all Notification
const getAllNotificationsController = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, ['limit', 'page', 'sortBy', 'sortOrder']);
  const notifications = await notificationService.getAllNotifications(options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'All notifications fetched successfully',
    data: notifications,
  });
});

// get Notification by userId
const getNotificationByUserIdController = catchAsync(async (req: Request, res: Response) => {
  const options = pick(req.query, ['limit', 'page', 'sortBy', 'sortOrder']);
  const notifications = await notificationService.getNotificationByUserId(req.user.id, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Notifications fetched successfully',
    data: notifications,
  });
});

// get unread Notification by userId
const getAllUnreadNotificationsByUser = catchAsync(async (req: Request, res: Response) => {
  const notifications = await notificationService.getAllUnreadNotificationsByUser(req.user.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Unread notifications fetched successfully',
    data: notifications,
  });
});

// mark Notification as read by userId
const readNotificationByUserIdController = catchAsync(async (req: Request, res: Response) => {
  const notifications = await notificationService.readNotificationByUserId(req.user.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Notifications marked as read successfully',
    data: notifications,
  });
});

// send Notification to a group
const sendNotificationToGroup = catchAsync(async (req: Request, res: Response) => {
  const result = await notificationService.sendNotificationToGroup(req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Notification sent successfully',
    data: result,
  });
});

// delete Notification
const deleteNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await notificationService.deleteNotification(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Notification deleted successfully',
    data: result,
  });
});

export const notificationController = {
  sendNotificationToUser,
  getAllNotificationsController,
  getNotificationByUserIdController,
  getAllUnreadNotificationsByUser,
  readNotificationByUserIdController,
  sendNotificationToGroup,
  deleteNotification
};
