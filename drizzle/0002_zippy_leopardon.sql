CREATE TABLE `login_attempts` (
	`id` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`window_start` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `manager_auth` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`salt` text NOT NULL,
	`created` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `manager_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`manager_id` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`manager_id`) REFERENCES `manager_auth`(`id`) ON UPDATE no action ON DELETE no action
);
