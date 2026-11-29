CREATE TABLE `brandAssets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slot` varchar(64) NOT NULL,
	`url` text,
	`altEn` varchar(240),
	`altAr` varchar(240),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `brandAssets_id` PRIMARY KEY(`id`),
	CONSTRAINT `brandAssets_slot_unique` UNIQUE(`slot`)
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`authorName` varchar(160) NOT NULL,
	`tripLabelEn` varchar(180),
	`tripLabelAr` varchar(180),
	`bodyEn` text,
	`bodyAr` text,
	`rating` int,
	`reviewedOn` timestamp,
	`isPublished` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','editor','admin') NOT NULL DEFAULT 'user';--> statement-breakpoint
ALTER TABLE `enquiries` ADD `staffNotes` text;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `handledByUserId` int;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `handledAt` timestamp;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `notifiedAt` timestamp;--> statement-breakpoint
ALTER TABLE `enquiries` ADD `notifyError` varchar(255);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `licenseNumber` varchar(120);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `licenseAuthorityEn` varchar(180);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `licenseAuthorityAr` varchar(180);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `legalNameEn` varchar(180);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `legalNameAr` varchar(180);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `siteUrl` varchar(255);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `notificationEmail` varchar(320);--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `legalReviewedAt` timestamp;--> statement-breakpoint
ALTER TABLE `siteSettings` ADD `legalReviewedBy` varchar(180);--> statement-breakpoint
ALTER TABLE `users` ADD `passwordHash` text;--> statement-breakpoint
ALTER TABLE `users` ADD `mustChangePassword` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `passwordChangedAt` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `enquiries` ADD CONSTRAINT `enquiries_handledByUserId_users_id_fk` FOREIGN KEY (`handledByUserId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;